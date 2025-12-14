"""
Script to pre-populate Qdrant with sample personas and content
"""
import asyncio
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.core.qdrant_client import (
    init_qdrant,
    upsert_persona,
    upsert_content,
    get_collection_count,
    PERSONAS_COLLECTION,
    CONTENT_COLLECTION
)
from app.core.gemini_client import generate_embeddings

# Sample personas representing different audience segments
SAMPLE_PERSONAS = [
    {
        "persona_id": "tech_enthusiast_young",
        "name": "Tech-Savvy Young Professional",
        "description": "Young professionals aged 25-35 who love technology, gadgets, and innovation. They are early adopters, active on social media, and prefer digital-first experiences.",
        "demographics": {
            "age_range": "25-35",
            "income": "high",
            "education": "college+"
        },
        "interests": ["technology", "gadgets", "AI", "startups", "productivity apps", "gaming"],
        "preferred_tone": "casual and innovative",
        "preferred_channels": ["social media", "email", "mobile app"],
        "pain_points": ["information overload", "work-life balance", "staying updated"],
        "buying_behavior": "research-driven, values reviews and comparisons"
    },
    {
        "persona_id": "busy_parent",
        "name": "Busy Working Parent",
        "description": "Parents aged 30-45 juggling work and family. They value convenience, time-saving solutions, and family-friendly products. Price-conscious but willing to pay for quality.",
        "demographics": {
            "age_range": "30-45",
            "income": "middle",
            "education": "varied"
        },
        "interests": ["family activities", "home improvement", "health", "education", "meal planning"],
        "preferred_tone": "warm and practical",
        "preferred_channels": ["email", "SMS", "social media"],
        "pain_points": ["time management", "budget constraints", "family coordination"],
        "buying_behavior": "convenience-focused, brand loyal when satisfied"
    },
    {
        "persona_id": "health_fitness",
        "name": "Health & Fitness Enthusiast",
        "description": "Health-conscious individuals aged 20-40 who prioritize fitness, nutrition, and wellness. They follow fitness influencers and invest in their health.",
        "demographics": {
            "age_range": "20-40",
            "income": "middle-high",
            "education": "varied"
        },
        "interests": ["fitness", "nutrition", "yoga", "running", "supplements", "mental wellness"],
        "preferred_tone": "motivational and energetic",
        "preferred_channels": ["Instagram", "YouTube", "fitness apps", "email"],
        "pain_points": ["maintaining motivation", "finding time to exercise", "nutrition guidance"],
        "buying_behavior": "quality over price, influenced by reviews and endorsements"
    },
    {
        "persona_id": "eco_conscious",
        "name": "Eco-Conscious Consumer",
        "description": "Environmentally aware consumers aged 25-50 who prioritize sustainability. They seek eco-friendly products and are willing to pay premium for sustainable options.",
        "demographics": {
            "age_range": "25-50",
            "income": "middle-high",
            "education": "college+"
        },
        "interests": ["sustainability", "organic products", "climate action", "ethical fashion", "zero waste"],
        "preferred_tone": "authentic and purpose-driven",
        "preferred_channels": ["email", "social media", "blogs"],
        "pain_points": ["greenwashing", "finding truly sustainable products", "higher costs"],
        "buying_behavior": "research-intensive, values transparency and certifications"
    },
    {
        "persona_id": "luxury_shopper",
        "name": "Luxury & Premium Shopper",
        "description": "Affluent consumers aged 35-60 who appreciate luxury, exclusivity, and premium experiences. They value quality, craftsmanship, and personalized service.",
        "demographics": {
            "age_range": "35-60",
            "income": "high",
            "education": "college+"
        },
        "interests": ["luxury fashion", "fine dining", "travel", "art", "wine", "exclusive events"],
        "preferred_tone": "sophisticated and exclusive",
        "preferred_channels": ["email", "exclusive events", "personal outreach"],
        "pain_points": ["finding unique products", "personalized service expectations", "privacy"],
        "buying_behavior": "experience-driven, values exclusivity and personalization"
    },
    {
        "persona_id": "small_business_owner",
        "name": "Small Business Owner",
        "description": "Entrepreneurs aged 30-55 running small to medium businesses. They need efficient solutions, value ROI, and seek tools to grow their business.",
        "demographics": {
            "age_range": "30-55",
            "income": "varied",
            "education": "varied"
        },
        "interests": ["business growth", "marketing", "automation", "networking", "finance"],
        "preferred_tone": "professional and results-oriented",
        "preferred_channels": ["email", "LinkedIn", "webinars"],
        "pain_points": ["limited budget", "time constraints", "finding reliable solutions"],
        "buying_behavior": "ROI-focused, values case studies and testimonials"
    },
    {
        "persona_id": "senior_consumer",
        "name": "Active Senior Consumer",
        "description": "Active adults aged 55-75 who are digitally connected but prefer straightforward experiences. They value reliability, customer service, and clear communication.",
        "demographics": {
            "age_range": "55-75",
            "income": "middle-high",
            "education": "varied"
        },
        "interests": ["travel", "health", "grandchildren", "gardening", "news", "community"],
        "preferred_tone": "respectful and clear",
        "preferred_channels": ["email", "phone", "direct mail"],
        "pain_points": ["complex technology", "small text", "poor customer service"],
        "buying_behavior": "brand loyal, values trust and reliability"
    },
    {
        "persona_id": "student_budget",
        "name": "Budget-Conscious Student",
        "description": "College students aged 18-25 on tight budgets. They are digital natives, trend-aware, and seek value deals and student discounts.",
        "demographics": {
            "age_range": "18-25",
            "income": "low",
            "education": "college"
        },
        "interests": ["social media", "gaming", "music", "fashion", "food", "experiences"],
        "preferred_tone": "fun and relatable",
        "preferred_channels": ["TikTok", "Instagram", "SMS", "mobile apps"],
        "pain_points": ["budget constraints", "FOMO", "academic stress"],
        "buying_behavior": "deal-seeking, influenced by peers and trends"
    }
]

