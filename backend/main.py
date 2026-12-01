from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from scheduler import start_scheduler
from routers import auth, telemetri, prediksi, scheduler
import uvicorn
import os

app = FastAPI(title="Living Lab Fisheries API", version="1.0.0")

# CORS middleware configuration
allowed_origins = [
    "http://192.168.10.54:5173",
    "http://192.168.11.254:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5173",
    "https://livinglab-fisheries.undiksha.ac.id", # typical production domain
    "https://cindy-hapsari.vercel.app/#/home"
]

# Support custom client origin from env
env_origin = os.getenv("CORS_ALLOWED_ORIGINS")
if env_origin:
    allowed_origins.extend([o.strip() for o in env_origin.split(",")])

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    # 1. Initialize SQLite Database
    init_db()
    # 2. Start Background Scheduler Daemon
    start_scheduler()

@app.get("/")
def read_root():
    return {"status": "online", "project": "Living Lab - Fisheries IoT Dashboard API"}

# Include Routers
app.include_router(auth.router)
app.include_router(telemetri.router)
app.include_router(prediksi.router)
app.include_router(scheduler.router)

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8005, reload=False)
