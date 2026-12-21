# Security policy

## Reporting a vulnerability

Please report security issues privately rather than in a public issue. Use GitHub's
**Report a vulnerability** button on this repository's Security tab if it is enabled; otherwise contact the
repository owner directly through their GitHub profile.

Include the affected route or file, steps to reproduce, and the impact you observed. Do not include real credentials
or personal data in the report.

## Scope

Project Change Desk is a demonstration application built for a recruitment assessment. It is intended to run
with the synthetic sample data in `sample-data/` and the seeded demo accounts, not with production data.

## How secrets are handled

- All secrets (`JWT_SECRET`, `GROQ_API_KEY`, `OPENAI_API_KEY`, `SEED_DEMO_PASSWORD`, `DATABASE_URL`) are read on the
  server from environment variables. `backend/.env.example` lists them with empty values.
- `.env` files and the local SQLite database are git-ignored and excluded from the Docker build context.
- The frontend reads no environment variables and ships no source maps.
- With `APP_ENV=production` the server refuses to start unless `JWT_SECRET` is at least 32 characters and not the
  development default.

If you believe a credential was committed, treat it as exposed: revoke or rotate it at the provider first, then
remove it from the repository history. Deleting a file from the latest commit does not remove it from history.
