
from fastapi import APIRouter

from app.api.v1.endpoints import (
    auth,
    cases,
    case_locations,
    chat,
    comments,
    documents,
    document_search,
    users,
    reports,
    case_intake,
    organizations,
    seller_chats,
    locations,
    presence,
)


api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(cases.router)
api_router.include_router(case_locations.router)
api_router.include_router(documents.router)
api_router.include_router(document_search.router)
api_router.include_router(comments.router)
api_router.include_router(chat.router)
api_router.include_router(reports.router)
api_router.include_router(case_intake.router)
api_router.include_router(organizations.router)
api_router.include_router(seller_chats.router)
api_router.include_router(locations.router)
api_router.include_router(presence.router)
