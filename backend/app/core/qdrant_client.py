"""
Qdrant client initialization and utilities
"""
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct, Filter, FieldCondition, MatchValue
from app.config import settings
from typing import List, Dict, Any, Optional
import uuid

qdrant_client: QdrantClient = None

# Collection names
BRAND_PERSONAS_COLLECTION = "brand_personas"
PERSONA_CONTENT_COLLECTION = "persona_content"
PERSONA_IMAGES_COLLECTION = "persona_images"


async def init_qdrant():
    """Initialize Qdrant client and create collections"""
    global qdrant_client
    qdrant_client = QdrantClient(
        url=settings.QDRANT_URL,
        api_key=settings.QDRANT_API_KEY if settings.QDRANT_API_KEY else None
    )

    # Ensure collections exist
    await ensure_collection_exists(BRAND_PERSONAS_COLLECTION)
    await ensure_collection_exists(PERSONA_CONTENT_COLLECTION)
    await ensure_collection_exists(PERSONA_IMAGES_COLLECTION)

    return qdrant_client


def get_qdrant_client() -> QdrantClient:
    """Get Qdrant client instance"""
    if qdrant_client is None:
        raise RuntimeError("Qdrant client not initialized")
    return qdrant_client


async def ensure_collection_exists(collection_name: str):
    """Ensure a Qdrant collection exists"""
    client = get_qdrant_client()

    # Get list of collections and check if ours exists
    collections = client.get_collections().collections
    collection_names = [c.name for c in collections]

    if collection_name not in collection_names:
        client.create_collection(
            collection_name=collection_name,
            vectors_config=VectorParams(
                size=settings.VECTOR_SIZE,
                distance=Distance.COSINE
            )
        )


# ============ Brand Persona Functions ============

async def create_brand_persona(
    persona_name: str,
    embedding: List[float],
    metadata: Dict[str, Any]
) -> str:
    """Create a new brand persona in Qdrant"""
    client = get_qdrant_client()

    # Generate unique ID for the persona
    persona_id = str(uuid.uuid4())

    client.upsert(
        collection_name=BRAND_PERSONAS_COLLECTION,
        points=[
            PointStruct(
                id=abs(hash(persona_id)) % (2**63),
                vector=embedding,
                payload={
                    "persona_id": persona_id,
                    "persona_name": persona_name,
                    "content_count": 0,
                    **metadata
                }
            )
        ]
    )
    return persona_id


async def get_brand_persona(persona_id: str) -> Optional[Dict[str, Any]]:
    """Get a brand persona by ID"""
    client = get_qdrant_client()

    results = client.scroll(
        collection_name=BRAND_PERSONAS_COLLECTION,
        scroll_filter=Filter(
            must=[
                FieldCondition(
                    key="persona_id",
                    match=MatchValue(value=persona_id)
                )
            ]
        ),
        limit=1
    )

    if results[0]:
        return results[0][0].payload
    return None


async def get_all_brand_personas() -> List[Dict[str, Any]]:
    """Get all brand personas"""
    client = get_qdrant_client()

    results = client.scroll(
        collection_name=BRAND_PERSONAS_COLLECTION,
        limit=100
    )

    return [point.payload for point in results[0]]


async def update_persona_content_count(persona_id: str, count: int):
    """Update the content count for a persona"""
    client = get_qdrant_client()

    # Find the point
    results = client.scroll(
        collection_name=BRAND_PERSONAS_COLLECTION,
        scroll_filter=Filter(
            must=[
                FieldCondition(
                    key="persona_id",
                    match=MatchValue(value=persona_id)
                )
            ]
        ),
        limit=1,
        with_vectors=True
    )

    if results[0]:
        point = results[0][0]
        payload = point.payload
        payload["content_count"] = count

        client.upsert(
            collection_name=BRAND_PERSONAS_COLLECTION,
            points=[
                PointStruct(
                    id=point.id,
                    vector=point.vector,
                    payload=payload
                )
            ]
        )


# ============ Persona Content Functions ============

async def store_persona_content(
    persona_id: str,
    content_text: str,
    embedding: List[float],
    metadata: Dict[str, Any]
) -> str:
    """Store generated content for a persona"""
    client = get_qdrant_client()

    content_id = str(uuid.uuid4())

    client.upsert(
        collection_name=PERSONA_CONTENT_COLLECTION,
        points=[
            PointStruct(
                id=abs(hash(content_id)) % (2**63),
                vector=embedding,
                payload={
                    "content_id": content_id,
                    "persona_id": persona_id,
                    "content_text": content_text,
                    **metadata
                }
            )
        ]
    )

    # Update persona content count
    content_count = await get_persona_content_count(persona_id)
    await update_persona_content_count(persona_id, content_count)

    return content_id


