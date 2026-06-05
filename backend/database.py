import os
from sqlalchemy import create_engine, Column, Integer, String, DateTime, Float
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import datetime

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{os.path.join(BASE_DIR, 'livinglab.db')}")

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class AppSettings(Base):
    __tablename__ = "app_settings"
    
    id = Column(Integer, primary_key=True, index=True)
    key = Column(String, unique=True, index=True)
    value = Column(String)

class SchedulerHistory(Base):
    __tablename__ = "scheduler_history"
    
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    status = Column(String) # "success" or "failed"
    message = Column(String)

class ModelLog(Base):
    __tablename__ = "model_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    rmse = Column(Float)
    mae = Column(Float)

def init_db():
    Base.metadata.create_all(bind=engine)
    # Insert default sheets url if not exists
    db = SessionLocal()
    try:
        url_setting = db.query(AppSettings).filter(AppSettings.key == "spreadsheet_url").first()
        if not url_setting:
            default_url = "https://docs.google.com/spreadsheets/d/1ymZ3k1i_0T5CZXGXMAeOuUoKriFVW8uKABssIjGsX6A/edit?usp=sharing"
            url_setting = AppSettings(key="spreadsheet_url", value=default_url)
            db.add(url_setting)
            db.commit()
            
        # Seed default model log if table is empty
        model_log = db.query(ModelLog).first()
        if not model_log:
            default_log = ModelLog(
                timestamp=datetime.datetime.utcnow() - datetime.timedelta(hours=8),
                rmse=0.2586,
                mae=0.2108
            )
            db.add(default_log)
            db.commit()
    finally:
        db.close()
