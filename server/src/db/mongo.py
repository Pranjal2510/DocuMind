"""MongoDB (Motor) client and helpers."""
from __future__ import annotations

from typing import Optional
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase, AsyncIOMotorCollection

from src.config import settings

_client: Optional[AsyncIOMotorClient] = None


def get_client() -> Optional[AsyncIOMotorClient]:
    """Get global Mongo client if configured."""
    global _client
    if _client is not None:
        return _client

    if not settings.mongodb_uri:
        return None

    _client = AsyncIOMotorClient(settings.mongodb_uri)
    return _client


def get_db() -> Optional[AsyncIOMotorDatabase]:
    client = get_client()
    if client is None:
        return None
    return client[settings.mongodb_db]


def get_collection() -> Optional[AsyncIOMotorCollection]:
    db = get_db()
    if db is None:
        return None
    return db[settings.mongodb_collection]


async def ensure_indexes() -> None:
    """Create indexes for fast lookup."""
    col = get_collection()
    if col is None:
        return
    await col.create_index("file_id", unique=True)
    await col.create_index("created_at")


async def close_client() -> None:
    global _client
    if _client is not None:
        _client.close()
        _client = None
