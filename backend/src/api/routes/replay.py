from fastapi import APIRouter, UploadFile, File, HTTPException
from services.log_reader import read_btlog, read_db3
import tempfile
import os

router = APIRouter()


@router.post("/load")
async def load_log_file(file: UploadFile = File(...)):
    """Upload and parse a log file (.btlog or .db3)."""
    filename = file.filename or "unknown"
    content = await file.read()

    # Write to temp file for parsing
    suffix = ".btlog" if filename.endswith(".btlog") else ".db3"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(content)
        tmp_path = tmp.name

    try:
        if filename.endswith(".db3"):
            result = read_db3(tmp_path)
        elif filename.endswith(".btlog"):
            result = read_btlog(tmp_path)
        else:
            raise HTTPException(400, f"Unsupported file format: {filename}")
        return result
    except Exception as e:
        raise HTTPException(400, str(e))
    finally:
        os.unlink(tmp_path)
