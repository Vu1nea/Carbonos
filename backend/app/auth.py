"""
Supabase JWT verification.

Every request from the frontend carries `Authorization: Bearer <access_token>`
issued by Supabase Auth. We verify it against the project's **public JWKS**
(asymmetric ES256/RS256 signing keys) — no shared secret required. The app-level
role/team live in the token's `user_metadata` claim (Supabase's top-level `role`
claim is the Postgres role, not our RBAC role).

Usage in routes:
    def endpoint(user: dict = Depends(require_user)): ...
    def admin_only(user: dict = Depends(require_admin)): ...
"""

from __future__ import annotations
from functools import lru_cache

import jwt
from jwt import PyJWKClient
from fastapi import Depends, HTTPException, Request

from app.config import SUPABASE_URL, SUPABASE_JWT_AUD


@lru_cache(maxsize=1)
def _jwk_client() -> PyJWKClient:
    # PyJWKClient fetches + caches the project's signing keys.
    return PyJWKClient(f"{SUPABASE_URL}/auth/v1/.well-known/jwks.json")


def _bearer_token(request: Request) -> str:
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or malformed Authorization header")
    return header[len("Bearer "):].strip()


def require_user(request: Request) -> dict:
    """Verify the Supabase JWT and return a compact user dict."""
    if not SUPABASE_URL:
        raise HTTPException(status_code=503, detail="Auth not configured: SUPABASE_URL is unset")

    token = _bearer_token(request)
    try:
        signing_key = _jwk_client().get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=["ES256", "RS256"],
            audience=SUPABASE_JWT_AUD,
            issuer=f"{SUPABASE_URL}/auth/v1",
        )
    except Exception as exc:  # jwt errors + JWKS fetch errors
        raise HTTPException(status_code=401, detail=f"Invalid token: {exc}")

    metadata = claims.get("user_metadata") or {}
    return {
        "id": claims.get("sub"),
        "email": claims.get("email"),
        "role": metadata.get("role", "developer"),
        "team": metadata.get("team", "Unassigned"),
    }


def require_admin(user: dict = Depends(require_user)) -> dict:
    """Require an authenticated user whose app role is admin."""
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user
