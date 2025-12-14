"""
Regional Insights Service - Simple CSV-based queries
No AI - just data aggregation and analysis
"""
import os
import csv
from datetime import datetime
from typing import List, Dict, Any, Optional
from collections import defaultdict
import pandas as pd

from app.schemas.content import (
    RegionalInsightRequest,
    RegionalInsightResponse,
    RegionalProductInsight,
    RegionalAdRecommendation,
    AllRegionsOverview,
)

# Path to CSV data
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data")
CSV_FILE = os.path.join(DATA_DIR, "regional_sales_data.csv")

# India region mapping
INDIA_REGIONS = {
    "North": ["Delhi", "Haryana", "Punjab", "Uttar Pradesh", "Uttarakhand", "Himachal Pradesh", "Jammu & Kashmir", "Rajasthan"],
    "South": ["Karnataka", "Tamil Nadu", "Kerala", "Andhra Pradesh", "Telangana"],
    "East": ["West Bengal", "Odisha", "Bihar", "Jharkhand", "Assam", "Sikkim"],
    "West": ["Maharashtra", "Gujarat", "Goa", "Madhya Pradesh", "Chhattisgarh"],
    "Central": ["Madhya Pradesh", "Chhattisgarh"]
}


class RegionalInsightService:
    """Simple CSV-based regional insights - no AI, just queries"""

    def __init__(self, db=None):
        self.db = db
        self.data = self._load_csv_data()

    def _load_csv_data(self) -> pd.DataFrame:
        """Load CSV data into pandas DataFrame"""
        try:
            if os.path.exists(CSV_FILE):
                df = pd.read_csv(CSV_FILE)
                print(f"[REGIONAL] Loaded {len(df)} rows from CSV")
                return df
            else:
                print(f"[REGIONAL] CSV file not found: {CSV_FILE}")
                return pd.DataFrame()
        except Exception as e:
            print(f"[REGIONAL] Error loading CSV: {e}")
            return pd.DataFrame()

    def _get_top_products_by_region(self, region: str, limit: int = 10) -> List[RegionalProductInsight]:
        """Get top selling products in a region"""
        if self.data.empty:
            return []

        # Filter by region
        region_data = self.data[self.data['region'] == region]

        if region_data.empty:
            return []

        # Group by product and sum sales
        product_sales = region_data.groupby(['product_category', 'product_name']).agg({
            'units_sold': 'sum',
            'revenue': 'sum'
        }).reset_index()

        # Sort by units sold
        product_sales = product_sales.sort_values('units_sold', ascending=False).head(limit)

        products = []
        for idx, row in product_sales.iterrows():
            rank = len(products) + 1
            products.append(RegionalProductInsight(
                product_category=row['product_category'],
                product_name=row['product_name'],
                total_sales=int(row['units_sold']),
                total_revenue=int(row['revenue']),
                popularity_rank=rank,
                growth_trend="rising" if rank <= 3 else "stable",
                target_demographic={"source": "csv_data"}
            ))

        return products

    def _get_category_breakdown(self, region: str) -> Dict[str, int]:
        """Get category-wise sales breakdown for a region"""
        if self.data.empty:
            return {}

        region_data = self.data[self.data['region'] == region]
        category_sales = region_data.groupby('product_category')['units_sold'].sum()
        return category_sales.to_dict()

    def _get_top_category(self, region: str) -> str:
        """Get top selling category in a region"""
        breakdown = self._get_category_breakdown(region)
        if breakdown:
            return max(breakdown, key=breakdown.get)
        return "N/A"

    def _get_state_breakdown(self, region: str) -> Dict[str, int]:
        """Get state-wise sales breakdown for a region"""
        if self.data.empty:
            return {}

        region_data = self.data[self.data['region'] == region]
        state_sales = region_data.groupby('state')['units_sold'].sum()
        return state_sales.to_dict()

    def _generate_simple_recommendations(self, region: str, top_products: List[RegionalProductInsight]) -> List[RegionalAdRecommendation]:
        """Generate simple rule-based ad recommendations (no AI)"""
        if not top_products:
            return []

        top_category = top_products[0].product_category if top_products else "General"
        top_product_names = [p.product_name for p in top_products[:3]]

        recommendations = []

        # Recommendation 1: Push top products
        recommendations.append(RegionalAdRecommendation(
            ad_type="social",
            target_audience=f"Users interested in {top_category}",
            recommended_products=top_product_names,
            suggested_timing="Evening 6-9 PM",
            budget_allocation="high",
            creative_suggestions=[
                f"Highlight {top_product_names[0]} as bestseller",
                "Use regional language",
                "Show customer reviews"
            ],
            expected_performance=f"High - {top_category} is top category in {region}"
        ))

        # Recommendation 2: Category focus
        if len(top_products) > 1:
            recommendations.append(RegionalAdRecommendation(
                ad_type="display",
                target_audience=f"{region} region shoppers",
                recommended_products=top_product_names,
                suggested_timing="Weekends",
                budget_allocation="medium",
                creative_suggestions=[
                    f"Bundle deals on {top_category}",
                    "Free delivery offers",
                    "Limited time discounts"
                ],
                expected_performance="Medium - Good for awareness"
            ))

        return recommendations

    def _generate_actionable_insights(self, region: str, top_products: List[RegionalProductInsight], category_breakdown: Dict[str, int]) -> List[str]:
        """Generate simple actionable insights from data"""
        insights = []

        if top_products:
            top = top_products[0]
            insights.append(f"Top seller: {top.product_name} ({top.total_sales:,} units) - increase inventory")

        if category_breakdown:
            top_cat = max(category_breakdown, key=category_breakdown.get)
            total = sum(category_breakdown.values())
            pct = (category_breakdown[top_cat] / total * 100) if total > 0 else 0
            insights.append(f"{top_cat} dominates with {pct:.1f}% of sales - focus marketing here")

        # Find underperforming categories
        if len(category_breakdown) > 1:
            min_cat = min(category_breakdown, key=category_breakdown.get)
            insights.append(f"{min_cat} has lowest sales - consider promotions or review product mix")

        if len(top_products) >= 3:
            insights.append(f"Top 3 products: {', '.join([p.product_name for p in top_products[:3]])}")

        return insights

    async def generate_regional_insight(self, request: RegionalInsightRequest) -> RegionalInsightResponse:
        """Generate insights for a specific region from CSV data"""
        region = request.region_name or "North"

        # Get data from CSV
        top_products = self._get_top_products_by_region(region)
        category_breakdown = self._get_category_breakdown(region)
        state_breakdown = self._get_state_breakdown(region)

        # Generate recommendations (rule-based, no AI)
        ad_recommendations = []
        if request.include_ad_recommendations:
            ad_recommendations = self._generate_simple_recommendations(region, top_products)

        # Generate insights
        actionable_insights = self._generate_actionable_insights(region, top_products, category_breakdown)

        # Calculate totals
        total_sales = sum(p.total_sales for p in top_products)
        total_revenue = sum(p.total_revenue for p in top_products)

        # Market summary (simple, no AI)
        top_cat = self._get_top_category(region)
        market_summary = f"{region} region: {total_sales:,} units sold, Rs {total_revenue/100000:.1f}L revenue. Top category: {top_cat}."

        return RegionalInsightResponse(
            region_name=region,
            states_covered=list(state_breakdown.keys()) if state_breakdown else INDIA_REGIONS.get(region, []),
            top_products=top_products,
            customer_profile={
                "category_breakdown": category_breakdown,
                "state_breakdown": state_breakdown,
                "total_units": total_sales,
                "total_revenue": total_revenue
            },
            seasonal_opportunities=[
                f"Push {top_cat} during peak season",
                "Festival promotions",
                "Weekend flash sales"
            ],
            ad_recommendations=ad_recommendations,
            market_summary=market_summary,
            actionable_insights=actionable_insights,
            generated_at=datetime.now()
        )

    async def get_all_regions_overview(self) -> AllRegionsOverview:
        """Get overview of all regions from CSV data"""
        regions_data = []
        total_sales = 0
        max_sales = 0
        top_region = "North"

        for region_name in INDIA_REGIONS.keys():
            if self.data.empty:
                region_sales = 0
            else:
                region_data = self.data[self.data['region'] == region_name]
                region_sales = int(region_data['units_sold'].sum()) if not region_data.empty else 0

            total_sales += region_sales
            if region_sales > max_sales:
                max_sales = region_sales
                top_region = region_name

            top_cat = self._get_top_category(region_name)

            regions_data.append({
                "region_name": region_name,
                "states": INDIA_REGIONS[region_name],
                "total_sales": region_sales,
                "top_category": top_cat
            })

        # Sort by sales
        regions_data.sort(key=lambda x: x['total_sales'], reverse=True)

        # Generate insights based on data
        growth_opportunities = []
        for r in regions_data:
            if r['total_sales'] < total_sales / len(regions_data):
                growth_opportunities.append(f"{r['region_name']} region underperforming - expand reach")

        if not growth_opportunities:
            growth_opportunities = ["All regions performing well", "Focus on maintaining growth"]

        cross_region_insights = [
            f"Top performing region: {top_region}",
            f"Total units sold across India: {total_sales:,}",
        ]

        # Compare categories across regions
        if not self.data.empty:
            overall_top_cat = self.data.groupby('product_category')['units_sold'].sum().idxmax()
            cross_region_insights.append(f"{overall_top_cat} is the top category nationwide")

        return AllRegionsOverview(
            regions=regions_data,
            total_sales=total_sales,
            top_performing_region=top_region,
            growth_opportunities=growth_opportunities,
            cross_region_insights=cross_region_insights
        )

    async def upload_csv_data(self, file_content: str) -> Dict[str, Any]:
        """Upload and replace CSV data"""
        try:
            # Ensure data directory exists
            os.makedirs(DATA_DIR, exist_ok=True)

            # Write new CSV
            with open(CSV_FILE, 'w', newline='', encoding='utf-8') as f:
                f.write(file_content)

            # Reload data
            self.data = self._load_csv_data()

            return {
                "success": True,
                "message": f"Uploaded {len(self.data)} rows",
                "columns": list(self.data.columns) if not self.data.empty else [],
                "row_count": len(self.data)
            }
        except Exception as e:
            return {
                "success": False,
                "message": str(e)
            }

    async def get_csv_template(self) -> str:
        """Return CSV template/headers"""
        return "region,state,city,product_category,product_name,units_sold,revenue,avg_order_value"
