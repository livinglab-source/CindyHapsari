import datetime
import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from database import Base, AppSettings, ModelLog
from main import app
from routers.telemetri import get_db as telemetry_get_db
from routers.prediksi import get_db as prediksi_get_db
from routers.scheduler import get_db as scheduler_get_db

# Locate the backend directory for the test database
current_dir = os.path.dirname(os.path.abspath(__file__))
root_dir = os.path.dirname(os.path.dirname(current_dir))
backend_path = os.path.join(root_dir, "backend")

# Use a test SQLite database inside the backend directory
TEST_DB_PATH = os.path.join(backend_path, "test_livinglab.db")
TEST_DATABASE_URL = f"sqlite:///{TEST_DB_PATH}"

engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="session", autouse=True)
def setup_database():
    # Create the database tables
    Base.metadata.create_all(bind=engine)
    yield
    # Drop the database tables after tests finish
    Base.metadata.drop_all(bind=engine)
    if os.path.exists(TEST_DB_PATH):
        try:
            os.remove(TEST_DB_PATH)
        except Exception:
            pass

@pytest.fixture
def db_session():
    connection = engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)
    
    # Seed default URL if not exists
    url_setting = session.query(AppSettings).filter(AppSettings.key == "spreadsheet_url").first()
    if not url_setting:
        default_url = "https://docs.google.com/spreadsheets/d/1ymZ3k1i_0T5CZXGXMAeOuUoKriFVW8uKABssIjGsX6A/edit?usp=sharing"
        url_setting = AppSettings(key="spreadsheet_url", value=default_url)
        session.add(url_setting)
        
    model_log = session.query(ModelLog).first()
    if not model_log:
        default_log = ModelLog(
            timestamp=datetime.datetime.utcnow() - datetime.timedelta(hours=8),
            rmse=0.2586,
            mae=0.2108
        )
        session.add(default_log)
        
    session.commit()
    
    yield session
    
    session.close()
    transaction.rollback()
    connection.close()

@pytest.fixture
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
            
    app.dependency_overrides[telemetry_get_db] = override_get_db
    app.dependency_overrides[prediksi_get_db] = override_get_db
    app.dependency_overrides[scheduler_get_db] = override_get_db
    
    with TestClient(app) as c:
        yield c
        
    app.dependency_overrides.clear()
