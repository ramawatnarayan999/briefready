from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

class AnalyzeRequest(BaseModel):
    # Preserve leading/trailing whitespace so character offsets match the frontend string.
    model_config = ConfigDict(extra="forbid")
    text: str = Field(min_length=1, max_length=6000)
    use_ai: bool = False
    ai_consent: bool = False

    @field_validator("text")
    @classmethod
    def reject_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Request text cannot be blank.")
        return value

class AnalysisItem(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str
    status: Literal["confirmed", "unclear", "missing"]
    topic: str
    quote: str | None
    start: int | None
    end: int | None
    note: str
    qkey: str
    priority: Literal["High", "Medium", "Low"]
    source: str

class AnalyzeResponse(BaseModel):
    items: list[AnalysisItem]
    engine: str = "rules-v1"
    notice: str = "Rules-only analysis. Review every finding before sharing."
