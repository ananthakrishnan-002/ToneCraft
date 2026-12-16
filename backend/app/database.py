from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Create a local SQLite database file in the backend folder
DATABASE_URL = "sqlite:///./tonecraft.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# Helper function that gives each API route a database connection
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()