"""
Freepik API client for reference images and fallback
Based on official Freepik API: https://github.com/freepik-company/ai-agents-hackathon
"""
import httpx
import base64
from app.config import settings
from typing import Optional, Dict, List, Tuple
from io import BytesIO


FREEPIK_BASE_URL = "https://api.freepik.com/v1"


async def search_freepik_resources(
    query: str,
    resource_type: str = "vector",
    limit: int = 10,
    order: str = "relevant"
) -> List[Dict]:
    """
    Search Freepik for stock resources (images, vectors, photos, icons)
    
    Based on: https://docs.freepik.com/api-reference/resources/get-all-resources-by-order
    
    Args:
        query: Search query
        resource_type: Type of resource (vector, photo, psd, icon)
        limit: Maximum number of results (default: 10, max: 80)
        order: Sort order (relevant, downloads, date)
        
    Returns:
        List of resource results with metadata
    """
    if not settings.FREEPIK_API_KEY:
        return []
    
    url = f"{FREEPIK_BASE_URL}/resources"
    
    params = {
        "query": query,
        "type": resource_type,
        "limit": min(limit, 80),  # API max is 80
        "order": order
    }
    
    headers = {
        "X-Freepik-API-Key": settings.FREEPIK_API_KEY
    }
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(url, params=params, headers=headers, timeout=10.0)
            response.raise_for_status()
            data = response.json()
            return data.get("data", {}).get("data", [])
        except Exception as e:
            print(f"Freepik API search error: {e}")
            return []


async def get_resource_detail(resource_id: str) -> Optional[Dict]:
    """
    Get detailed information about a specific resource
    
    Based on: https://docs.freepik.com/api-reference/resources/get-resource-detail-by-id
    
    Args:
        resource_id: The ID of the resource
        
    Returns:
        Resource details dictionary
    """
    if not settings.FREEPIK_API_KEY:
        return None
    
    url = f"{FREEPIK_BASE_URL}/resources/{resource_id}"
    
    headers = {
        "X-Freepik-API-Key": settings.FREEPIK_API_KEY
    }
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(url, headers=headers, timeout=10.0)
            response.raise_for_status()
            data = response.json()
            return data.get("data", {})
        except Exception as e:
            print(f"Freepik API get resource error: {e}")
            return None


async def download_resource(
    resource_id: str,
    format_type: str = "jpg"
) -> Optional[bytes]:
    """
    Download a resource by ID
    
    Based on: https://docs.freepik.com/api-reference/resources/download-resource-by-id
    
    Args:
        resource_id: The ID of the resource to download
        format_type: Download format (jpg, png, eps, svg, etc.)
        
    Returns:
        Image bytes or None if download fails
    """
    if not settings.FREEPIK_API_KEY:
        return None
    
    url = f"{FREEPIK_BASE_URL}/resources/{resource_id}/download"
    
    params = {
        "format": format_type
    }
    
    headers = {
        "X-Freepik-API-Key": settings.FREEPIK_API_KEY
    }
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(url, params=params, headers=headers, timeout=30.0)
            response.raise_for_status()
            
            # If response is JSON with download URL, fetch the actual image
            if response.headers.get("content-type", "").startswith("application/json"):
                data = response.json()
                download_url = data.get("data", {}).get("url")
                if download_url:
                    image_response = await client.get(download_url, timeout=30.0)
                    return image_response.content
            else:
                # Direct image response
                return response.content
        except Exception as e:
            print(f"Freepik API download error: {e}")
            return None


async def get_resource_download_formats(resource_id: str) -> List[str]:
    """
    Get available download formats for a resource
    
    Based on: https://docs.freepik.com/api-reference/resources/get-resource-download-formats
    
    Args:
        resource_id: The ID of the resource
        
    Returns:
        List of available format strings
    """
    if not settings.FREEPIK_API_KEY:
        return []
    
    url = f"{FREEPIK_BASE_URL}/resources/{resource_id}/download/formats"
    
    headers = {
        "X-Freepik-API-Key": settings.FREEPIK_API_KEY
    }
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(url, headers=headers, timeout=10.0)
            response.raise_for_status()
            data = response.json()
            return data.get("data", {}).get("formats", [])
        except Exception as e:
            print(f"Freepik API get formats error: {e}")
            return []


async def search_icons(
    query: str,
    limit: int = 10,
    order: str = "relevant"
) -> List[Dict]:
    """
    Search for icons
    
    Based on: https://docs.freepik.com/api-reference/icons/get-all-icons-by-order
    
    Args:
        query: Search query
        limit: Maximum number of results
        order: Sort order (relevant, downloads, date)
        
    Returns:
        List of icon results
    """
    if not settings.FREEPIK_API_KEY:
        return []
    
    url = f"{FREEPIK_BASE_URL}/icons"
    
    params = {
        "query": query,
        "limit": min(limit, 80),
        "order": order
    }
    
    headers = {
        "X-Freepik-API-Key": settings.FREEPIK_API_KEY
    }
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(url, params=params, headers=headers, timeout=10.0)
            response.raise_for_status()
            data = response.json()
            return data.get("data", {}).get("data", [])
        except Exception as e:
            print(f"Freepik API search icons error: {e}")
            return []