# Sample marketing content templates
SAMPLE_CONTENT = [
    {
        "content_id": "tech_product_launch",
        "title": "Tech Product Launch Campaign",
        "description": "Marketing content for launching new technology products targeting early adopters",
        "content_type": "email",
        "target_audience": "tech enthusiasts, early adopters, young professionals",
        "tone": "exciting and innovative",
        "keywords": ["innovation", "cutting-edge", "exclusive access", "early adopter", "tech"],
        "template": "Introducing the future of {product}. Be among the first to experience {feature}."
    },
    {
        "content_id": "family_savings",
        "title": "Family Savings Campaign",
        "description": "Promotional content for family-oriented deals and savings",
        "content_type": "email",
        "target_audience": "parents, families, budget-conscious shoppers",
        "tone": "warm and practical",
        "keywords": ["family", "savings", "value", "convenient", "kids", "home"],
        "template": "Make family time special with {product}. Save {discount}% this week!"
    },
    {
        "content_id": "fitness_motivation",
        "title": "Fitness Motivation Campaign",
        "description": "Motivational content for fitness products and services",
        "content_type": "social",
        "target_audience": "fitness enthusiasts, health-conscious consumers",
        "tone": "motivational and energetic",
        "keywords": ["fitness", "goals", "transform", "strength", "wellness", "healthy"],
        "template": "Your fitness journey starts here. {product} helps you achieve {benefit}."
    },
    {
        "content_id": "sustainable_choice",
        "title": "Sustainability Campaign",
        "description": "Eco-friendly messaging for sustainable products",
        "content_type": "blog",
        "target_audience": "eco-conscious consumers, sustainability advocates",
        "tone": "authentic and purpose-driven",
        "keywords": ["sustainable", "eco-friendly", "planet", "green", "ethical", "organic"],
        "template": "Choose better for the planet. {product} is {sustainability_feature}."
    },
    {
        "content_id": "luxury_exclusive",
        "title": "Luxury Exclusive Campaign",
        "description": "Premium content for luxury products and experiences",
        "content_type": "email",
        "target_audience": "luxury shoppers, high-income consumers",
        "tone": "sophisticated and exclusive",
        "keywords": ["exclusive", "luxury", "premium", "craftsmanship", "limited edition"],
        "template": "Experience unparalleled {quality}. An exclusive invitation to {experience}."
    },
    {
        "content_id": "business_growth",
        "title": "Business Growth Campaign",
        "description": "B2B content for business solutions",
        "content_type": "email",
        "target_audience": "small business owners, entrepreneurs, decision makers",
        "tone": "professional and results-oriented",
        "keywords": ["ROI", "growth", "efficiency", "scale", "business", "solution"],
        "template": "Grow your business with {product}. See {result} in just {timeframe}."
    },
    {
        "content_id": "student_deals",
        "title": "Student Deals Campaign",
        "description": "Student-focused promotions and discounts",
        "content_type": "social",
        "target_audience": "students, young adults, budget shoppers",
        "tone": "fun and relatable",
        "keywords": ["student discount", "deal", "save", "budget", "trending", "viral"],
        "template": "Student life hack: Get {product} for {discount}% off with your student ID!"
    },
    {
        "content_id": "senior_trust",
        "title": "Senior Trust Campaign",
        "description": "Clear, trustworthy messaging for senior consumers",
        "content_type": "email",
        "target_audience": "seniors, retirees, mature consumers",
        "tone": "respectful and clear",
        "keywords": ["reliable", "trusted", "simple", "quality", "service", "support"],
        "template": "Trusted by millions. {product} provides {benefit} with dedicated support."
    }
]


