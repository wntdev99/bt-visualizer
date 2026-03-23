from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.xml_service import parse_bt_xml, validate_bt_xml

router = APIRouter()


class XmlInput(BaseModel):
    xml: str


@router.post("/parse")
async def parse_xml(data: XmlInput):
    """Parse BTCPP v4 XML and return structured tree data."""
    try:
        result = parse_bt_xml(data.xml)
        return result
    except Exception as e:
        raise HTTPException(400, str(e))


@router.post("/validate")
async def validate_xml(data: XmlInput):
    """Validate BTCPP v4 XML and return errors."""
    errors = validate_bt_xml(data.xml)
    return {"valid": len(errors) == 0, "errors": errors}
