from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
from pathlib import Path
import tempfile

router = APIRouter()

# In-memory project directory path
_project_dir: str | None = None


@router.post("/open")
async def open_project(directory: str):
    """Set the project directory."""
    global _project_dir
    p = Path(directory)
    if not p.is_dir():
        raise HTTPException(400, f"Directory not found: {directory}")
    _project_dir = directory
    # List XML files in directory
    xml_files = [f.name for f in p.glob("*.xml")]
    return {"directory": directory, "files": xml_files}


@router.get("/files")
async def list_files():
    """List XML files in the project directory."""
    if not _project_dir:
        return {"files": []}
    p = Path(_project_dir)
    xml_files = [f.name for f in p.glob("*.xml")]
    return {"files": xml_files}


@router.get("/file/{filename}")
async def read_file(filename: str):
    """Read an XML file from the project directory."""
    if not _project_dir:
        raise HTTPException(400, "No project directory set")
    filepath = Path(_project_dir) / filename
    if not filepath.is_file():
        raise HTTPException(404, f"File not found: {filename}")
    content = filepath.read_text('utf-8')
    return {"filename": filename, "content": content}


@router.post("/file/{filename}")
async def save_file(filename: str, content: str):
    """Save XML content to a file in the project directory."""
    if not _project_dir:
        raise HTTPException(400, "No project directory set")
    filepath = Path(_project_dir) / filename
    filepath.write_text(content, 'utf-8')
    return {"filename": filename, "saved": True}


@router.post("/upload")
async def upload_xml(file: UploadFile = File(...)):
    """Upload an XML file and return its content."""
    content = await file.read()
    return {"filename": file.filename, "content": content.decode('utf-8')}
