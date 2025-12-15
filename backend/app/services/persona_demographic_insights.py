"""
Persona Demographic Insights Service
Aggregates and analyzes demographic patterns from interaction data stored in Qdrant
"""
from collections import defaultdict
from typing import Dict, List, Optional
from app.core.qdrant_client import get_qdrant_client


class PersonaDemographicInsights:
    """Service for generating demographic insights from persona interactions"""

    @staticmethod
    async def get_persona_regional_insights(persona_id: int) -> Dict:
        """
        Get regional/demographic insights for a specific persona

        Aggregates interaction data from Qdrant and analyzes patterns across:
        - Regions (North, South, East, West, Central)
        - Age groups (18-24, 25-34, 35-44, 45+)
        - Gender (Male, Female, Other)
        - Device types (Mobile, Desktop, Tablet)
        - Time of day (Morning, Afternoon, Evening, Night)

        Args:
            persona_id: The persona ID to analyze

        Returns:
            Dictionary containing demographic breakdowns and insights
        """
        qdrant_client = get_qdrant_client()
        collection_name = f"persona_{persona_id}"

        try:
            # Fetch all interactions from Qdrant
            results = qdrant_client.scroll(
                collection_name=collection_name,
                limit=1000  # Adjust based on expected interaction volume
            )

            interactions = results[0]

            if not interactions:
                return {
                    "persona_id": persona_id,
                    "total_interactions": 0,
                    "regional_breakdown": {},
                    "age_breakdown": {},
                    "gender_breakdown": {},
                    "device_breakdown": {},
                    "time_breakdown": {},
                    "top_region": None,
                    "top_age_group": None,
                    "top_device": None,
                    "recommendations": ["Start collecting interaction data to generate insights"]
                }

            # Initialize aggregation dictionaries
            regional_breakdown = defaultdict(lambda: {"count": 0, "positive": 0, "negative": 0})
            age_breakdown = defaultdict(int)
            gender_breakdown = defaultdict(int)
            device_breakdown = defaultdict(int)
            time_breakdown = defaultdict(int)
            state_breakdown = defaultdict(int)
            city_breakdown = defaultdict(int)

            # Aggregate interaction data
            for interaction in interactions:
                payload = interaction.payload

                # Regional aggregation
                region = payload.get('region', 'Unknown')
                if region != 'Unknown':
                    regional_breakdown[region]['count'] += 1
                    sentiment = payload.get('sentiment', 'neutral')
                    if sentiment == 'positive':
                        regional_breakdown[region]['positive'] += 1
                    elif sentiment == 'negative':
                        regional_breakdown[region]['negative'] += 1

                # Demographic aggregations
                age_group = payload.get('age_group', 'Unknown')
                if age_group != 'Unknown':
                    age_breakdown[age_group] += 1

                gender = payload.get('gender', 'Unknown')
                if gender != 'Unknown':
                    gender_breakdown[gender] += 1

                device_type = payload.get('device_type', 'Unknown')
                if device_type != 'Unknown':
                    device_breakdown[device_type] += 1

                time_of_day = payload.get('time_of_day', 'Unknown')
                if time_of_day != 'Unknown':
                    time_breakdown[time_of_day] += 1

                # Geographic granularity
                state = payload.get('state', 'Unknown')
                if state != 'Unknown':
                    state_breakdown[state] += 1

                city = payload.get('city', 'Unknown')
                if city != 'Unknown':
                    city_breakdown[city] += 1

            # Find top performers
            top_region = None
            top_age_group = None
            top_device = None
            top_time = None
            top_state = None
            top_city = None

            if regional_breakdown:
                top_region = max(regional_breakdown.items(), key=lambda x: x[1]['count'])[0]

            if age_breakdown:
                top_age_group = max(age_breakdown.items(), key=lambda x: x[1])[0]

            if device_breakdown:
                top_device = max(device_breakdown.items(), key=lambda x: x[1])[0]

            if time_breakdown:
                top_time = max(time_breakdown.items(), key=lambda x: x[1])[0]

            if state_breakdown:
                top_state = max(state_breakdown.items(), key=lambda x: x[1])[0]

            if city_breakdown:
                top_city = max(city_breakdown.items(), key=lambda x: x[1])[0]

            # Generate recommendations
            recommendations = generate_recommendations(
                regional_breakdown,
                age_breakdown,
                device_breakdown,
                time_breakdown,
                len(interactions)
            )

            return {
                "persona_id": persona_id,
                "total_interactions": len(interactions),
                "regional_breakdown": dict(regional_breakdown),
                "age_breakdown": dict(age_breakdown),
                "gender_breakdown": dict(gender_breakdown),
                "device_breakdown": dict(device_breakdown),
                "time_breakdown": dict(time_breakdown),
                "state_breakdown": dict(state_breakdown),
                "city_breakdown": dict(city_breakdown),
                "top_region": top_region,
                "top_age_group": top_age_group,
                "top_device": top_device,
                "top_time": top_time,
                "top_state": top_state,
                "top_city": top_city,
                "recommendations": recommendations
            }

        except Exception as e:
            print(f"[DEMOGRAPHIC INSIGHTS] Error: {e}")
            return {
                "persona_id": persona_id,
                "total_interactions": 0,
                "regional_breakdown": {},
                "age_breakdown": {},
                "gender_breakdown": {},
                "device_breakdown": {},
                "time_breakdown": {},
                "error": str(e),
                "recommendations": ["Collection doesn't exist yet. Start tracking interactions to generate insights."]
            }