async def get_persona_content(
    persona_id: str,
    limit: int = 5
) -> List[Dict[str, Any]]:
    """Get previous content for a persona (for style learning)"""
    client = get_qdrant_client()

    results = client.scroll(
        collection_name=PERSONA_CONTENT_COLLECTION,
        scroll_filter=Filter(
            must=[
                FieldCondition(
                    key="persona_id",
                    match=MatchValue(value=persona_id)
                )
            ]
        ),
        limit=limit
    )

    return [point.payload for point in results[0]]


async def get_persona_content_count(persona_id: str) -> int:
    """Get count of content for a persona"""
    client = get_qdrant_client()

    results = client.scroll(
        collection_name=PERSONA_CONTENT_COLLECTION,
        scroll_filter=Filter(
            must=[
                FieldCondition(
                    key="persona_id",
                    match=MatchValue(value=persona_id)
                )
            ]
        ),
        limit=1000
    )

    return len(results[0])


async def search_similar_content_for_persona(
    persona_id: str,
    query_embedding: List[float],
    limit: int = 3
) -> List[Dict[str, Any]]:
    """Search for similar content within a persona's history"""
    client = get_qdrant_client()

    results = client.search(
        collection_name=PERSONA_CONTENT_COLLECTION,
        query_vector=query_embedding,
        query_filter=Filter(
            must=[
                FieldCondition(
                    key="persona_id",
                    match=MatchValue(value=persona_id)
                )
            ]
        ),
        limit=limit
    )

    return [
        {
            "score": hit.score,
            **hit.payload
        }
        for hit in results
    ]


# ============ Persona Image Functions ============

async def store_persona_image(
    persona_id: str,
    image_embedding: List[float],
    image_description: str,
    metadata: Dict[str, Any],
    image_bytes_b64: str = None  # Base64 encoded image for style reference
) -> str:
    """Store image embedding and optionally image bytes for a persona"""
    client = get_qdrant_client()

    image_id = str(uuid.uuid4())

    payload = {
        "image_id": image_id,
        "persona_id": persona_id,
        "image_description": image_description,
        **metadata
    }

    # Store base64 image bytes for image-to-image style transfer
    if image_bytes_b64:
        payload["image_data"] = image_bytes_b64
        print(f"[QDRANT] Storing image data ({len(image_bytes_b64)} chars base64)")

    client.upsert(
        collection_name=PERSONA_IMAGES_COLLECTION,
        points=[
            PointStruct(
                id=abs(hash(image_id)) % (2**63),
                vector=image_embedding,
                payload=payload
            )
        ]
    )

    print(f"[QDRANT] Stored image embedding for persona {persona_id}, image_id: {image_id}")
    return image_id


async def get_persona_images(
    persona_id: str,
    limit: int = 5
) -> List[Dict[str, Any]]:
    """Get previous images for a persona (for style reference)"""
    client = get_qdrant_client()

    results = client.scroll(
        collection_name=PERSONA_IMAGES_COLLECTION,
        scroll_filter=Filter(
            must=[
                FieldCondition(
                    key="persona_id",
                    match=MatchValue(value=persona_id)
                )
            ]
        ),
        limit=limit
    )

    return [point.payload for point in results[0]]


async def search_similar_images_for_persona(
    persona_id: str,
    query_embedding: List[float],
    limit: int = 3
) -> List[Dict[str, Any]]:
    """Search for similar images within a persona's history"""
    client = get_qdrant_client()

    results = client.search(
        collection_name=PERSONA_IMAGES_COLLECTION,
        query_vector=query_embedding,
        query_filter=Filter(
            must=[
                FieldCondition(
                    key="persona_id",
                    match=MatchValue(value=persona_id)
                )
            ]
        ),
        limit=limit
    )

    return [
        {
            "score": hit.score,
            **hit.payload
        }
        for hit in results
    ]


async def get_persona_image_count(persona_id: str) -> int:
    """Get count of images for a persona"""
    client = get_qdrant_client()

    results = client.scroll(
        collection_name=PERSONA_IMAGES_COLLECTION,
        scroll_filter=Filter(
            must=[
                FieldCondition(
                    key="persona_id",
                    match=MatchValue(value=persona_id)
                )
            ]
        ),
        limit=1000
    )

    return len(results[0])


# ============ Collection Stats ============

async def get_collection_count(collection_name: str) -> int:
    """Get the number of points in a collection"""
    client = get_qdrant_client()

    try:
        collection_info = client.get_collection(collection_name)
        return collection_info.points_count
    except Exception:
        return 0


async def get_qdrant_stats() -> Dict[str, Any]:
    """Get stats for all collections"""
    return {
        "brand_personas": await get_collection_count(BRAND_PERSONAS_COLLECTION),
        "persona_content": await get_collection_count(PERSONA_CONTENT_COLLECTION)
    }
