"""
Persona schemas
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict
from datetime import datetime


class PersonaBase(BaseModel):
    """Base persona schema"""
    external_user_id: str
    preferences: Optional[Dict] = {}


class PersonaCreate(PersonaBase):
    """Create persona schema with brand details"""
    # Brand identity fields
    description: Optional[str] = Field(default="", description="Brand/persona description")
    brand_voice: Optional[str] = Field(default="professional", description="Brand voice/tone")
    target_audience: Optional[str] = Field(default="", description="Target audience description")
    visual_style: Optional[str] = Field(default="modern", description="Visual style preference")
    color_palette: Optional[List[str]] = Field(default=[], description="Brand colors")
    keywords: Optional[List[str]] = Field(default=[], description="Brand keywords")
    # Branding assets
    logo_base64: Optional[str] = Field(default=None, description="Brand logo as base64")
    banner_base64: Optional[str] = Field(default=None, description="Brand banner as base64")
    taglines: Optional[List[str]] = Field(default=[], description="Brand taglines/slogans")


class PersonaUpdate(BaseModel):
    """Update persona schema"""
    preferences: Optional[Dict] = None


class PersonaResponse(PersonaBase):
    """Persona response schema"""
    id: int
    user_id: Optional[int]
    created_at: datetime
    updated_at: Optional[datetime]
    # Brand identity fields from preferences
    description: Optional[str] = ""
    brand_voice: Optional[str] = "professional"
    target_audience: Optional[str] = ""
    visual_style: Optional[str] = "modern"
    color_palette: Optional[List[str]] = []
    keywords: Optional[List[str]] = []
    # Branding assets
    logo_url: Optional[str] = None
    banner_url: Optional[str] = None
    taglines: Optional[List[str]] = []

    class Config:
        from_attributes = True


class InteractionCreate(BaseModel):
    """Create interaction schema"""
    persona_id: int
    interaction_type: str
    content_id: Optional[str] = None
    content_topic: Optional[str] = None
    channel: Optional[str] = None
    sentiment: str = "neutral"
    # Demographic metadata
    region: Optional[str] = None           # North, South, East, West, Central
    state: Optional[str] = None
    city: Optional[str] = None
    age_group: Optional[str] = None        # 18-24, 25-34, 35-44, 45+
    gender: Optional[str] = None           # Male, Female, Other
    device_type: Optional[str] = None      # Mobile, Desktop, Tablet
    purchase_tier: Optional[str] = None    # New, Regular, Premium
    time_of_day: Optional[str] = None      # Morning, Afternoon, Evening, Night
    day_of_week: Optional[str] = None      # Monday-Sunday
    metadata: Optional[Dict] = {}


class InteractionResponse(BaseModel):
    """Interaction response schema"""
    id: int
    persona_id: int
    interaction_type: str
    content_id: Optional[str]
    content_topic: Optional[str]
    channel: Optional[str]
    sentiment: str
    interaction_metadata: Dict  # Renamed from metadata
    timestamp: datetime
    
    class Config:
        from_attributes = True


class PersonaInsight(BaseModel):
    """Persona insight schema"""
    likes: List[str] = []
    dislikes: List[str] = []
    preferred_tone: str = "professional"
    preferred_format: str = "standard"
    preferred_channels: List[str] = []
    optimal_timing: Optional[str] = None
    recommendations: List[str] = []


class PersonaDemographicInsight(BaseModel):
    """Demographic insights for a persona"""
    persona_id: int
    total_interactions: int
    regional_breakdown: Dict[str, Dict]
    age_breakdown: Dict[str, int]
    gender_breakdown: Dict[str, int]
    device_breakdown: Dict[str, int]
    time_breakdown: Dict[str, int]
    top_region: Optional[str]
    top_age_group: Optional[str]
    top_device: Optional[str]
    recommendations: List[str]

