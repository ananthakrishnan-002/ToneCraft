from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import Base, engine
from .routers import auth, wardrobe

# Create all SQLite tables if they do not exist yet
Base.metadata.create_all(bind=engine)

app = FastAPI(title="ToneCraft API", version="1.0.0")

# Allow the React frontend to send requests to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(wardrobe.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "ToneCraft Backend"}

from app.routers import tryon
app.include_router(tryon.router)
