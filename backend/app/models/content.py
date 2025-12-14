"""
Content generation models
"""
from sqlalchemy import Column, Integer, String, DateTime, JSON, Text, ForeignKey
from sqlalchemy.sql import func
from app.core.database import Base


class GeneratedContent(Base):
    """Generated content model"""
    __tablename__ = "generated_content"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    persona_id = Column(Integer, ForeignKey("personas.id"))
    content_type = Column(String)  # email, social, blog, etc.
    text_content = Column(Text)
    image_url = Column(String)
    image_source = Column(String)  # generated, freepik
    channel = Column(String)
    content_metadata = Column(JSON, default={})  # Renamed from 'metadata' (reserved in SQLAlchemy)
    performance_metrics = Column(JSON, default={})
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    delivered_at = Column(DateTime(timezone=True))


class Insight(Base):
    """Generated insight model"""
    __tablename__ = "insights"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    insight_type = Column(String)  # market, persona, trend, regional, etc.
    title = Column(String)
    description = Column(Text)
    recommendations = Column(JSON, default=[])
    insight_metadata = Column(JSON, default={})  # Renamed from 'metadata' (reserved in SQLAlchemy)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class RegionalSalesData(Base):
    """Regional sales data for area-wise insights"""
    __tablename__ = "regional_sales_data"

    id = Column(Integer, primary_key=True, index=True)
    region_name = Column(String, index=True)  # North, South, East, West, Central
    state = Column(String, index=True)
    city = Column(String, index=True)
    product_category = Column(String)  # Electronics, Fashion, Home, etc.
    product_name = Column(String)
    sales_volume = Column(Integer, default=0)
    revenue = Column(Integer, default=0)  # in cents/paise
    units_sold = Column(Integer, default=0)
    customer_demographics = Column(JSON, default={})  # age_group, gender distribution
    seasonal_trend = Column(String)  # peak_summer, festival_season, etc.
    avg_order_value = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class RegionalAdPerformance(Base):
    """Track ad performance by region for optimization"""
    __tablename__ = "regional_ad_performance"

    id = Column(Integer, primary_key=True, index=True)
    region_name = Column(String, index=True)
    state = Column(String, index=True)
    ad_type = Column(String)  # social, display, video, email
    product_category = Column(String)
    impressions = Column(Integer, default=0)
    clicks = Column(Integer, default=0)
    conversions = Column(Integer, default=0)
    spend = Column(Integer, default=0)  # in cents/paise
    ctr = Column(String)  # click-through rate
    conversion_rate = Column(String)
    best_performing_time = Column(String)  # morning, afternoon, evening, night
    best_performing_day = Column(String)  # weekday, weekend
    ad_metadata = Column(JSON, default={})
    created_at = Column(DateTime(timezone=True), server_default=func.now())

