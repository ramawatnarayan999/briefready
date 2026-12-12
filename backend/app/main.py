import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# Load backend/.env before importing routes/provider modules.
load_dotenv(Path(__file__).resolve().parents[1] / ".env")

from app.routes import router

def _max_body_bytes() -> int:
    raw = os.getenv("BRIEFREADY_MAX_BODY_BYTES", "32768").strip()
    try:
        value = int(raw)
        return value if value > 0 else 32768
    except ValueError:
        return 32768

app = FastAPI(
    title="BriefReady API",
    version="0.2.0",
    description="BriefReady analysis API with Groq provider and rules-only fallback.",
)

@app.middleware("http")
async def limit_body_and_set_security_headers(request: Request, call_next):
    max_bytes = _max_body_bytes()
    content_length = request.headers.get("content-length")
    if content_length:
        try:
            if int(content_length) > max_bytes:
                return JSONResponse({"detail": "Request body too large."}, status_code=413)
        except ValueError:
            return JSONResponse({"detail": "Invalid Content-Length header."}, status_code=400)
    if request.method in ("POST", "PUT", "PATCH"):
        body = await request.body()
        if len(body) > max_bytes:
            return JSONResponse({"detail": "Request body too large."}, status_code=413)

    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    if request.url.path == "/analyse":
        response.headers.setdefault("Cache-Control", "no-store")
    return response

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv(
            "BRIEFREADY_CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173",
        ).split(",")
        if origin.strip()
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
app.include_router(router)

@app.get("/")
def root():
    return {"name": "BriefReady API", "version": "0.2.0", "docs": "/docs"}
