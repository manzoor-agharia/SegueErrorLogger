from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.routers import auth, error_logs, notifications, sandbox, screens, users

app = FastAPI(title="ErrorLogger API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api = FastAPI()
api.include_router(auth.router)
api.include_router(users.router)
api.include_router(screens.router)
api.include_router(error_logs.router)
api.include_router(notifications.router)
api.include_router(sandbox.router)
app.mount("/api", api)

STATIC_DIR = (Path(__file__).parent / "static").resolve()
if STATIC_DIR.exists() and any(STATIC_DIR.iterdir()):
    assets_dir = STATIC_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    async def spa_fallback(full_path: str) -> FileResponse:
        # Resolve and confine to STATIC_DIR, so "../" (raw or %2e%2e-encoded) can't read files
        # elsewhere on disk such as .env or app/sandbox_pages.
        candidate = (STATIC_DIR / full_path).resolve()
        if candidate.is_relative_to(STATIC_DIR) and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(STATIC_DIR / "index.html")
