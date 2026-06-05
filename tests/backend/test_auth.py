import hashlib
from routers.auth import create_jwt_token, verify_jwt_token

def test_jwt_token_lifecycle():
    data = {"sub": "test_user"}
    token = create_jwt_token(data, expires_in=10)
    assert token is not None
    
    payload = verify_jwt_token(token)
    assert payload is not None
    assert payload["sub"] == "test_user"

def test_verify_invalid_token():
    assert verify_jwt_token("invalid.token.signature") is None

def test_login_success(client, monkeypatch):
    test_user = "testadmin@livinglab.com"
    test_pass = "testpass123"
    
    user_hash = hashlib.sha256(test_user.encode('utf-8')).hexdigest()
    pass_hash = hashlib.sha256(test_pass.encode('utf-8')).hexdigest()
    
    monkeypatch.setattr("routers.auth.ADMIN_USER_HASH", user_hash)
    monkeypatch.setattr("routers.auth.ADMIN_PASS_HASH", pass_hash)
    
    response = client.post(
        "/api/auth/login",
        json={"username": test_user, "password": test_pass}
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"

def test_login_failure(client, monkeypatch):
    test_user = "testadmin@livinglab.com"
    test_pass = "testpass123"
    
    user_hash = hashlib.sha256(test_user.encode('utf-8')).hexdigest()
    pass_hash = hashlib.sha256(test_pass.encode('utf-8')).hexdigest()
    
    monkeypatch.setattr("routers.auth.ADMIN_USER_HASH", user_hash)
    monkeypatch.setattr("routers.auth.ADMIN_PASS_HASH", pass_hash)
    
    response = client.post(
        "/api/auth/login",
        json={"username": test_user, "password": "wrongpassword"}
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid username or password"
