"""
Content generation service with style memory
"""
from typing import Optional, List
from sqlalchemy.orm import Session
from app.models.content import GeneratedContent
from app.models.persona import Persona
from app.schemas.content import ContentGenerationRequest, GeneratedContentResponse
from app.services.persona_service import PersonaService
from app.core.gemini_client import (
    generate_text_content,
    generate_image,
    generate_embeddings,
    generate_image_embedding,
    describe_image_for_embedding
)
from app.core.freepik_client import get_image_with_fallback
from app.core.qdrant_client import get_qdrant_client, ensure_collection_exists
from qdrant_client.models import PointStruct
import base64
import uuid
from datetime import datetime
from PIL import Image
from io import BytesIO


class ContentService:
    """Service for generating personalized content"""
    
    @staticmethod
    async def generate_content(
        db: Session,
        request: ContentGenerationRequest,
        user_id: int
    ) -> GeneratedContent:
        """Generate personalized content for a persona"""
        # Get persona
        persona = await PersonaService.get_persona(db, request.persona_id)
        if not persona:
            raise ValueError(f"Persona {request.persona_id} not found")

        # Get persona insights
        insights = await PersonaService.get_persona_insights(db, request.persona_id)

        # Get demographic insights for regional optimization
        from app.services.persona_demographic_insights import PersonaDemographicInsights
        demographic_insights = await PersonaDemographicInsights.get_persona_regional_insights(request.persona_id)

        # Build persona context
        persona_context = {
            "likes": insights.likes,
            "dislikes": insights.dislikes,
            "tone": insights.preferred_tone,
            "format": insights.preferred_format,
            # Add demographic context
            "top_region": demographic_insights.get("top_region"),
            "top_age_group": demographic_insights.get("top_age_group"),
            "top_device": demographic_insights.get("top_device"),
            "top_time": demographic_insights.get("top_time")
        }

        # Get persona name/brand identity
        brand_name = persona.external_user_id
        topic = request.topic or 'latest products and offers'

        # Build regional optimization context
        regional_context = ""
        if demographic_insights.get("top_region") and demographic_insights.get("total_interactions", 0) > 5:
            region = demographic_insights["top_region"]
            age = demographic_insights.get("top_age_group", "general audience")
            device = demographic_insights.get("top_device", "all devices")

            regional_context = f"""
REGIONAL OPTIMIZATION:
This persona shows highest engagement in {region} region, primarily among {age} users viewing on {device} devices.
- Tailor language and references to resonate with {region} India audience
- Optimize content layout for {device.lower()} viewing
- Consider {region} cultural preferences and local trends
"""

        # Content type specific formatting instructions
        content_formats = {
            "social": f"""
Generate a SHORT, punchy social media post for {brand_name}.

FORMAT REQUIREMENTS:
- Maximum 2-3 sentences (Twitter/Instagram style)
- Include 2-3 relevant hashtags at the end
- Use emojis strategically (2-4 emojis)
- Create urgency or excitement
- Include a clear call-to-action (Shop now, Link in bio, etc.)

EXAMPLE STYLE:
"🔥 Summer Sale is HERE! Get up to 50% off on {brand_name}'s hottest collection. Don't miss out! 🛍️✨ #SummerSale #Fashion #ShopNow"

Topic: {topic}
Brand: {brand_name}
Tone: {insights.preferred_tone}
{regional_context}
Generate the social media post now:
""",
            "email": f"""
Generate a professional marketing EMAIL for {brand_name}.

FORMAT REQUIREMENTS:
- Subject line (compelling, under 50 characters)
- Greeting (Dear Valued Customer / Hi there)
- Opening hook paragraph
- 2-3 body paragraphs with key benefits/offers
- Clear call-to-action button text
- Professional sign-off with brand name

STRUCTURE:
**Subject:** [Subject line here]

**Email Body:**
[Greeting]

[Opening paragraph - hook the reader]

[Body content - details, benefits, offers]

[Call-to-action]

[Sign-off]
{brand_name} Team

Topic: {topic}
Brand: {brand_name}
Tone: {insights.preferred_tone}
{regional_context}
Generate the email now:
""",
            "blog": f"""
Generate a BLOG ARTICLE for {brand_name}.

FORMAT REQUIREMENTS:
- Engaging headline/title (H1)
- Introduction paragraph (hook readers)
- 2-3 main sections with subheadings (H2)
- Bullet points or numbered lists where appropriate
- Conclusion with call-to-action
- 300-500 words total

STRUCTURE:
# [Headline]

[Introduction paragraph]

## [Section 1 Title]
[Content]

## [Section 2 Title]
[Content]

## [Conclusion/CTA]
[Final thoughts and call-to-action]

Topic: {topic}
Brand: {brand_name}
Tone: {insights.preferred_tone}
{regional_context}
Generate the blog article now:
""",
            "ad": f"""
Generate an ADVERTISEMENT COPY for {brand_name}.

FORMAT REQUIREMENTS:
- Attention-grabbing headline (short, powerful)
- Subheadline (supporting message)
- 2-3 key benefit points (bullet format)
- Strong call-to-action
- Optional: Limited time offer or urgency element

STRUCTURE:
**HEADLINE:** [Bold, attention-grabbing - max 8 words]

**SUBHEADLINE:** [Supporting message - max 15 words]

**KEY BENEFITS:**
• [Benefit 1]
• [Benefit 2]
• [Benefit 3]

**CTA:** [Action text - Shop Now / Get Started / etc.]

**OFFER:** [Limited time offer if applicable]

Topic: {topic}
Brand: {brand_name}
Tone: {insights.preferred_tone}
{regional_context}
Generate the advertisement now:
"""
        }

        # Get the appropriate prompt for the content type
        content_type_prompt = content_formats.get(request.content_type, content_formats["social"])

        # Generate text content with brand-specific prompt
        prompt = f"""
You are a professional marketing copywriter for {brand_name}.

{content_type_prompt}

BRAND REQUIREMENTS:
- Write as if you ARE {brand_name}'s marketing team
- If {brand_name} is a known brand (Myntra, Nike, Zara, etc.), match their actual style
- Keep it authentic to {brand_name}'s brand identity
"""
        
        text_content = await generate_text_content(
            prompt=prompt,
            persona_context=persona_context
        )
        
        # Generate image if requested
        image_url = None
        image_source = None
        image_bytes_for_storage = None  # Keep raw bytes for style memory

        if request.include_image:
            try:
                # ============ STYLE MEMORY: Get previous images for reference ============
                reference_images = []
                collection_name = f"persona_{request.persona_id}_images"

                try:
                    qdrant_client = get_qdrant_client()
                    # Check if collection exists and get images
                    collections = qdrant_client.get_collections().collections
                    collection_exists = any(c.name == collection_name for c in collections)

                    if collection_exists:
                        results = qdrant_client.scroll(
                            collection_name=collection_name,
                            limit=3,
                            with_payload=True
                        )
                        if results[0]:
                            print(f"[STYLE MEMORY] Found {len(results[0])} previous images for persona {request.persona_id}")
                            for point in results[0]:
                                image_data = point.payload.get("image_data")
                                if image_data:
                                    try:
                                        ref_bytes = base64.b64decode(image_data)
                                        # Validate image
                                        test_img = Image.open(BytesIO(ref_bytes))
                                        test_img.verify()
                                        test_img = Image.open(BytesIO(ref_bytes))
                                        clean_buffer = BytesIO()
                                        test_img.save(clean_buffer, format="PNG")
                                        ref_bytes = clean_buffer.getvalue()
                                        reference_images.append(ref_bytes)
                                        print(f"[STYLE MEMORY] Loaded reference image ({len(ref_bytes)} bytes)")
                                    except Exception as e:
                                        print(f"[STYLE MEMORY] Skipping invalid image: {e}")
                        else:
                            print(f"[STYLE MEMORY] No previous images found for persona {request.persona_id}")
                    else:
                        print(f"[STYLE MEMORY] No image collection exists yet for persona {request.persona_id}")
                except Exception as e:
                    print(f"[STYLE MEMORY] Error retrieving previous images: {e}")

                if reference_images:
                    print(f"[STYLE MEMORY] Using {len(reference_images)} reference image(s) for style transfer")
                else:
                    print(f"[STYLE MEMORY] Generating fresh style (no previous images)")

                # ============ PRODUCT IMAGES: Add user-uploaded product images ============
                product_images_bytes = []
                if request.product_images:
                    print(f"[PRODUCT IMAGES] Processing {len(request.product_images)} uploaded product image(s)")
                    for idx, product_b64 in enumerate(request.product_images[:3]):  # Limit to 3 product images
                        try:
                            product_bytes = base64.b64decode(product_b64)
                            # Validate image
                            test_img = Image.open(BytesIO(product_bytes))
                            test_img.verify()
                            test_img = Image.open(BytesIO(product_bytes))
                            clean_buffer = BytesIO()
                            test_img.save(clean_buffer, format="PNG")
                            product_bytes = clean_buffer.getvalue()
                            product_images_bytes.append(product_bytes)
                            print(f"[PRODUCT IMAGES] Loaded product image {idx + 1} ({len(product_bytes)} bytes)")
                        except Exception as e:
                            print(f"[PRODUCT IMAGES] Skipping invalid product image {idx + 1}: {e}")

                # Combine product images with style memory images (product images take priority)
                all_reference_images = product_images_bytes + reference_images
                if all_reference_images:
                    print(f"[IMAGE GENERATION] Using {len(all_reference_images)} total reference image(s) ({len(product_images_bytes)} product, {len(reference_images)} style memory)")

                # Get visual style from persona preferences
                prefs = persona.preferences or {}
                visual_style = prefs.get("visual_style", "modern")
                color_palette = prefs.get("color_palette", [])

                # Build content text with product context
                content_for_image = f"Marketing visual for {brand_name}: {text_content[:200]}"
                if product_images_bytes:
                    content_for_image = f"Marketing visual featuring the uploaded product(s) for {brand_name}: {text_content[:200]}"

                # Determine if we should use AI generation or Freepik
                use_ai_generation = request.image_source != "freepik"
                print(f"[IMAGE SOURCE] Using {'AI generation' if use_ai_generation else 'Freepik stock images'}")

                image_bytes, source = await get_image_with_fallback(
                    content_text=content_for_image,
                    persona_preferences={
                        "visual_style": visual_style,
                        "preferred_colors": ", ".join(color_palette) if color_palette else "vibrant",
                        "mood": persona_context.get("tone", "professional"),
                        "brand_name": brand_name,
                        "has_product_images": len(product_images_bytes) > 0
                    },
                    use_generation=use_ai_generation,
                    reference_images=all_reference_images if all_reference_images else None
                )
                
                if image_bytes:
                    # Check if data is already base64-encoded (starts with base64 chars)
                    # Base64 PNG starts with "iVBORw0K", JPEG with "/9j/"
                    if isinstance(image_bytes, bytes):
                        first_chars = image_bytes[:10].decode('utf-8', errors='ignore')
                    else:
                        first_chars = str(image_bytes)[:10]

                    if first_chars.startswith('iVBORw'):
                        # Already base64-encoded PNG
                        mime_type = "image/png"
                        if isinstance(image_bytes, bytes):
                            b64_data = image_bytes.decode('utf-8')
                        else:
                            b64_data = str(image_bytes)
                        image_url = f"data:{mime_type};base64,{b64_data}"
                    elif first_chars.startswith('/9j/'):
                        # Already base64-encoded JPEG
                        mime_type = "image/jpeg"
                        if isinstance(image_bytes, bytes):
                            b64_data = image_bytes.decode('utf-8')
                        else:
                            b64_data = str(image_bytes)
                        image_url = f"data:{mime_type};base64,{b64_data}"
                    else:
                        # Raw bytes - need to encode
                        mime_type = "image/png"  # default
                        if image_bytes[:3] == b'\xff\xd8\xff':
                            mime_type = "image/jpeg"
                        elif image_bytes[:8] == b'\x89PNG\r\n\x1a\n':
                            mime_type = "image/png"
                        image_url = f"data:{mime_type};base64,{base64.b64encode(image_bytes).decode()}"

                    image_source = source

                    # ============ STYLE MEMORY: Store image for future reference ============
                    try:
                        # Get the base64 data for storage
                        if first_chars.startswith('iVBORw') or first_chars.startswith('/9j/'):
                            image_b64_for_storage = b64_data
                        else:
                            image_b64_for_storage = base64.b64encode(image_bytes).decode()

                        # Ensure collection exists
                        await ensure_collection_exists(collection_name, vector_size=768)

                        # Generate embedding for the image
                        raw_bytes = base64.b64decode(image_b64_for_storage)
                        image_embedding = await generate_image_embedding(raw_bytes)

                        # Store in Qdrant
                        point_id = str(uuid.uuid4())
                        qdrant_client = get_qdrant_client()
                        qdrant_client.upsert(
                            collection_name=collection_name,
                            points=[PointStruct(
                                id=point_id,
                                vector=image_embedding,
                                payload={
                                    "persona_id": request.persona_id,
                                    "content_type": request.content_type,
                                    "topic": request.topic,
                                    "image_data": image_b64_for_storage,
                                    "timestamp": datetime.now().isoformat()
                                }
                            )]
                        )
                        print(f"[STYLE MEMORY] Stored new image for persona {request.persona_id} (ID: {point_id})")
                    except Exception as store_err:
                        print(f"[STYLE MEMORY] Failed to store image: {store_err}")

            except Exception as e:
                print(f"Image generation error: {e}")
                image_source = "none"

        # Save generated content
        generated_content = GeneratedContent(
            user_id=user_id,
            persona_id=request.persona_id,
            content_type=request.content_type,
            text_content=text_content,
            image_url=image_url,
            image_source=image_source,
            channel=request.channel,
            content_metadata={
                "topic": request.topic,
                "brand_guidelines": request.brand_guidelines,
                "persona_context": persona_context
            }
        )
        
        db.add(generated_content)
        db.commit()
        db.refresh(generated_content)
        
        return generated_content
    
    @staticmethod
    async def get_content_history(
        db: Session,
        user_id: int,
        persona_id: Optional[int] = None,
        limit: int = 50
    ) -> list[GeneratedContent]:
        """Get content generation history"""
        query = db.query(GeneratedContent).filter(GeneratedContent.user_id == user_id)
        
        if persona_id:
            query = query.filter(GeneratedContent.persona_id == persona_id)
        
        return query.order_by(GeneratedContent.created_at.desc()).limit(limit).all()

