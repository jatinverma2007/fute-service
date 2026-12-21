class AppError(Exception):
    """Error with an HTTP status, a stable machine code and a human message."""

    def __init__(self, status: int, code: str, message: str):
        self.status = status
        self.code = code
        self.message = message
        super().__init__(message)
