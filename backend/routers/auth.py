from fastapi import APIRouter, HTTPException, Depends
from models.schemas import LoginRequest, TokenResponse
import hashlib
import hmac
import base64
import json
import time
import os
from dotenv import load_dotenv

# Load environment variables from .env
load_dotenv()

router = APIRouter(prefix="/api/auth", tags=["auth"])

SECRET_KEY = os.getenv("SESSION_SECRET")
ADMIN_USER_HASH = os.getenv("ADMIN_USER_HASH")
ADMIN_PASS_HASH = os.getenv("ADMIN_PASS_HASH")

if not SECRET_KEY:
    raise RuntimeError("SESSION_SECRET environment variable is missing or empty!")


def create_jwt_token(data: dict, expires_in: int = 7200) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    payload = data.copy()
    payload["exp"] = int(time.time()) + expires_in
    
    header_b64 = base64.urlsafe_b64encode(json.dumps(header).encode()).decode().rstrip("=")
    payload_b64 = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=")
    
    signature = hmac.new(
        SECRET_KEY.encode(),
        f"{header_b64}.{payload_b64}".encode(),
        hashlib.sha256
    ).digest()
    sig_b64 = base64.urlsafe_b64encode(signature).decode().rstrip("=")
    
    return f"{header_b64}.{payload_b64}.{sig_b64}"

def verify_jwt_token(token: str) -> dict:
    try:
        parts = token.split(".")
        if len(parts) != 3:
            return None
        header_b64, payload_b64, sig_b64 = parts
        
        expected_sig = hmac.new(
            SECRET_KEY.encode(),
            f"{header_b64}.{payload_b64}".encode(),
            hashlib.sha256
        ).digest()
        expected_sig_b64 = base64.urlsafe_b64encode(expected_sig).decode().rstrip("=")
        
        if sig_b64.replace("=", "") != expected_sig_b64.replace("=", ""):
            return None
            
        rem = len(payload_b64) % 4
        if rem > 0:
            payload_b64 += "=" * (4 - rem)
        payload = json.loads(base64.urlsafe_b64decode(payload_b64).decode())
        
        if payload.get("exp", 0) < time.time():
            return None
            
        return payload
    except Exception:
        return None

@router.post("/login", response_model=TokenResponse)
async def login(req: LoginRequest):
    user_hash = hashlib.sha256(req.username.strip().lower().encode('utf-8')).hexdigest()
    pass_hash = hashlib.sha256(req.password.encode('utf-8')).hexdigest()
    
    if user_hash == ADMIN_USER_HASH and pass_hash == ADMIN_PASS_HASH:
        token = create_jwt_token({"sub": req.username.strip().lower()})
        return {"access_token": token, "token_type": "bearer"}
    else:
        raise HTTPException(status_code=401, detail="Invalid username or password")