def generate_recommendations(
    regional_data: Dict,
    age_data: Dict,
    device_data: Dict,
    time_data: Dict,
    total_interactions: int
) -> List[str]:
    """
    Generate actionable recommendations based on demographic patterns

    Args:
        regional_data: Regional breakdown with counts and sentiment
        age_data: Age group distribution
        device_data: Device type distribution
        time_data: Time of day distribution
        total_interactions: Total number of interactions

    Returns:
        List of recommendation strings
    """
    recommendations = []

    # Regional recommendations
    if regional_data:
        top_region = max(regional_data.items(), key=lambda x: x[1]['count'])
        region_name = top_region[0]
        region_count = top_region[1]['count']
        region_percentage = (region_count / total_interactions) * 100

        recommendations.append(
            f"Focus marketing efforts on {region_name} region "
            f"({region_percentage:.0f}% of interactions, {region_count} total)"
        )

        # Sentiment-based recommendations
        if top_region[1]['positive'] > top_region[1]['negative']:
            recommendations.append(
                f"{region_name} shows strong positive engagement. Consider increasing ad spend in this region."
            )
        elif top_region[1]['negative'] > top_region[1]['positive']:
            recommendations.append(
                f"{region_name} has mixed sentiment. Review content relevance for this region."
            )

    # Age group recommendations
    if age_data:
        top_age = max(age_data.items(), key=lambda x: x[1])
        age_group = top_age[0]
        age_count = top_age[1]
        age_percentage = (age_count / total_interactions) * 100

        recommendations.append(
            f"Target {age_group} age group (highest engagement: {age_percentage:.0f}%)"
        )

    # Device recommendations
    if device_data:
        top_device = max(device_data.items(), key=lambda x: x[1])
        device_type = top_device[0]
        device_percentage = (top_device[1] / total_interactions) * 100

        if device_type == 'Mobile':
            recommendations.append(
                f"Optimize content for mobile devices ({device_percentage:.0f}% of traffic). "
                "Ensure images are mobile-friendly and text is concise."
            )
        elif device_type == 'Desktop':
            recommendations.append(
                f"Desktop users dominate ({device_percentage:.0f}%). "
                "Leverage rich media and detailed content."
            )

    # Timing recommendations
    if time_data:
        top_time = max(time_data.items(), key=lambda x: x[1])
        time_period = top_time[0]
        time_percentage = (top_time[1] / total_interactions) * 100

        recommendations.append(
            f"Peak engagement during {time_period} ({time_percentage:.0f}%). "
            f"Schedule content and campaigns for {time_period.lower()} delivery."
        )

    # General recommendations based on sample size
    if total_interactions < 10:
        recommendations.append(
            "Limited data available. Continue collecting interactions for more accurate insights."
        )
    elif total_interactions < 50:
        recommendations.append(
            "Growing dataset. Insights will become more reliable with additional interactions."
        )

    return recommendations
