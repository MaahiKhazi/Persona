"""
Database connection and session management
"""
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.config import settings

# SQLite needs connect_args for thread safety
connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(settings.DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


async def init_db():
    """Initialize database"""
    # Import all models to ensure they're registered
    from app.models import User, Persona, Interaction, GeneratedContent, Insight
    from app.models.content import RegionalSalesData, RegionalAdPerformance

    # Create tables
    Base.metadata.create_all(bind=engine)

    # Create default user if not exists
    db = SessionLocal()
    try:
        default_user = db.query(User).filter(User.id == 1).first()
        if not default_user:
            default_user = User(
                id=1,
                email="admin@example.com",
                hashed_password="not-a-real-password",
                full_name="Default Admin",
                is_active=True,
                is_superuser=True
            )
            db.add(default_user)
            db.commit()
    finally:
        db.close()


def get_db():
    """Get database session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

