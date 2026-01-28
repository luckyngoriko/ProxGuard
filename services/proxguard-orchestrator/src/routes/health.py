from fastapi import APIRouter
from datetime import datetime, timezone

router = APIRouter()

@router.get("/health")
def health():
    return {"status": "ok", "version": "1.0.0", "time": datetime.now(timezone.utc).isoformat()}
