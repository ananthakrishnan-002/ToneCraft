from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from .database import Base, engine
from .routers import analysis, auth, style_profile, tryon, wardrobe

# Create all SQLite tables if they do not exist yet
Base.metadata.create_all(bind=engine)


def ensure_schema_updates() -> None:
    with engine.begin() as conn:
        if engine.dialect.name == "sqlite":
            cols = {row[1] for row in conn.execute(text("PRAGMA table_info(users)")).fetchall()}
            if "avatar_url" not in cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN avatar_url TEXT"))
            trip_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(trips)")).fetchall()}
            if "day_outfits_json" not in trip_cols:
                conn.execute(text("ALTER TABLE trips ADD COLUMN day_outfits_json TEXT DEFAULT '{}'"))
        else:
            conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT"))
            conn.execute(text("ALTER TABLE trips ADD COLUMN IF NOT EXISTS day_outfits_json TEXT DEFAULT '{}'"))


ensure_schema_updates()

app = FastAPI(title="ToneCraft API", version="1.0.0")

# Allow the React frontend to send requests to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_origin_regex=r"^http://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(wardrobe.router)
app.include_router(analysis.router)
app.include_router(style_profile.router)
app.include_router(tryon.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "ToneCraft Backend"}
