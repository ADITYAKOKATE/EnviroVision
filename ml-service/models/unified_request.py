from pydantic import BaseModel
from typing import Optional

class UnifiedPredictionRequest(BaseModel):
    lat: float
    lon: float
    city: Optional[str] = None
    features: Optional[dict] = None
