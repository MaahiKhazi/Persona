"""
Gemini API client for text generation and embeddings
"""
import google.generativeai as genai
from app.config import settings

# Configure Gemini
genai.configure(api_key=settings.GEMINI_API_KEY)


def get_text_generation_model():
    """Get Gemini text generation model"""
    # Use gemini-2.0-flash for faster responses
    return genai.GenerativeModel("gemini-2.0-flash")


async def generate_embeddings(texts: list[str]) -> list[list[float]]:
    """
    Generate embeddings using Gemini

    Args:
        texts: List of text strings to embed

    Returns:
        List of embedding vectors
    """
    embeddings = []

    for text in texts:
        result = genai.embed_content(
            model=settings.EMBEDDING_MODEL,
            content=text
        )
        embeddings.append(result['embedding'])

    return embeddings


async def generate_image_embedding(image_bytes: bytes) -> list[float]:
    """
    Generate embedding for an image by describing it and embedding the description.

    Since Gemini's embedding API only supports text, we:
    1. Generate a detailed description of the image
    2. Embed that description

    This captures the visual style characteristics for similarity search.

    Args:
        image_bytes: Image data as bytes

    Returns:
        Embedding vector for the image (via description)
    """
    print(f"[IMAGE EMBED] Generating embedding for image ({len(image_bytes)} bytes)...")

    try:
        # Step 1: Get detailed description of the image
        description = await describe_image_for_embedding(image_bytes)

        if description == "Marketing image with professional styling":
            print(f"[IMAGE EMBED] WARNING - Using generic description, embedding may not be accurate")

        # Step 2: Embed the description using text embedding
        print(f"[IMAGE EMBED] Embedding description: {description[:80]}...")

        result = genai.embed_content(
            model=settings.EMBEDDING_MODEL,
            content=description
        )

        embedding = result['embedding']
        print(f"[IMAGE EMBED] SUCCESS - Generated {len(embedding)}-dim embedding from description")
        return embedding

    except Exception as e:
        print(f"[IMAGE EMBED] ERROR: {type(e).__name__}: {e}")
        # Last resort: embed a generic description
        try:
            result = genai.embed_content(
                model=settings.EMBEDDING_MODEL,
                content="Professional marketing image with modern design elements"
            )
            print(f"[IMAGE EMBED] SUCCESS - Generated embedding from generic description (fallback)")
            return result['embedding']
        except Exception as e2:
            print(f"[IMAGE EMBED] FALLBACK ERROR: {e2}")
            raise Exception(f"Image embedding failed: {str(e)}")


async def describe_image_for_embedding(image_bytes: bytes) -> str:
    """
    Generate a detailed description of an image for embedding purposes

    Args:
        image_bytes: Image data as bytes

    Returns:
        Text description of the image
    """
    import base64
    from io import BytesIO

    print(f"[IMAGE DESC] Generating description for image ({len(image_bytes)} bytes)...")

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=settings.GEMINI_API_KEY)

        # Ensure we have valid PNG bytes by re-encoding with PIL
        try:
            from PIL import Image
            img = Image.open(BytesIO(image_bytes))
            buffer = BytesIO()
            img.save(buffer, format="PNG")
            image_bytes = buffer.getvalue()
            print(f"[IMAGE DESC] Re-encoded image to PNG ({len(image_bytes)} bytes)")
        except Exception as pil_err:
            print(f"[IMAGE DESC] PIL re-encode skipped: {pil_err}")

        # Detect image type
        mime_type = "image/png"
        if len(image_bytes) > 3 and image_bytes[:3] == b'\xff\xd8\xff':
            mime_type = "image/jpeg"
        elif len(image_bytes) > 8 and image_bytes[:8] == b'\x89PNG\r\n\x1a\n':
            mime_type = "image/png"

        print(f"[IMAGE DESC] Using mime_type: {mime_type}")

        # Create image part
        image_part = types.Part.from_bytes(
            data=image_bytes,
            mime_type=mime_type
        )

        # Use Gemini to describe the image in detail for style matching
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=[
                "Describe this image in detail for style matching purposes. Include: "
                "1. Color palette and dominant colors "
                "2. Visual style (modern, vintage, minimalist, etc.) "
                "3. Composition and layout "
                "4. Mood and atmosphere "
                "5. Key visual elements "
                "6. Typography style if present "
                "Be specific and detailed for future style replication.",
                image_part
            ]
        )

        description = response.text if hasattr(response, 'text') else str(response)
        print(f"[IMAGE DESC] SUCCESS - Generated description: {description[:100]}...")
        return description

    except Exception as e:
        print(f"[IMAGE DESC] ERROR: {type(e).__name__}: {e}")
        return "Marketing image with professional styling"


