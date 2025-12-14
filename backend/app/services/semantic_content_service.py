"""
Semantic search-based content generation service
"""
from typing import List, Dict, Any
from app.core.gemini_client import generate_embeddings, generate_text_content, generate_image
from app.core.qdrant_client import search_similar_personas, search_similar_content
from app.core.freepik_client import get_image_with_fallback
from app.schemas.content import (
    SemanticContentRequest,
    SemanticContentResponse,
    MatchedPersona,
    MatchedContent
)
import base64


class SemanticContentService:
    """Service for semantic search-based content generation"""

    @staticmethod
    async def generate_content(request: SemanticContentRequest) -> SemanticContentResponse:
        """
        Generate personalized content using semantic search flow:
        1. Generate embedding from audience description
        2. Search Qdrant for matching personas and content
        3. Generate text content using Gemini with matched context
        4. Generate image using Nano Banana
        5. Return complete response
        """

        # Step 1: Generate embedding from audience description
        print(f"Generating embedding for: {request.audience_description[:100]}...")
        embeddings = await generate_embeddings([request.audience_description])
        query_embedding = embeddings[0]

        # Step 2: Search for matching personas and content in Qdrant
        print("Searching for matching personas...")
        matched_personas_raw = await search_similar_personas(
            query_embedding=query_embedding,
            limit=3,
            score_threshold=0.3
        )

        print("Searching for matching content templates...")
        matched_content_raw = await search_similar_content(
            query_embedding=query_embedding,
            limit=3,
            score_threshold=0.3
        )

        # Transform matched data
        matched_personas = [
            MatchedPersona(
                persona_id=p.get("persona_id", "unknown"),
                name=p.get("name", "Unknown Persona"),
                description=p.get("description", ""),
                score=p.get("score", 0),
                interests=p.get("interests", []),
                preferred_tone=p.get("preferred_tone", "professional")
            )
            for p in matched_personas_raw
        ]

        matched_content = [
            MatchedContent(
                content_id=c.get("content_id", "unknown"),
                title=c.get("title", "Unknown Content"),
                score=c.get("score", 0),
                tone=c.get("tone", "professional"),
                keywords=c.get("keywords", [])
            )
            for c in matched_content_raw
        ]

        # Step 3: Build context and generate text content
        persona_context = SemanticContentService._build_persona_context(
            matched_personas_raw,
            matched_content_raw
        )

        prompt = SemanticContentService._build_generation_prompt(
            request=request,
            matched_personas=matched_personas_raw,
            matched_content=matched_content_raw
        )

        print("Generating text content with Gemini...")
        text_content = await generate_text_content(
            prompt=prompt,
            persona_context=persona_context,
            temperature=0.7,
            max_tokens=800
        )

        # Step 4: Generate image if requested
        image_url = None
        image_source = None

        if request.include_image:
            print("Generating image with Nano Banana...")
            try:
                image_bytes, source = await get_image_with_fallback(
                    content_text=text_content,
                    persona_preferences={
                        "visual_style": "modern",
                        "preferred_colors": "vibrant",
                        "mood": persona_context.get("tone", "professional")
                    },
                    use_generation=True
                )

                if image_bytes:
                    image_url = SemanticContentService._process_image_data(image_bytes)
                    image_source = source

            except Exception as e:
                print(f"Image generation error: {e}")
                image_source = "none"

        # Step 5: Return response
        return SemanticContentResponse(
            text_content=text_content,
            image_url=image_url,
            image_source=image_source,
            matched_personas=matched_personas,
            matched_content=matched_content,
            content_type=request.content_type,
            channel=request.channel
        )

    @staticmethod
    def _build_persona_context(
        matched_personas: List[Dict[str, Any]],
        matched_content: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Build persona context from matched results"""

        if not matched_personas:
            return {
                "likes": [],
                "dislikes": [],
                "tone": "professional",
                "format": "standard"
            }

        # Aggregate interests and preferences from matched personas
        all_interests = []
        all_pain_points = []
        tones = []
        channels = []

        for persona in matched_personas:
            all_interests.extend(persona.get("interests", []))
            all_pain_points.extend(persona.get("pain_points", []))
            if persona.get("preferred_tone"):
                tones.append(persona["preferred_tone"])
            channels.extend(persona.get("preferred_channels", []))

        # Get keywords from matched content
        all_keywords = []
        for content in matched_content:
            all_keywords.extend(content.get("keywords", []))

        return {
            "likes": list(set(all_interests))[:10],
            "dislikes": list(set(all_pain_points))[:5],
            "tone": tones[0] if tones else "professional",
            "format": "standard",
            "keywords": list(set(all_keywords))[:10],
            "channels": list(set(channels))[:5]
        }

    @staticmethod
    def _build_generation_prompt(
        request: SemanticContentRequest,
        matched_personas: List[Dict[str, Any]],
        matched_content: List[Dict[str, Any]]
    ) -> str:
        """Build the prompt for content generation"""

        # Build persona descriptions
        persona_info = ""
        if matched_personas:
            persona_info = "\n".join([
                f"- {p.get('name', 'Unknown')}: {p.get('description', '')[:200]}"
                for p in matched_personas[:3]
            ])

        # Build content template info
        content_info = ""
        if matched_content:
            content_info = "\n".join([
                f"- {c.get('title', 'Unknown')}: Tone: {c.get('tone', 'professional')}, Keywords: {', '.join(c.get('keywords', [])[:5])}"
                for c in matched_content[:3]
            ])

        prompt = f"""
Generate personalized {request.content_type} marketing content.

TARGET AUDIENCE:
{request.audience_description}

MATCHED PERSONAS (from our database):
{persona_info if persona_info else "No specific persona matches found"}

RELEVANT CONTENT TEMPLATES:
{content_info if content_info else "No specific templates found"}

REQUIREMENTS:
- Content type: {request.content_type}
- Channel: {request.channel or 'general'}
- Topic: {request.topic or 'general marketing'}
- Make it engaging and personalized for the target audience
- Use appropriate tone based on the matched personas
- Include a clear call-to-action
- Keep it concise but impactful

Generate the marketing content now:
"""
        return prompt

    @staticmethod
    def _process_image_data(image_bytes: bytes) -> str:
        """Process image bytes and return data URL"""

        if isinstance(image_bytes, bytes):
            first_chars = image_bytes[:10].decode('utf-8', errors='ignore')
        else:
            first_chars = str(image_bytes)[:10]

        # Check if already base64-encoded
        if first_chars.startswith('iVBORw'):
            # Already base64-encoded PNG
            mime_type = "image/png"
            if isinstance(image_bytes, bytes):
                b64_data = image_bytes.decode('utf-8')
            else:
                b64_data = str(image_bytes)
            return f"data:{mime_type};base64,{b64_data}"

        elif first_chars.startswith('/9j/'):
            # Already base64-encoded JPEG
            mime_type = "image/jpeg"
            if isinstance(image_bytes, bytes):
                b64_data = image_bytes.decode('utf-8')
            else:
                b64_data = str(image_bytes)
            return f"data:{mime_type};base64,{b64_data}"

        else:
            # Raw bytes - need to encode
            mime_type = "image/png"
            if image_bytes[:3] == b'\xff\xd8\xff':
                mime_type = "image/jpeg"
            elif image_bytes[:8] == b'\x89PNG\r\n\x1a\n':
                mime_type = "image/png"
            return f"data:{mime_type};base64,{base64.b64encode(image_bytes).decode()}"
