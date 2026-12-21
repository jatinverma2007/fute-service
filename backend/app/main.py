import logging
import threading
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from .config import ON_VERCEL, normalise_database_url, settings
from .db import Base, SessionLocal, engine
from .errors import AppError
from .routes import router
from .seed import seed

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("change_desk")


_init_lock = threading.Lock()
_ready = False


def initialise():
    """Check configuration, create tables and seed organisations. Safe to call repeatedly (runs once)."""
    global _ready
    if _ready:
        return
    with _init_lock:
        if _ready:
            return
        errors, warnings = settings.problems()
        for w in warnings:
            log.warning("config: %s", w)
        if errors:
            raise RuntimeError("Refusing to start in production: " + " ".join(errors))
        Base.metadata.create_all(engine)  # schema also exported to backend/schema.sql for review
        with SessionLocal() as db:
            seed(db)
        _ready = True


@asynccontextmanager
async def lifespan(app: FastAPI):
    if ON_VERCEL:
        # Stay up even when misconfigured: API calls answer 503 and /api/health lists the problems,
        # which is far easier to diagnose than a function that fails to start.
        try:
            initialise()
        except Exception:
            log.exception("startup check failed; API requests will return 503 until it is fixed")
    else:
        initialise()  # local, Docker, Render: fail fast
    yield


app = FastAPI(title="Project Change Desk API", version="1.0", lifespan=lifespan)
app.add_middleware(GZipMiddleware, minimum_size=1024)  # ~3x smaller JS/CSS/JSON over the wire


@app.middleware("http")
async def cache_headers(request: Request, call_next):
    # Serverless hosts may not run lifespan events (and start a fresh instance per cold start),
    # so on Vercel the first API request initialises the database instead.
    if ON_VERCEL and request.url.path.startswith("/api/") and request.url.path != "/api/health":
        try:
            initialise()
        except Exception:
            ref = uuid.uuid4().hex[:8]
            log.exception("startup failed ref=%s", ref)
            return JSONResponse(status_code=503, content={"code": "SERVER_MISCONFIGURED",
                                "detail": f"The server is not configured correctly. See the deployment logs (ref {ref})."})
    response = await call_next(request)
    path = request.url.path
    if path.startswith("/assets/"):
        # Vite puts a content hash in every asset file name, so they can be cached for a year.
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    elif path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"  # tenant data must never be cached by browsers or proxies
    return response
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
                   allow_methods=["*"], allow_headers=["*"])


@app.exception_handler(AppError)
async def app_error(_: Request, exc: AppError):
    return JSONResponse(status_code=exc.status, content={"code": exc.code, "detail": exc.message})


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, exc: RequestValidationError):
    first = exc.errors()[0] if exc.errors() else {}
    field = ".".join(str(x) for x in first.get("loc", [])[1:])
    return JSONResponse(status_code=422, content={"code": "VALIDATION_ERROR",
                                                  "detail": f"{field}: {first.get('msg', 'invalid input')}".strip(": ")})


@app.exception_handler(SQLAlchemyError)
async def db_error(_: Request, exc: SQLAlchemyError):
    ref = uuid.uuid4().hex[:8]
    log.exception("database error ref=%s", ref)
    return JSONResponse(status_code=500, content={"code": "DB_ERROR", "detail": f"A database error occurred (ref {ref})."})


@app.exception_handler(Exception)
async def unhandled(_: Request, exc: Exception):
    ref = uuid.uuid4().hex[:8]
    log.exception("unhandled error ref=%s", ref)
    return JSONResponse(status_code=500, content={"code": "INTERNAL_ERROR", "detail": f"Something went wrong (ref {ref})."})


@app.get("/api/health")
def health():
    errors, _ = settings.problems()
    try:
        with engine.connect() as c:
            c.execute(text("SELECT 1"))
        db_ok = True
    except SQLAlchemyError:
        db_ok = False
    status = "misconfigured" if errors else ("ok" if db_ok else "degraded")
    return {"status": status, "db": db_ok, "ai_provider": settings.ai().label,
            "ai_configured": bool(settings.ai().api_key), "model": settings.ai().model,
            # False means data is lost on restart (temporary SQLite on a serverless host)
            "persistent": not (normalise_database_url(settings.database_url).startswith("sqlite") and ON_VERCEL),
            **({"problems": errors} if errors else {})}


app.include_router(router)

# Serve the built React app from the same origin (no CORS, one deploy).
dist = Path(settings.static_dir).resolve()
if dist.exists():
    app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa(full_path: str):
        if full_path.startswith("api/"):
            return JSONResponse(status_code=404, content={"code": "NOT_FOUND", "detail": "Unknown API route."})
        candidate = dist / full_path
        if full_path and candidate.is_file() and dist in candidate.resolve().parents:
            return FileResponse(candidate)
        return FileResponse(dist / "index.html")
