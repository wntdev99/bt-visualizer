from fastapi import APIRouter, HTTPException
from services.nav2_service import (
    is_nav2_available, parse_nav2_node_definitions,
    list_nav2_examples, load_nav2_example,
)

router = APIRouter()


@router.get("/available")
async def nav2_available():
    return {"available": is_nav2_available()}


@router.get("/nodes")
async def nav2_nodes():
    nodes = parse_nav2_node_definitions()
    return {"nodes": nodes, "count": len(nodes)}


@router.get("/examples")
async def nav2_examples():
    return {"examples": list_nav2_examples()}


@router.get("/examples/{filename}")
async def nav2_example(filename: str):
    try:
        content = load_nav2_example(filename)
        return {"filename": filename, "content": content}
    except FileNotFoundError:
        raise HTTPException(404, f"Example not found: {filename}")
    except ValueError as e:
        raise HTTPException(400, str(e))
