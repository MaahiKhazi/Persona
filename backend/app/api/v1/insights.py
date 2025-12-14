"""
Insights API endpoints
"""
from fastapi import APIRouter, Depends, Query, UploadFile, File
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.schemas.content import (
    InsightRequest, InsightResponse,
    RegionalInsightRequest, RegionalInsightResponse,
    AllRegionsOverview, RegionalSalesDataCreate, RegionalSalesDataResponse
)
from app.services.insight_service import InsightService
from app.services.regional_insight_service import RegionalInsightService

router = APIRouter()


@router.post("/generate", response_model=InsightResponse)
async def generate_insight(
    request: InsightRequest,
    db: Session = Depends(get_db),
    user_id: int = 1  # TODO: Get from auth
):
    """Generate insights"""
    insight = await InsightService.generate_insight(db, request, user_id)
    return insight


@router.get("/", response_model=List[InsightResponse])
async def get_insights(
    insight_type: Optional[str] = None,
    limit: int = 50,
    db: Session = Depends(get_db),
    user_id: int = 1  # TODO: Get from auth
):
    """Get insights"""
    insights = await InsightService.get_insights(db, user_id, insight_type, limit)
    return insights


# ============ Regional Insights Endpoints ============

@router.get("/regional/overview", response_model=AllRegionsOverview)
async def get_all_regions_overview(
    db: Session = Depends(get_db)
):
    """Get overview of all regions with sales data and insights"""
    service = RegionalInsightService(db)
    return await service.get_all_regions_overview()


@router.post("/regional/generate", response_model=RegionalInsightResponse)
async def generate_regional_insight(
    request: RegionalInsightRequest,
    db: Session = Depends(get_db)
):
    """Generate detailed insights for a specific region including:
    - Top selling products
    - Customer demographics
    - Ad recommendations
    - Seasonal opportunities
    """
    service = RegionalInsightService(db)
    return await service.generate_regional_insight(request)


@router.get("/regional/{region_name}", response_model=RegionalInsightResponse)
async def get_regional_insight(
    region_name: str,
    include_ads: bool = Query(default=True, description="Include ad recommendations"),
    product_category: Optional[str] = Query(default=None, description="Filter by product category"),
    db: Session = Depends(get_db)
):
    """Get insights for a specific region (North, South, East, West, Central)"""
    service = RegionalInsightService(db)
    request = RegionalInsightRequest(
        region_name=region_name,
        product_category=product_category,
        include_ad_recommendations=include_ads
    )
    return await service.generate_regional_insight(request)


@router.get("/regional/regions/list")
async def list_available_regions():
    """Get list of available regions and their states"""
    from app.services.regional_insight_service import INDIA_REGIONS
    return {
        "regions": list(INDIA_REGIONS.keys()),
        "region_states": INDIA_REGIONS
    }


@router.post("/regional/sales-data", response_model=RegionalSalesDataResponse)
async def add_regional_sales_data(
    data: RegionalSalesDataCreate,
    db: Session = Depends(get_db)
):
    """Add regional sales data for analysis"""
    service = RegionalInsightService(db)
    return await service.add_sales_data(data)


@router.post("/regional/upload-csv")
async def upload_regional_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Upload CSV file with regional sales data

    Expected columns: region, state, city, product_category, product_name, units_sold, revenue, avg_order_value
    """
    content = await file.read()
    content_str = content.decode('utf-8')

    service = RegionalInsightService(db)
    result = await service.upload_csv_data(content_str)
    return result


@router.get("/regional/csv-template", response_class=PlainTextResponse)
async def get_csv_template():
    """Get CSV template for regional sales data"""
    template = """region,state,city,product_category,product_name,units_sold,revenue,avg_order_value
North,Delhi,New Delhi,Electronics,Smartphones,15000,75000000,5000
South,Karnataka,Bangalore,Electronics,Laptops,18000,162000000,9000
East,West Bengal,Kolkata,Fashion,Handloom Sarees,10000,40000000,4000
West,Maharashtra,Mumbai,Electronics,Smartphones,25000,150000000,6000
Central,Madhya Pradesh,Indore,Electronics,Smartphones,8000,40000000,5000"""
    return template


@router.get("/regional/download-data", response_class=PlainTextResponse)
async def download_regional_data():
    """Download current regional sales data as CSV"""
    import os
    from app.services.regional_insight_service import CSV_FILE

    if os.path.exists(CSV_FILE):
        with open(CSV_FILE, 'r', encoding='utf-8') as f:
            return f.read()
    return "No data available"