async def populate_personas():
    """Populate Qdrant with sample personas"""
    print("Populating personas...")

    for persona in SAMPLE_PERSONAS:
        # Create text for embedding
        embed_text = f"""
        {persona['name']}: {persona['description']}
        Interests: {', '.join(persona['interests'])}
        Preferred tone: {persona['preferred_tone']}
        Demographics: {persona['demographics']}
        """

        # Generate embedding
        embeddings = await generate_embeddings([embed_text])

        # Store in Qdrant
        await upsert_persona(
            persona_id=persona['persona_id'],
            embedding=embeddings[0],
            metadata=persona
        )
        print(f"  Added persona: {persona['name']}")

    count = await get_collection_count(PERSONAS_COLLECTION)
    print(f"Total personas in Qdrant: {count}")


async def populate_content():
    """Populate Qdrant with sample content"""
    print("\nPopulating content...")

    for content in SAMPLE_CONTENT:
        # Create text for embedding
        embed_text = f"""
        {content['title']}: {content['description']}
        Target audience: {content['target_audience']}
        Tone: {content['tone']}
        Keywords: {', '.join(content['keywords'])}
        """

        # Generate embedding
        embeddings = await generate_embeddings([embed_text])

        # Store in Qdrant
        await upsert_content(
            content_id=content['content_id'],
            embedding=embeddings[0],
            metadata=content
        )
        print(f"  Added content: {content['title']}")

    count = await get_collection_count(CONTENT_COLLECTION)
    print(f"Total content in Qdrant: {count}")


async def main():
    """Main function to populate Qdrant"""
    print("=" * 50)
    print("Pre-populating Qdrant with sample data")
    print("=" * 50)

    # Initialize Qdrant
    await init_qdrant()

    # Populate data
    await populate_personas()
    await populate_content()

    print("\n" + "=" * 50)
    print("Qdrant population complete!")
    print("=" * 50)


if __name__ == "__main__":
    asyncio.run(main())
