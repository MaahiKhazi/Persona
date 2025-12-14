"""
Persona and interaction models
"""
from sqlalchemy import Column, Integer, String, DateTime, JSON, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base


class Persona(Base):
    """Individual persona model"""
    __tablename__ = "personas"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    external_user_id = Column(String, index=True)  # External user identifier
    preferences = Column(JSON, default={})  # Stored preferences
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class Interaction(Base):
    """User interaction model"""
    __tablename__ = "interactions"
    
    id = Column(Integer, primary_key=True, index=True)
    persona_id = Column(Integer, ForeignKey("personas.id"))
    interaction_type = Column(String)  # click, view, purchase, ignore, etc.
    content_id = Column(String)
    content_topic = Column(String)
    channel = Column(String)  # email, social, sms, etc.
    sentiment = Column(String)  # positive, negative, neutral
    interaction_metadata = Column(JSON, default={})  # Renamed from 'metadata' (reserved in SQLAlchemy)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