async def download_icon(icon_id: str) -> Optional[bytes]:
    """
    Download an icon by ID
    
    Based on: https://docs.freepik.com/api-reference/icons/download-icon-by-id
    
    Args:
        icon_id: The ID of the icon to download
        
    Returns:
        Icon bytes or None if download fails
    """
    if not settings.FREEPIK_API_KEY:
        return None
    
    url = f"{FREEPIK_BASE_URL}/icons/{icon_id}/download"
    
    headers = {
        "X-Freepik-API-Key": settings.FREEPIK_API_KEY
    }
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(url, headers=headers, timeout=30.0)
            response.raise_for_status()
            
            # If response is JSON with download URL, fetch the actual image
            if response.headers.get("content-type", "").startswith("application/json"):
                data = response.json()
                download_url = data.get("data", {}).get("url")
                if download_url:
                    image_response = await client.get(download_url, timeout=30.0)
                    return image_response.content
            else:
                # Direct image response
                return response.content
        except Exception as e:
            print(f"Freepik API download icon error: {e}")
            return None


async def get_image_with_fallback(
    content_text: str,
    persona_preferences: Optional[Dict] = None,
    use_generation: bool = True,
    resource_type: str = "vector",
    reference_images: List[bytes] = None  # Reference images for style transfer
) -> Tuple[Optional[bytes], str]:
    """
    Get visual content, using generation first, Freepik as fallback

    Based on Freepik API examples: https://github.com/freepik-company/ai-agents-hackathon

    Args:
        content_text: Content text to generate image for
        persona_preferences: Optional persona preferences
        use_generation: Whether to try generation first
        resource_type: Freepik resource type (vector, photo, icon)
        reference_images: List of image bytes for style transfer

    Returns:
        Tuple of (image_bytes, source) where source is "generated", "freepik", or "none"
    """
    from app.core.gemini_client import generate_image

    # Try generation first if enabled
    if use_generation:
        try:
            image = await generate_image(
                prompt=content_text,
                persona_preferences=persona_preferences,
                reference_images=reference_images
            )
            return image, "generated"
        except Exception as e:
            print(f"Image generation failed, trying Freepik: {e}")
    
    # Fallback to Freepik - search and download
    keywords = extract_keywords(content_text)
    search_query = " ".join(keywords)
    
    # Search for resources
    if resource_type == "icon":
        freepik_results = await search_icons(query=search_query, limit=5)
    else:
        freepik_results = await search_freepik_resources(
            query=search_query,
            resource_type=resource_type,
            limit=5
        )
    
    if freepik_results:
        # Select best match based on persona preferences
        best_match = select_best_match(freepik_results, persona_preferences)
        
        if best_match:
            resource_id = best_match.get("id") or best_match.get("_id")
            if resource_id:
                # Download the resource
                if resource_type == "icon":
                    image_bytes = await download_icon(resource_id)
                else:
                    # Try to get available formats
                    formats = await get_resource_download_formats(resource_id)
                    format_type = "jpg"  # default
                    if formats:
                        # Prefer jpg or png
                        format_type = "jpg" if "jpg" in formats else formats[0]
                    
                    image_bytes = await download_resource(resource_id, format_type)
                
                if image_bytes:
                    return image_bytes, "freepik"
    
    return None, "none"


def select_best_match(
    results: List[Dict],
    persona_preferences: Optional[Dict] = None
) -> Optional[Dict]:
    """
    Select the best matching resource based on persona preferences
    
    Args:
        results: List of search results from Freepik
        persona_preferences: Optional persona visual preferences
        
    Returns:
        Best matching resource or first result if no preferences
    """
    if not results:
        return None
    
    if not persona_preferences:
        return results[0]
    
    # Simple scoring based on preferences
    # In production, use more sophisticated matching
    best_score = 0
    best_match = results[0]
    
    for result in results:
        score = 0
        title = result.get("title", "").lower()
        description = result.get("description", "").lower()
        
        # Score based on keywords in persona preferences
        if persona_preferences.get("visual_style"):
            if persona_preferences["visual_style"].lower() in title or \
               persona_preferences["visual_style"].lower() in description:
                score += 2
        
        if persona_preferences.get("preferred_colors"):
            colors = persona_preferences["preferred_colors"]
            if isinstance(colors, list):
                for color in colors:
                    if color.lower() in title or color.lower() in description:
                        score += 1
        
        if score > best_score:
            best_score = score
            best_match = result
    
    return best_match


def extract_keywords(text: str) -> List[str]:
    """Extract keywords from text for image search"""
    # Truncate to first 500 chars to avoid overly long text
    text = text[:500] if len(text) > 500 else text

    # Simple keyword extraction
    words = text.lower().split()

    # Filter out common words
    stop_words = {
        "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
        "of", "with", "by", "is", "are", "was", "were", "be", "been", "being",
        "have", "has", "had", "do", "does", "did", "will", "would", "should",
        "could", "may", "might", "must", "can", "this", "that", "these", "those",
        "it", "its", "i", "you", "we", "they", "he", "she", "my", "your", "our",
        "their", "here", "there", "where", "when", "what", "how", "why", "which",
        "who", "whom", "as", "so", "if", "then", "than", "too", "very", "just",
        "also", "now", "new", "get", "got", "one", "two", "first", "all", "any",
        "some", "each", "every", "most", "other", "such", "only", "own", "same",
        "more", "many", "much", "about", "over", "into", "after", "before",
        "okay", "here's", "content", "option", "options", "post", "caption"
    }

    keywords = []
    for w in words:
        clean_word = w.strip(".,!?;:()[]{}\"'#@*-_")
        if clean_word and clean_word.lower() not in stop_words and len(clean_word) > 3:
            if clean_word.isalpha():
                keywords.append(clean_word)

    # Return unique keywords (max 4 for shorter search query)
    unique_keywords = list(dict.fromkeys(keywords))
    return unique_keywords[:4]

