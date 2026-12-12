from app.schemas import AnalysisItem

def to_utf16_offset(text: str, py_index: int) -> int:
    """Convert a Python codepoint index into a JavaScript-compatible UTF-16 code-unit offset."""
    return len(text[:py_index].encode("utf-16-le")) // 2

def utf16_length(text: str) -> int:
    return len(text.encode("utf-16-le")) // 2

def utf16_slice(text: str, start: int, end: int) -> str | None:
    """Slice text using UTF-16 code-unit offsets, returning None if out of bounds or invalid."""
    encoded = text.encode("utf-16-le")
    total_units = len(encoded) // 2
    if start < 0 or end <= start or end > total_units:
        return None
    try:
        return encoded[start * 2 : end * 2].decode("utf-16-le")
    except UnicodeDecodeError:
        return None

def is_valid_evidence(item: AnalysisItem, original: str) -> bool:
    """Every non-missing item must quote an exact, contiguous source substring using UTF-16 offsets."""
    if item.status == "missing":
        return item.quote is None and item.start is None and item.end is None
    if not item.quote or item.quote not in original:
        return False
    if item.start is None or item.end is None:
        return False
    return utf16_slice(original, item.start, item.end) == item.quote

def validate_items(items: list[AnalysisItem], original: str) -> list[AnalysisItem]:
    return [item for item in items if is_valid_evidence(item, original)]
