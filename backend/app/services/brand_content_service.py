"""
Brand content generation service with style memory (text + image)
"""
from typing import List, Dict, Any, Optional
from app.core.gemini_client import (
    generate_embeddings,
    generate_text_content,
    generate_image,
    generate_image_embedding,
    describe_image_for_embedding
)
from app.core.qdrant_client import (
    create_brand_persona,
    get_brand_persona,
    get_all_brand_personas,
    store_persona_content,
    get_persona_content,
    search_similar_content_for_persona,
    store_persona_image,
    get_persona_images,
    search_similar_images_for_persona
)
from app.core.freepik_client import get_image_with_fallback
from app.schemas.content import (
    CreateBrandPersonaRequest,
    BrandPersonaResponse,
    BrandContentRequest,
    BrandContentResponse,
    FinalizeContentRequest,
    FinalizeContentResponse
)
import base64


class BrandContentService:
    """Service for brand persona management and content generation with style memory"""

    # ============ Persona Management ============

    @staticmethod
    async def create_persona(request: CreateBrandPersonaRequest) -> BrandPersonaResponse:
        """Create a new brand persona"""

        # Create embedding from brand description
        embed_text = f"""
        Brand: {request.name}
        Description: {request.description}
        Voice: {request.brand_voice}
        Target Audience: {request.target_audience}
        Visual Style: {request.visual_style}
        Keywords: {', '.join(request.keywords or [])}
        """

        embeddings = await generate_embeddings([embed_text])

        metadata = {
            "description": request.description,
            "brand_voice": request.brand_voice,
            "target_audience": request.target_audience,
            "visual_style": request.visual_style,
            "color_palette": request.color_palette or [],
            "keywords": request.keywords or [],
            "example_content": request.example_content,
            # Branding assets
            "logo_base64": request.logo_base64,
            "banner_base64": request.banner_base64,
            "taglines": request.taglines or []
        }

        persona_id = await create_brand_persona(
            persona_name=request.name,
            embedding=embeddings[0],
            metadata=metadata
        )

        # If example content provided, store it as first content
        if request.example_content:
            content_embedding = await generate_embeddings([request.example_content])
            await store_persona_content(
                persona_id=persona_id,
                content_text=request.example_content,
                embedding=content_embedding[0],
                metadata={
                    "content_type": "example",
                    "topic": "initial_example",
                    "is_example": True
                }
            )

        # Convert base64 to data URLs for logo/banner
        logo_url = None
        banner_url = None
        if request.logo_base64:
            logo_url = f"data:image/png;base64,{request.logo_base64}"
        if request.banner_base64:
            banner_url = f"data:image/png;base64,{request.banner_base64}"

        return BrandPersonaResponse(
            persona_id=persona_id,
            persona_name=request.name,
            description=request.description,
            brand_voice=request.brand_voice,
            target_audience=request.target_audience,
            visual_style=request.visual_style,
            color_palette=request.color_palette or [],
            keywords=request.keywords or [],
            content_count=1 if request.example_content else 0,
            logo_url=logo_url,
            banner_url=banner_url,
            taglines=request.taglines or []
        )

    @staticmethod
    async def get_all_personas() -> List[BrandPersonaResponse]:
        """Get all brand personas"""
        personas = await get_all_brand_personas()

        result = []
        for p in personas:
            logo_url = None
            banner_url = None
            if p.get("logo_base64"):
                logo_url = f"data:image/png;base64,{p.get('logo_base64')}"
            if p.get("banner_base64"):
                banner_url = f"data:image/png;base64,{p.get('banner_base64')}"

            result.append(BrandPersonaResponse(
                persona_id=p.get("persona_id", ""),
                persona_name=p.get("persona_name", ""),
                description=p.get("description", ""),
                brand_voice=p.get("brand_voice", ""),
                target_audience=p.get("target_audience", ""),
                visual_style=p.get("visual_style", "modern"),
                color_palette=p.get("color_palette", []),
                keywords=p.get("keywords", []),
                content_count=p.get("content_count", 0),
                logo_url=logo_url,
                banner_url=banner_url,
                taglines=p.get("taglines", [])
            ))
        return result

    @staticmethod
    async def get_persona(persona_id: str) -> Optional[BrandPersonaResponse]:
        """Get a specific brand persona"""
        persona = await get_brand_persona(persona_id)

        if not persona:
            return None

        logo_url = None
        banner_url = None
        if persona.get("logo_base64"):
            logo_url = f"data:image/png;base64,{persona.get('logo_base64')}"
        if persona.get("banner_base64"):
            banner_url = f"data:image/png;base64,{persona.get('banner_base64')}"

        return BrandPersonaResponse(
            persona_id=persona.get("persona_id", ""),
            persona_name=persona.get("persona_name", ""),
            description=persona.get("description", ""),
            brand_voice=persona.get("brand_voice", ""),
            target_audience=persona.get("target_audience", ""),
            visual_style=persona.get("visual_style", "modern"),
            color_palette=persona.get("color_palette", []),
            keywords=persona.get("keywords", []),
            content_count=persona.get("content_count", 0),
            logo_url=logo_url,
            banner_url=banner_url,
            taglines=persona.get("taglines", [])
        )

    # ============ Content Generation with Style Memory ============

    @staticmethod
    async def generate_content(request: BrandContentRequest) -> BrandContentResponse:
        """
        Generate content for a brand persona with style consistency.

        Flow:
        1. Get persona details
        2. Retrieve previous content examples for style reference
        3. Generate content using Gemini with style examples
        4. Generate image with Nano Banana matching brand visual style
        5. Store generated content for future style learning
        """

        # Step 1: Get persona details
        persona = await get_brand_persona(request.persona_id)
        if not persona:
            raise ValueError(f"Persona {request.persona_id} not found")

        # Step 2: Get previous content for style learning
        previous_content = await get_persona_content(request.persona_id, limit=5)
        is_first_content = len(previous_content) == 0

        # Step 3: Build prompt with style examples
        prompt = BrandContentService._build_generation_prompt(
            persona=persona,
            previous_content=previous_content,
            content_type=request.content_type,
            topic=request.topic,
            additional_context=request.additional_context
        )

        # Generate text content
        text_content = await generate_text_content(
            prompt=prompt,
            persona_context={
                "likes": persona.get("keywords", []),
                "dislikes": [],
                "tone": persona.get("brand_voice", "professional"),
                "format": request.content_type
            },
            temperature=0.7,
            max_tokens=800
        )

        # Step 4: Generate image if requested (with style memory via image-to-image)
        image_url = None
        image_source = None

        if request.include_image:
            try:
                # Get previous images for style reference (image-to-image transfer)
                previous_images = await get_persona_images(request.persona_id, limit=3)

                # Extract actual image bytes from previous images for style transfer
                reference_images = []
                if previous_images:
                    print(f"[STYLE MEMORY] Found {len(previous_images)} previous images for style reference")
                    for img in previous_images[:2]:  # Use up to 2 reference images
                        image_data = img.get("image_data")
                        if image_data:
                            try:
                                # Decode base64 image data
                                ref_bytes = base64.b64decode(image_data)

                                # Validate the image is actually valid by trying to open with PIL
                                from PIL import Image
                                from io import BytesIO
                                try:
                                    test_img = Image.open(BytesIO(ref_bytes))
                                    test_img.verify()  # Verify it's a valid image
                                    # Re-open after verify (verify() makes the image unusable)
                                    test_img = Image.open(BytesIO(ref_bytes))
                                    # Re-encode to ensure clean PNG format
                                    clean_buffer = BytesIO()
                                    test_img.save(clean_buffer, format="PNG")
                                    ref_bytes = clean_buffer.getvalue()
                                    reference_images.append(ref_bytes)
                                    print(f"[STYLE MEMORY] Validated and loaded reference image ({len(ref_bytes)} bytes)")
                                except Exception as validate_err:
                                    print(f"[STYLE MEMORY] Skipping invalid image: {validate_err}")
                                    continue
                            except Exception as decode_err:
                                print(f"[STYLE MEMORY] Failed to decode reference image: {decode_err}")

                if reference_images:
                    print(f"[STYLE MEMORY] Using {len(reference_images)} reference image(s) for style transfer")
                else:
                    print(f"[STYLE MEMORY] No reference images available, generating fresh style")

                image_bytes, source = await get_image_with_fallback(
                    content_text=text_content,
                    persona_preferences={
                        "visual_style": persona.get("visual_style", "modern"),
                        "preferred_colors": ", ".join(persona.get("color_palette", ["vibrant"])),
                        "mood": persona.get("brand_voice", "professional")
                    },
                    use_generation=True,
                    reference_images=reference_images if reference_images else None
                )

                if image_bytes:
                    image_url = BrandContentService._process_image_data(image_bytes)
                    image_source = source
                    # NOTE: Image is NOT stored here - will be stored on finalize

            except Exception as e:
                print(f"Image generation error: {e}")
                image_source = "none"

        # NOTE: Content is NOT auto-saved anymore
        # User must call finalize_content to save to style memory

        # Count image style examples used (previous_images is set in the include_image block)
        image_styles_used = 0
        if request.include_image:
            try:
                image_styles_used = len(previous_images)
            except NameError:
                image_styles_used = 0

        return BrandContentResponse(
            content_id="pending",  # Not saved yet
            persona_id=request.persona_id,
            persona_name=persona.get("persona_name", ""),
            text_content=text_content,
            image_url=image_url,
            image_source=image_source,
            content_type=request.content_type,
            topic=request.topic,
            style_examples_used=len(previous_content),
            is_first_content=is_first_content,
            image_styles_used=image_styles_used,
            is_saved=False  # Not saved to style memory yet
        )

    @staticmethod
    def _build_generation_prompt(
        persona: Dict[str, Any],
        previous_content: List[Dict[str, Any]],
        content_type: str,
        topic: Optional[str],
        additional_context: Optional[str]
    ) -> str:
        """Build the prompt with style examples for consistent content generation"""

        # Brand context
        brand_context = f"""
BRAND PROFILE:
- Brand Name: {persona.get('persona_name', 'Unknown')}
- Description: {persona.get('description', '')}
- Brand Voice: {persona.get('brand_voice', 'professional')}
- Target Audience: {persona.get('target_audience', 'general audience')}
- Visual Style: {persona.get('visual_style', 'modern')}
- Keywords: {', '.join(persona.get('keywords', []))}
"""

        # Style examples from previous content
        style_examples = ""
        if previous_content:
            style_examples = "\nPREVIOUS CONTENT EXAMPLES (match this style):\n"
            for i, content in enumerate(previous_content[:3], 1):
                content_text = content.get("content_text", "")
                # Truncate if too long
                if len(content_text) > 300:
                    content_text = content_text[:300] + "..."
                style_examples += f"\nExample {i} ({content.get('content_type', 'unknown')}):\n{content_text}\n"

        # Instructions
        instructions = f"""
TASK: Generate {content_type} content for this brand.
{"Topic: " + topic if topic else ""}
{"Additional Requirements: " + additional_context if additional_context else ""}

IMPORTANT INSTRUCTIONS:
1. Match the brand's voice and tone exactly
2. {"Use the style and format from the previous examples above" if previous_content else "Establish a consistent brand style"}
3. Target the specified audience
4. Include relevant keywords naturally
5. Keep content engaging and on-brand
6. Be concise but impactful

Generate the {content_type} content now:
"""

        return brand_context + style_examples + instructions

    @staticmethod
    def _process_image_data(image_bytes: bytes) -> str:
        """Process image bytes and return data URL"""

        if isinstance(image_bytes, bytes):
            first_chars = image_bytes[:10].decode('utf-8', errors='ignore')
        else:
            first_chars = str(image_bytes)[:10]

        # Check if already base64-encoded
        if first_chars.startswith('iVBORw'):
            mime_type = "image/png"
            if isinstance(image_bytes, bytes):
                b64_data = image_bytes.decode('utf-8')
            else:
                b64_data = str(image_bytes)
            return f"data:{mime_type};base64,{b64_data}"

        elif first_chars.startswith('/9j/'):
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

    @staticmethod
    async def get_persona_history(persona_id: str) -> Dict[str, Any]:
        """Get content history for a persona"""
        persona = await get_brand_persona(persona_id)
        if not persona:
            raise ValueError(f"Persona {persona_id} not found")

        content_history = await get_persona_content(persona_id, limit=50)

        return {
            "persona_id": persona_id,
            "persona_name": persona.get("persona_name", ""),
            "content_history": content_history,
            "total_content": len(content_history)
        }

    # ============ Finalize Content (Save to Style Memory) ============

    @staticmethod
    async def finalize_content(request: FinalizeContentRequest) -> FinalizeContentResponse:
        """
        Finalize content and save to style memory.
        This should be called when user approves the content.

        Flow:
        1. Validate persona exists
        2. Generate embeddings for text content
        3. Store text content in Qdrant
        4. If image provided, store image in Qdrant for style transfer
        """

        # Step 1: Validate persona
        persona = await get_brand_persona(request.persona_id)
        if not persona:
            raise ValueError(f"Persona {request.persona_id} not found")

        print(f"[FINALIZE] Saving content to style memory for persona {request.persona_id}")

        # Step 2: Generate embeddings for text content
        content_embedding = await generate_embeddings([request.text_content])

        # Step 3: Store text content
        content_id = await store_persona_content(
            persona_id=request.persona_id,
            content_text=request.text_content,
            embedding=content_embedding[0],
            metadata={
                "content_type": request.content_type,
                "topic": request.topic,
                "has_image": request.image_base64 is not None,
                "finalized": True
            }
        )
        print(f"[FINALIZE] Stored text content with ID: {content_id}")

        # Step 4: Store image if provided
        if request.image_base64:
            try:
                # Decode base64 to bytes
                image_bytes = base64.b64decode(request.image_base64)

                # Get image description for embedding
                image_description = await describe_image_for_embedding(image_bytes)

                # Generate image embedding from description
                image_embedding = await generate_image_embedding(image_bytes)

                # Store in Qdrant for future style reference
                await store_persona_image(
                    persona_id=request.persona_id,
                    image_embedding=image_embedding,
                    image_description=image_description,
                    metadata={
                        "content_type": request.content_type,
                        "topic": request.topic,
                        "visual_style": persona.get("visual_style", "modern"),
                        "finalized": True
                    },
                    image_bytes_b64=request.image_base64
                )
                print(f"[FINALIZE] Stored image for persona {request.persona_id}")
            except Exception as img_error:
                print(f"[FINALIZE] Failed to store image: {img_error}")

        return FinalizeContentResponse(
            success=True,
            content_id=content_id,
            message="Content saved to style memory. Future content will match this style."
        )
