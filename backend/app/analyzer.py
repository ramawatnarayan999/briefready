import re
from app.schemas import AnalysisItem
from app.evidence import to_utf16_offset, validate_items

SIGNATURE_RE = re.compile(
    r"(?:^|\n)\s*(?:regards[,!]?|best[,!]|best regards[,!]?|kind regards[,!]?|sent from my |on .{3,100} wrote:|-----original message-----|from:|>\s*[a-zA-Z])",
    re.IGNORECASE | re.MULTILINE,
)

NEGATION_RE = re.compile(
    r"(?:^|[.!?;,\n])\s*[^.!?;,\n]{0,60}\b(?:no|not|without|don['’]?t|do not|won['’]?t|never|exclude|excluding)\s+(?:\w+\s+){0,2}$",
    re.IGNORECASE,
)

CONTENT_OWNER_PATTERNS = [
    r"\b(?:I['’]?ll|I will|we['’]?ll|we will)\s+(?:send|provide|supply|write|create|handle|manage|deliver)\b[^.!?;,]{0,65}\b(?:logo|photos?|images?|copy|content|assets?|text)\b[^.!?;,]{0,30}",
    r"\byou(?:['’]ll| will)\s+(?:write|provide|supply|create|handle|manage|deliver)\b[^.!?;,]{0,65}\b(?:logo|photos?|images?|copy|content|assets?|text)\b[^.!?;,]{0,30}",
]

FEATURE_PATTERNS = [
    ("payments", r"\b(?:payments?|payment gateway|checkout)\b"),
    ("accounts", r"\b(?:member login|user login|login|accounts?|sign[- ]?in)\b"),
    ("admin panel", r"\b(?:admin panel|admin dashboard)\b"),
    ("booking", r"\b(?:bookings?|online booking|booking system|booking form|reservations?)\b"),
    ("cart", r"\b(?:cart|shopping cart)\b"),
    ("blog", r"\bblog\b"),
    ("contact form", r"\bcontact form\b"),
    ("search", r"\bsearch\b"),
    ("multilingual", r"\b(?:multilingual|multiple languages)\b"),
    ("live chat", r"\blive chat\b"),
    ("SEO", r"\bSEO\b"),
    ("analytics", r"\banalytics\b"),
    ("notifications", r"\bnotifications?\b"),
    ("WhatsApp integration", r"\bwhats\s?app\b"),
    ("product listings", r"\bproduct listings?\b"),
    ("seller profiles", r"\bseller profiles?\b"),
    ("chat", r"\bchat\b"),
    ("ratings", r"\bratings?\b"),
    ("moderation", r"\bmoderation\b"),
]

MONTH_NAMES = r"(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)"

CONFIRMED_PATTERNS = [
    ("deliverable", r"\b(?:e-commerce|ecommerce)\s+(?:website|site|store)\b|\b(?:website|web app|mobile app|landing page|site|shop|store|logo|dashboard)\b", "deliverable phrases", "High"),
    ("business context", r"\b(?:my|our)\s+(?:[\w-]+\s+)?(?:business|shop|gym|clinic|restaurant|company|brand|salon|studio)\b", "business context", "High"),
    ("technology", r"\b(?:WordPress|Shopify|React|Next\.js|Vue|Angular|Laravel|Django|FastAPI|Rust|Stripe|WooCommerce)\b", "technology", "High"),
    ("budget", r"\b\d[\d,]*(?:\.\d+)?\s?(?:k|lakh|lakhs)\s*(?:-|to)\s*\d[\d,]*(?:\.\d+)?\s?(?:k|lakh|lakhs)?\b", "price range", "High"),
    ("budget", r"(?:₹|\bRs\.?|\bINR\b|\$|€|£)\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|lakh|lakhs))?(?:\s*(?:-|to)\s*(?:₹|Rs\.?|INR|\$|€|£)?\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|lakh|lakhs))?)?|\b\d[\d,]*(?:\.\d+)?\s?(?:k|lakh|lakhs)\s?(?:rs|INR)?", "price range", "High"),
    ("budget", r"\b\d[\d,]*(?:\.\d+)?\s?(?:rs\.?|INR)\b", "price range", "High"),
    ("page count", r"\b\d+\s+(?:pages?|screens?)\b", "quantity expression", "Medium"),
    ("deadline", rf"\b(?:by|before|until|on)\s+(?:\d{{4}}-\d{{2}}-\d{{2}}|\d{{1,2}}[/-]\d{{1,2}}(?:[/-]\d{{2,4}})?|\d{{1,2}}\s+{MONTH_NAMES}(?:\s+\d{{4}})?|{MONTH_NAMES}\s+\d{{1,2}}(?:,?\s+\d{{4}})?)", "explicit date", "High"),
    ("deadline", rf"\b(?:\d{{4}}-\d{{2}}-\d{{2}}|\d{{1,2}}\s+{MONTH_NAMES}(?:\s+\d{{4}})?|{MONTH_NAMES}\s+\d{{1,2}}(?:,?\s+\d{{4}})?)\b", "explicit date", "High"),
    ("duration", r"\b\d+\s*(?:-|to)\s*\d+\s*(?:days?|weeks?|months?)\b", "duration expression", "Medium"),
    ("deadline", r"\b(?:next\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|end of (?:the )?month|this month|next month)\b", "relative date", "Medium"),
]

