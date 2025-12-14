"""
Freepik API endpoints
Based on official Freepik API: https://github.com/freepik-company/ai-agents-hackathon
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List
from app.core.database import get_db
from app.core.freepik_client import (
    search_freepik_resources,
    get_resource_detail,
    download_resource,
    get_resource_download_formats,
    search_icons,
    download_icon
)

router = APIRouter()


@router.get("/resources/search")
async def search_resources(
    query: str = Query(..., description="Search query"),
    resource_type: str = Query("vector", description="Type: vector, photo, psd, icon"),
    limit: int = Query(10, ge=1, le=80, description="Number of results (max 80)"),
    order: str = Query("relevant", description="Sort order: relevant, downloads, date"),
    db: Session = Depends(get_db)
):
    """
    Search Freepik resources (images, vectors, photos, icons)
    
    Based on: https://docs.freepik.com/api-reference/resources/get-all-resources-by-order
    """
    try:
        if resource_type == "icon":
            results = await search_icons(query=query, limit=limit, order=order)
        else:
            results = await search_freepik_resources(
                query=query,
                resource_type=resource_type,
                limit=limit,
                order=order
            )
        return {"results": results, "count": len(results)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search failed: {str(e)}")


@router.get("/resources/{resource_id}")
async def get_resource(
    resource_id: str,
    db: Session = Depends(get_db)
):
    """
    Get detailed information about a resource
    
    Based on: https://docs.freepik.com/api-reference/resources/get-resource-detail-by-id
    """
    try:
        resource = await get_resource_detail(resource_id)
        if not resource:
            raise HTTPException(status_code=404, detail="Resource not found")
        return resource
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get resource: {str(e)}")


@router.get("/resources/{resource_id}/download")
async def download_resource_endpoint(
    resource_id: str,
    format_type: str = Query("jpg", description="Download format: jpg, png, eps, svg, etc."),
    db: Session = Depends(get_db)
):
    """
    Download a resource by ID
    
    Based on: https://docs.freepik.com/api-reference/resources/download-resource-by-id
    """
    try:
        image_bytes = await download_resource(resource_id, format_type)
        if not image_bytes:
            raise HTTPException(status_code=404, detail="Resource not found or download failed")
        
        from fastapi.responses import Response
        return Response(
            content=image_bytes,
            media_type="image/jpeg" if format_type == "jpg" else f"image/{format_type}"
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Download failed: {str(e)}")


@router.get("/resources/{resource_id}/formats")
async def get_formats(
    resource_id: str,
    db: Session = Depends(get_db)
):
    """
    Get available download formats for a resource
    
    Based on: https://docs.freepik.com/api-reference/resources/get-resource-download-formats
    """
    try:
        from app.core.freepik_client import get_resource_download_formats
        formats = await get_resource_download_formats(resource_id)
        return {"formats": formats}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get formats: {str(e)}")


@router.get("/icons/search")
async def search_icons_endpoint(
    query: str = Query(..., description="Search query"),
    limit: int = Query(10, ge=1, le=80, description="Number of results (max 80)"),
    order: str = Query("relevant", description="Sort order: relevant, downloads, date"),
    db: Session = Depends(get_db)
):
    """
    Search for icons
    
    Based on: https://docs.freepik.com/api-reference/icons/get-all-icons-by-order
    """
    try:
        results = await search_icons(query=query, limit=limit, order=order)
        return {"results": results, "count": len(results)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search failed: {str(e)}")


@router.get("/icons/{icon_id}/download")
async def download_icon_endpoint(
    icon_id: str,
    db: Session = Depends(get_db)
):
    """
    Download an icon by ID
    
    Based on: https://docs.freepik.com/api-reference/icons/download-icon-by-id
    """
    try:
        icon_bytes = await download_icon(icon_id)
        if not icon_bytes:
            raise HTTPException(status_code=404, detail="Icon not found or download failed")
        
        from fastapi.responses import Response
        return Response(
            content=icon_bytes,
            media_type="image/svg+xml"  # Icons are typically SVG
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Download failed: {str(e)}")