async def generate_text_content(
    prompt: str,
    persona_context: dict = None,
    temperature: float = 0.7,
    max_tokens: int = 500
) -> str:
    """
    Generate text content using Gemini

    Args:
        prompt: The prompt for content generation
        persona_context: Optional persona context dictionary
        temperature: Generation temperature
        max_tokens: Maximum tokens to generate

    Returns:
        Generated text content
    """
    if not settings.GEMINI_API_KEY:
        raise Exception("GEMINI_API_KEY not configured")

    try:
        model = get_text_generation_model()

        # Build full prompt with persona context
        full_prompt = prompt
        if persona_context:
            context_str = f"""
Persona Context:
- Likes: {persona_context.get('likes', [])}
- Dislikes: {persona_context.get('dislikes', [])}
- Preferred tone: {persona_context.get('tone', 'professional')}
- Preferred format: {persona_context.get('format', 'standard')}
"""
            full_prompt = f"{context_str}\n\nTask:\n{prompt}"

        generation_config = {
            "temperature": temperature,
            "top_p": 0.95,
            "top_k": 40,
            "max_output_tokens": max_tokens,
        }

        response = model.generate_content(
            full_prompt,
            generation_config=generation_config
        )

        return response.text
    except Exception as e:
        print(f"Gemini text generation error: {e}")
        raise Exception(f"Text generation failed: {str(e)}")


