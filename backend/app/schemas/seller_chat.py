from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SellerChatMessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=4000)

    @field_validator("content")
    @classmethod
    def clean_content(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Message cannot be empty.")
        return value


class SellerChatMessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    seller_id: UUID
    author_id: UUID
    author_name: str
    author_role: str
    content: str
    created_at: datetime


class SellerChatConversationRead(BaseModel):
    seller_id: UUID
    seller_name: str
    seller_nickname: str
    last_message: str | None
    last_message_at: datetime | None
    unread_count: int
