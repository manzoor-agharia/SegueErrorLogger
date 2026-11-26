"""Sandbox page data. The EHR app details include client secrets, so every route requires login
and only super admins can change anything."""

from datetime import datetime

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.deps import get_current_user, require_role
from app.models import SandboxDocument, User, UserRole

router = APIRouter(prefix="/sandbox", tags=["sandbox"])

EHR_APP_DETAILS_KEY = "ehr-app-details"


class EhrApp(BaseModel):
    name: str = Field(max_length=300)
    # Each field is [name, value] or [name, value, true] -- true marks a secret (masked until shown).
    f: list[list[str | bool]] = Field(default_factory=list, max_length=200)

    @field_validator("f")
    @classmethod
    def _check_fields(cls, fields: list[list[str | bool]]) -> list[list[str | bool]]:
        for field in fields:
            ok = (
                len(field) in (2, 3)
                and isinstance(field[0], str)
                and isinstance(field[1], str)
                and (len(field) == 2 or field[2] is True)
            )
            if not ok:
                raise ValueError("each field must be [name, value] or [name, value, true]")
            if len(field[1]) > 20_000:
                raise ValueError("field value is too long")
        return fields


class EhrGroup(BaseModel):
    ehr: str = Field(max_length=200)
    link: str | None = Field(default=None, max_length=2000)
    apps: list[EhrApp] = Field(default_factory=list, max_length=200)


class EhrAppDetailsIn(BaseModel):
    data: list[EhrGroup] = Field(max_length=200)


class EhrAppDetailsOut(BaseModel):
    data: list[EhrGroup]
    updated_at: datetime | None
    can_edit: bool


@router.get("/ehr-app-details", response_model=EhrAppDetailsOut)
async def get_ehr_app_details(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> EhrAppDetailsOut:
    doc = await db.get(SandboxDocument, EHR_APP_DETAILS_KEY)
    return EhrAppDetailsOut(
        data=doc.content if doc else [],
        updated_at=doc.updated_at if doc else None,
        can_edit=user.role == UserRole.SUPER_ADMIN,
    )


@router.put("/ehr-app-details", response_model=EhrAppDetailsOut)
async def save_ehr_app_details(
    body: EhrAppDetailsIn,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.SUPER_ADMIN)),
) -> EhrAppDetailsOut:
    content = [group.model_dump(exclude_none=True) for group in body.data]
    doc = await db.get(SandboxDocument, EHR_APP_DETAILS_KEY)
    if doc is None:
        doc = SandboxDocument(key=EHR_APP_DETAILS_KEY, content=content, updated_by_id=user.id)
        db.add(doc)
    else:
        doc.content = content
        doc.updated_by_id = user.id
    await db.commit()
    await db.refresh(doc)
    return EhrAppDetailsOut(data=doc.content, updated_at=doc.updated_at, can_edit=True)