VAGUE_PATTERNS = [
    (r"\bmodern\b", "Define the visual traits and references.", "design"),
    (r"\b(?:clean|beautiful|professional)\b", "Define the desired look with examples.", "design"),
    (r"\b(?:simple|basic|small)\b", "Clarify what simple means and agree scope.", "scope"),
    (r"\b(?:user[- ]friendly|easy(?: to use)?)\b", "Specify users and tasks that should feel easy.", "usability"),
    (r"\b(?:ASAP|soon|quickly|urgent|fast|as fast as possible)\b", "Replace urgency with a calendar date.", "deadline"),
    (r"\b(?:budget negotiable|flexible budget|cheap|affordable)\b", "Establish a numeric budget or range.", "budget"),
    (r"\b(?:some|few|many|several)\s+[\w-]+", "Quantify the amount.", "quantification"),
    (r"\blike\s+[A-Z][\w-]+|\bsimilar to\s+[A-Z][\w-]+", "Identify desired aspects of the reference.", "reference"),
    (r"\betc\.?\b", "Enumerate what etc. includes.", "etc"),
]

MISSING = [
    ("pages", "Pages and structure", "Which pages and sections are needed?", "High"),
    ("features", "Features", "Which functions are essential for launch?", "High"),
    ("content", "Content owner", "Who supplies and approves copy, images and assets?", "High"),
    ("deadline", "Deadline", "What is the agreed delivery date?", "High"),
    ("budget", "Budget", "What budget range is approved?", "High"),
    ("done", "Definition of done", "What measurable criteria mean complete?", "High"),
    ("commerce", "Payments and shipping", "Which payment methods, regions and policies are required?", "High"),
    ("hosting", "Hosting and domain", "Who provides domain, hosting and ongoing access?", "Medium"),
    ("design", "Design direction", "Any references, brand rules or accessibility needs?", "Medium"),
    ("revisions", "Revisions and support", "How many review rounds and post-launch support?", "Medium"),
]

def _is_negated(text: str, start: int) -> bool:
    window = text[max(0, start - 80) : start]
    return bool(NEGATION_RE.search(window))

def analyze_text(text: str) -> list[AnalysisItem]:
    sig = SIGNATURE_RE.search(text)
    body = text[: sig.start()] if sig else text
    found: list[AnalysisItem] = []
    seq = 0
    occupied: list[tuple[int, int]] = []

    def add(status: str, py_start: int, py_end: int, topic: str, note: str, qkey: str, priority: str, source: str):
        nonlocal seq
        if py_start < 0 or py_end <= py_start or any(py_start < right and py_end > left for left, right in occupied):
            return
        quote = body[py_start:py_end]
        if not quote.strip():
            return
        seq += 1
        occupied.append((py_start, py_end))
        found.append(AnalysisItem(
            id=f"b{seq}",
            status=status,
            topic=topic,
            quote=quote,
            start=to_utf16_offset(text, py_start),
            end=to_utf16_offset(text, py_end),
            note=note,
            qkey=qkey,
            priority=priority,
            source=f"{source} rule",
        ))

    for pattern in CONTENT_OWNER_PATTERNS:
        for match in re.finditer(pattern, body, re.IGNORECASE):
            add("confirmed", match.start(), match.end(), "content owner", "Content ownership is stated; confirm exact assets and approval.", "content", "High", "content ownership")

    for topic, pattern, source, priority in CONFIRMED_PATTERNS:
        for match in re.finditer(pattern, body, re.IGNORECASE):
            if _is_negated(body, match.start()):
                continue
            note = "Confirm the exact start date, end date and delivery milestones." if topic == "duration" else (
                "Relative date needs a confirmed calendar date." if source == "relative date" else ""
            )
            qkey = "deadline" if topic == "duration" else topic
            add("confirmed", match.start(), match.end(), topic, note, qkey, priority, source)

    matched_feature_topics = 0
    for topic, pattern in FEATURE_PATTERNS:
        matched_here = False
        for match in re.finditer(pattern, body, re.IGNORECASE):
            if _is_negated(body, match.start()):
                continue
            add("confirmed", match.start(), match.end(), topic, "", topic, "High", "feature list")
            matched_here = True
        if matched_here:
            matched_feature_topics += 1

    for pattern, note, qkey in VAGUE_PATTERNS:
        for match in re.finditer(pattern, body, re.IGNORECASE):
            resolved_note = note
            if qkey == "scope" and matched_feature_topics >= 3:
                resolved_note = f"Request calls it simple but lists {matched_feature_topics} feature areas; reconcile scope."
            add("unclear", match.start(), match.end(), match.group(0), f"Open decision: {resolved_note}", qkey, "Medium", "vague language")

    has = lambda pat: bool(re.search(pat, body, re.IGNORECASE))
    checks = {
        "commerce": not has(r"\b(?:shop|store|e-commerce|ecommerce|cart)\b"),
        "pages": not has(r"\b\d+\s+pages?\b|\b(?:home|about|services|product)\s+page\b"),
        "features": matched_feature_topics == 0,
        "content": not any(item.qkey == "content" for item in found),
        "deadline": not has(r"\b(?:ASAP|soon|quickly|urgent|fast|next\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|end of (?:the )?month)\b") and not any(item.qkey == "deadline" for item in found),
        "budget": not has(r"\b(?:budget negotiable|flexible budget|cheap|affordable)\b") and not any(item.qkey == "budget" for item in found),
        "done": True,
        "hosting": True,
        "design": True,
        "revisions": True,
    }
    for key, topic, explanation, priority in MISSING:
        if checks[key]:
            seq += 1
            found.append(AnalysisItem(
                id=f"b{seq}",
                status="missing",
                topic=topic,
                quote=None,
                start=None,
                end=None,
                note=f"Why it matters: {explanation}",
                qkey=key,
                priority=priority,
                source="missing-topic rules",
            ))

    found.sort(key=lambda item: (1, 0) if item.status == "missing" else (0, item.start or 0))
    return validate_items(found, text)
