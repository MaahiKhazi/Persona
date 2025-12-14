"""
Content generation schemas
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


# ============ Brand Persona Schemas ============

class CreateBrandPersonaRequest(BaseModel):
    """Request to create a new brand persona"""
    name: str = Field(..., description="Brand name (e.g., Myntra, Nike)")
    description: str = Field(..., description="Brand description and identity")
    brand_voice: str = Field(..., description="Brand voice/tone (e.g., playful, professional, luxurious)")
    target_audience: str = Field(..., description="Target audience description")
    visual_style: str = Field(default="modern", description="Visual style preference")
    color_palette: Optional[List[str]] = Field(default=[], description="Brand colors")
    keywords: Optional[List[str]] = Field(default=[], description="Brand keywords")
    example_content: Optional[str] = Field(default=None, description="Example content for style reference")
    # Branding assets
    logo_base64: Optional[str] = Field(default=None, description="Brand logo as base64 encoded image")
    banner_base64: Optional[str] = Field(default=None, description="Brand banner/header image as base64")
    taglines: Optional[List[str]] = Field(default=[], description="Brand taglines/slogans")


class BrandPersonaResponse(BaseModel):
    """Brand persona response"""
    persona_id: str
    persona_name: str
    description: str
    brand_voice: str
    target_audience: str
    visual_style: str
    color_palette: List[str]
    keywords: List[str]
    content_count: int
    # Branding assets
    logo_url: Optional[str] = None
    banner_url: Optional[str] = None
    taglines: List[str] = []


class BrandPersonaListResponse(BaseModel):
    """List of brand personas"""
    personas: List[BrandPersonaResponse]
    total: int


# ============ Content Generation Schemas ============

class BrandContentRequest(BaseModel):
    """Request to generate content for a brand persona"""
    persona_id: str = Field(..., description="Brand persona ID")
    content_type: str = Field(default="social", description="Type: email, social, blog, ad")
    topic: Optional[str] = Field(default=None, description="Content topic")
    additional_context: Optional[str] = Field(default=None, description="Additional context or requirements")
    include_image: bool = Field(default=True, description="Generate image with Nano Banana")


class PreviousContentExample(BaseModel):
    """Previous content example for style reference"""
    content_text: str
    content_type: str
    topic: Optional[str] = None


class BrandContentResponse(BaseModel):
    """Response for brand content generation"""
    content_id: str
    persona_id: str
    persona_name: str
    text_content: str
    image_url: Optional[str] = None
    image_source: Optional[str] = None
    content_type: str
    topic: Optional[str] = None
    style_examples_used: int  # Number of previous text examples used for style consistency
    is_first_content: bool  # True if this is the first content for this persona
    image_styles_used: int = 0  # Number of previous image styles used for visual consistency
    is_saved: bool = False  # Whether content has been saved to style memory


class FinalizeContentRequest(BaseModel):
    """Request to finalize and save content to style memory"""
    persona_id: str = Field(..., description="Brand persona ID")
    text_content: str = Field(..., description="Final text content to save")
    image_base64: Optional[str] = Field(default=None, description="Final image as base64 (if any)")
    content_type: str = Field(default="social", description="Type: email, social, blog, ad")
    topic: Optional[str] = Field(default=None, description="Content topic")


class FinalizeContentResponse(BaseModel):
    """Response after finalizing content"""
    success: bool
    content_id: str
    message: str


class PersonaContentHistoryResponse(BaseModel):
    """Content history for a persona"""
    persona_id: str
    persona_name: str
    content_history: List[Dict[str, Any]]
    total_content: int


# ============ Legacy Schemas (keeping for backwards compatibility) ============

class ContentGenerationRequest(BaseModel):
    """Content generation request schema"""
    persona_id: int
    content_type: str = Field(..., description="Type: email, social, blog, ad")
    topic: Optional[str] = None
    channel: Optional[str] = None
    include_image: bool = True
    image_source: Optional[str] = Field(default="ai", description="Image source: 'ai' for Gemini generation, 'freepik' for stock images")
    brand_guidelines: Optional[Dict] = {}
    product_images: Optional[List[str]] = Field(default=[], description="Base64 encoded product images to feature")


class GeneratedContentResponse(BaseModel):
    """Generated content response schema"""
    id: int
    persona_id: int
    content_type: str
    text_content: str
    image_url: Optional[str] = None
    image_source: Optional[str] = None
    channel: Optional[str] = None
    content_metadata: Dict
    created_at: datetime

    class Config:
        from_attributes = True


class InsightRequest(BaseModel):
    """Insight generation request schema"""
    persona_id: Optional[int] = None
    insight_type: str = "market"
    scope: str = "aggregate"
    region: Optional[str] = None  # For regional insights


class InsightResponse(BaseModel):
    """Insight response schema"""
    id: int
    insight_type: str
    title: str
    description: str
    recommendations: List[str]
    insight_metadata: Dict
    created_at: datetime

    class Config:
        from_attributes = True


# ============ Regional Insights Schemas ============

class RegionalSalesDataCreate(BaseModel):
    """Create regional sales data"""
    region_name: str = Field(..., description="Region: North, South, East, West, Central")
    state: str = Field(..., description="State name")
    city: Optional[str] = Field(default=None, description="City name")
    product_category: str = Field(..., description="Product category")
    product_name: str = Field(..., description="Product name")
    sales_volume: int = Field(default=0)
    revenue: int = Field(default=0, description="Revenue in paise/cents")
    units_sold: int = Field(default=0)
    customer_demographics: Optional[Dict[str, Any]] = Field(default={})
    seasonal_trend: Optional[str] = Field(default=None)
    avg_order_value: int = Field(default=0)


class RegionalSalesDataResponse(BaseModel):
    """Regional sales data response"""
    id: int
    region_name: str
    state: str
    city: Optional[str]
    product_category: str
    product_name: str
    sales_volume: int
    revenue: int
    units_sold: int
    customer_demographics: Dict[str, Any]
    seasonal_trend: Optional[str]
    avg_order_value: int
    created_at: datetime

    class Config:
        from_attributes = True


class RegionalProductInsight(BaseModel):
    """Product insights for a region"""
    product_category: str
    product_name: str
    total_sales: int
    total_revenue: int
    popularity_rank: int
    growth_trend: str  # rising, stable, declining
    target_demographic: Dict[str, Any]


class RegionalInsightRequest(BaseModel):
    """Request for regional insights"""
    region_name: Optional[str] = Field(default=None, description="Specific region or None for all")
    state: Optional[str] = Field(default=None, description="Specific state")
    product_category: Optional[str] = Field(default=None, description="Filter by category")
    include_ad_recommendations: bool = Field(default=True)


class RegionalAdRecommendation(BaseModel):
    """Ad recommendation for a region"""
    ad_type: str  # social, display, video, email
    target_audience: str
    recommended_products: List[str]
    suggested_timing: str
    budget_allocation: str  # high, medium, low priority
    creative_suggestions: List[str]
    expected_performance: str


class RegionalInsightResponse(BaseModel):
    """Complete regional insight response"""
    region_name: str
    states_covered: List[str]
    top_products: List[RegionalProductInsight]
    customer_profile: Dict[str, Any]
    seasonal_opportunities: List[str]
    ad_recommendations: List[RegionalAdRecommendation]
    market_summary: str
    actionable_insights: List[str]
    generated_at: datetime


class AllRegionsOverview(BaseModel):
    """Overview of all regions"""
    regions: List[Dict[str, Any]]
    total_sales: int
    top_performing_region: str
    growth_opportunities: List[str]
    cross_region_insights: List[str]
