"""Sandbox pages: static HTML (with data embedded) that only signed-in users may open.

They live in app/sandbox_pages, outside the public static folder, so the only way to get them is
through these routes, which require a valid login token.
"""

from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import HTMLResponse

from app.deps import get_current_user
from app.models import User

router = APIRouter(prefix="/sandbox", tags=["sandbox"])

PAGES_DIR = Path(__file__).resolve().parent.parent / "sandbox_pages"


@router.get("/ehr-app-details", response_class=HTMLResponse)
async def ehr_app_details(_: User = Depends(get_current_user)) -> HTMLResponse:
    page = PAGES_DIR / "ehr-app-details.html"
    if not page.is_file():
        raise HTTPException(status.HTTP_404_NOT_FOUND, "The EHR App Details page hasn't been added to the server yet.")
    html = page.read_text(encoding="utf-8")
    # Contains credentials: never let a browser or proxy cache it.
    return HTMLResponse(html, headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"})