async def generate_image(
    prompt: str,
    persona_preferences: dict = None,
    brand_guidelines: dict = None,
    aspect_ratio: str = "1:1",
    number_of_images: int = 1,
    reference_images: list = None  # List of image bytes for style transfer
) -> bytes:
    """
    Generate image using Nano Banana (Gemini 2.5 Flash Image)

    Args:
        prompt: Image generation prompt
        persona_preferences: Optional persona visual preferences
        brand_guidelines: Optional brand guidelines
        aspect_ratio: Image aspect ratio
        number_of_images: Number of images to generate
        reference_images: List of image bytes to use as style references

    Returns:
        Generated image bytes
    """
    if not settings.GEMINI_API_KEY:
        raise Exception("GEMINI_API_KEY not configured")

    # Build concise image prompt
    style_desc = ""
    if persona_preferences:
        style_desc = f", {persona_preferences.get('visual_style', 'modern')} style, {persona_preferences.get('mood', 'professional')} mood"

    # Keep prompt concise for better image generation
    short_prompt = prompt[:150] if len(prompt) > 150 else prompt

    # If we have reference images, use style transfer prompt
    if reference_images:
        enhanced_prompt = f"Create a new marketing image in the exact same visual style as the reference image(s). Content: {short_prompt}{style_desc}. Match the color palette, composition style, and visual aesthetics of the reference."
    else:
        enhanced_prompt = f"Create a professional marketing image: {short_prompt}{style_desc}. High quality, vibrant colors."

    print(f"[NANO BANANA] Starting image generation...")
    print(f"[NANO BANANA] Prompt: {enhanced_prompt[:100]}...")
    if reference_images:
        print(f"[NANO BANANA] Using {len(reference_images)} reference image(s) for style transfer")

    try:
        from google import genai
        from google.genai import types
        from io import BytesIO

        client = genai.Client(api_key=settings.GEMINI_API_KEY)

        # Build contents with reference images if provided
        contents = []

        # Add reference images first
        if reference_images:
            for i, ref_img in enumerate(reference_images[:2]):  # Limit to 2 references
                if isinstance(ref_img, bytes):
                    # Detect mime type
                    mime_type = "image/png"
                    if len(ref_img) > 3 and ref_img[:3] == b'\xff\xd8\xff':
                        mime_type = "image/jpeg"
                    elif len(ref_img) > 8 and ref_img[:8] == b'\x89PNG\r\n\x1a\n':
                        mime_type = "image/png"

                    image_part = types.Part.from_bytes(data=ref_img, mime_type=mime_type)
                    contents.append(image_part)
                    print(f"[NANO BANANA] Added reference image {i+1} ({len(ref_img)} bytes, {mime_type})")

        # Add the text prompt
        contents.append(enhanced_prompt)

        # Use Gemini 2.5 Flash Image (Nano Banana)
        print(f"[NANO BANANA] Using gemini-2.5-flash-image model...")

        response = client.models.generate_content(
            model="gemini-2.5-flash-image",
            contents=contents,
        )

        print(f"[NANO BANANA] Response received, checking for images...")

        # Check response parts for image
        if hasattr(response, 'parts') and response.parts:
            for part in response.parts:
                if hasattr(part, 'inline_data') and part.inline_data is not None:
                    print(f"[NANO BANANA] Found inline_data in part")

                    # Try as_image() first
                    if hasattr(part, 'as_image'):
                        try:
                            image = part.as_image()
                            buffer = BytesIO()
                            image.save(buffer, format="PNG")
                            print(f"[NANO BANANA] SUCCESS - Converted via as_image()")
                            return buffer.getvalue()
                        except Exception as e:
                            print(f"[NANO BANANA] as_image() failed in parts: {e}")

                    # Try raw data with PIL
                    if hasattr(part.inline_data, 'data') and part.inline_data.data:
                        raw_data = part.inline_data.data
                        if isinstance(raw_data, bytes):
                            try:
                                from PIL import Image
                                img = Image.open(BytesIO(raw_data))
                                buffer = BytesIO()
                                img.save(buffer, format="PNG")
                                print(f"[NANO BANANA] SUCCESS - PIL converted from parts")
                                return buffer.getvalue()
                            except Exception:
                                print(f"[NANO BANANA] PIL failed in parts, trying candidates...")

        # Alternative: check candidates structure
        if hasattr(response, 'candidates') and response.candidates:
            for candidate in response.candidates:
                if hasattr(candidate, 'content') and candidate.content:
                    if hasattr(candidate.content, 'parts'):
                        for part in candidate.content.parts:
                            if hasattr(part, 'inline_data') and part.inline_data is not None:
                                print(f"[NANO BANANA] Found inline_data in candidate")

                                # Method 1: Try as_image() for proper PIL image
                                if hasattr(part, 'as_image'):
                                    try:
                                        image = part.as_image()
                                        buffer = BytesIO()
                                        image.save(buffer, format="PNG")
                                        print(f"[NANO BANANA] SUCCESS - Got image via as_image()")
                                        return buffer.getvalue()
                                    except Exception as img_err:
                                        print(f"[NANO BANANA] as_image() failed: {img_err}")

                                # Method 2: Try raw data with PIL conversion
                                if hasattr(part.inline_data, 'data') and part.inline_data.data:
                                    raw_data = part.inline_data.data
                                    print(f"[NANO BANANA] Got raw data: {len(raw_data)} bytes, type: {type(raw_data)}")

                                    if isinstance(raw_data, bytes):
                                        # Check for common image headers
                                        is_png = raw_data[:8] == b'\x89PNG\r\n\x1a\n'
                                        is_jpeg = raw_data[:3] == b'\xff\xd8\xff'
                                        print(f"[NANO BANANA] PNG header: {is_png}, JPEG header: {is_jpeg}")

                                        # Try PIL conversion
                                        try:
                                            from PIL import Image
                                            img = Image.open(BytesIO(raw_data))
                                            buffer = BytesIO()
                                            img.save(buffer, format="PNG")
                                            print(f"[NANO BANANA] SUCCESS - PIL converted to PNG")
                                            return buffer.getvalue()
                                        except Exception as pil_err:
                                            print(f"[NANO BANANA] PIL conversion failed: {pil_err}")

                                        # Method 3: Try base64 decode if raw_data might be base64
                                        try:
                                            import base64
                                            decoded = base64.b64decode(raw_data)
                                            img = Image.open(BytesIO(decoded))
                                            buffer = BytesIO()
                                            img.save(buffer, format="PNG")
                                            print(f"[NANO BANANA] SUCCESS - Base64 decoded and converted to PNG")
                                            return buffer.getvalue()
                                        except Exception as b64_err:
                                            print(f"[NANO BANANA] Base64 decode failed: {b64_err}")

        # Debug: print response structure
        print(f"[NANO BANANA] Response structure: {dir(response)}")
        if hasattr(response, 'text'):
            print(f"[NANO BANANA] Response text: {response.text[:200] if response.text else 'None'}...")

        print(f"[NANO BANANA] FAILED - No image found in response")
        raise ValueError("Nano Banana did not return an image")

    except ImportError as e:
        print(f"[NANO BANANA] Import error: {e}")
        raise Exception("google-genai package not installed")
    except Exception as e:
        print(f"[NANO BANANA] ERROR: {type(e).__name__}: {e}")
        raise Exception(f"Image generation failed: {str(e)}")

