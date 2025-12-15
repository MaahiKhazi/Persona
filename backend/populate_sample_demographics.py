"""
Populate Sample Demographic Data
This script adds sample interaction data with demographics to test the demographics dashboard
"""
import asyncio
import random
from datetime import datetime, timedelta
from app.core.qdrant_client import get_qdrant_client
from qdrant_client.models import PointStruct
import numpy as np

# Sample data pools
REGIONS = ['North', 'South', 'East', 'West', 'Central']
AGE_GROUPS = ['18-24', '25-34', '35-44', '45+']
GENDERS = ['Male', 'Female', 'Other']
STATES = ['Maharashtra', 'Karnataka', 'Tamil Nadu', 'Delhi', 'Gujarat', 'Telangana', 'West Bengal']
CITIES = ['Mumbai', 'Bangalore', 'Chennai', 'Delhi', 'Ahmedabad', 'Hyderabad', 'Kolkata', 'Pune']
DEVICES = ['Mobile', 'Desktop', 'Tablet']
TIMES = ['Morning', 'Afternoon', 'Evening', 'Night']
SENTIMENTS = ['positive', 'neutral', 'negative']
CHANNELS = ['web', 'mobile_app', 'email']
INTERACTION_TYPES = ['view', 'click', 'finalize', 'share']


def generate_sample_interactions(persona_id: int, num_interactions: int = 50):
    """Generate sample interaction data with realistic distributions"""

    interactions = []

    # Weighted distributions for more realistic data
    region_weights = [0.3, 0.25, 0.2, 0.15, 0.1]  # South India dominant
    age_weights = [0.2, 0.4, 0.3, 0.1]  # 25-34 dominant
    device_weights = [0.6, 0.3, 0.1]  # Mobile dominant
    sentiment_weights = [0.6, 0.3, 0.1]  # Mostly positive

    for i in range(num_interactions):
        # Generate random embedding (768 dimensions for demo)
        embedding = np.random.randn(768).tolist()

        # Select weighted random values
        region = random.choices(REGIONS, weights=region_weights)[0]
        age_group = random.choices(AGE_GROUPS, weights=age_weights)[0]
        device = random.choices(DEVICES, weights=device_weights)[0]
        sentiment = random.choices(SENTIMENTS, weights=sentiment_weights)[0]

        # Create interaction payload
        payload = {
            "user_id": persona_id,
            "interaction_type": random.choice(INTERACTION_TYPES),
            "content_topic": random.choice(['product_launch', 'seasonal_sale', 'brand_story', 'testimonial']),
            "channel": random.choice(CHANNELS),
            "sentiment": sentiment,
            "region": region,
            "state": random.choice(STATES),
            "city": random.choice(CITIES),
            "age_group": age_group,
            "gender": random.choice(GENDERS),
            "device_type": device,
            "purchase_tier": random.choice(['New', 'Returning', 'VIP']),
            "time_of_day": random.choice(TIMES),
            "day_of_week": random.choice(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
            "timestamp": (datetime.now() - timedelta(days=random.randint(0, 30))).isoformat()
        }

        interactions.append(
            PointStruct(
                id=i + 1000,  # Start from 1000 to avoid conflicts
                vector=embedding,
                payload=payload
            )
        )

    return interactions


async def populate_demographics(persona_id: int = 1, num_interactions: int = 50):
    """Populate sample demographic data for a persona"""

    print(f"🚀 Populating {num_interactions} sample interactions for persona {persona_id}")

    # Initialize Qdrant client directly
    from qdrant_client import QdrantClient
    import os

    qdrant_url = os.getenv("QDRANT_URL", "http://qdrant:6333")
    qdrant_client = QdrantClient(url=qdrant_url)
    collection_name = f"persona_{persona_id}"

    try:
        # Check if collection exists
        collections = qdrant_client.get_collections()
        collection_exists = any(c.name == collection_name for c in collections.collections)

        if not collection_exists:
            print(f"⚠️  Collection {collection_name} doesn't exist. Creating it...")
            from qdrant_client.models import Distance, VectorParams
            qdrant_client.create_collection(
                collection_name=collection_name,
                vectors_config=VectorParams(size=768, distance=Distance.COSINE)
            )
            print(f"✅ Created collection {collection_name}")

        # Generate and insert sample data
        interactions = generate_sample_interactions(persona_id, num_interactions)

        qdrant_client.upsert(
            collection_name=collection_name,
            points=interactions
        )

        print(f"✅ Successfully added {num_interactions} sample interactions!")
        print(f"\n📊 Sample Data Distribution:")
        print(f"   - Regions: South India (30%), North (25%), East (20%), West (15%), Central (10%)")
        print(f"   - Age Groups: 25-34 (40%), 35-44 (30%), 18-24 (20%), 45+ (10%)")
        print(f"   - Devices: Mobile (60%), Desktop (30%), Tablet (10%)")
        print(f"   - Sentiment: Positive (60%), Neutral (30%), Negative (10%)")
        print(f"\n🎉 Demographics tab should now show data!")

    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    # Run the population script
    asyncio.run(populate_demographics(persona_id=1, num_interactions=50))
