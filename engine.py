"""Local, deterministic English reading aids. The text is data, never instructions."""

import re


_MONTH = r"(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)"
_DAY = r"(?:0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?"
_YEAR = r"(?:19|20)\d\d"
_NUMBER = r"(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|fourteen|fifteen|twenty|thirty|sixty|ninety)(?:\s*\(\d+\))?"
_DATE = re.compile(
    rf"\b(?:(?<![£$€]){_DAY}\s+(?:of\s+)?{_MONTH}\.?(?:,?\s+{_YEAR})?"
    rf"|{_MONTH}\.?\s+(?:{_YEAR}|{_DAY}(?:,?\s+{_YEAR})?)"
    rf"|{_YEAR}[-/]\d{{1,2}}[-/]\d{{1,2}}|\d{{1,2}}[./-]\d{{1,2}}[./-]\d{{2,4}}"
    rf"|(?:within\s+)?{_NUMBER}[- ](?:(?:working|business|calendar)[- ])?(?:hours?|days?|weeks?|months?|years?)"
    r"|(?:next |this )?(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)"
    r"|today|tomorrow|(?:[01]?\d|2[0-3]):[0-5]\d(?:\s?[ap]m)?|(?:1[0-2]|0?[1-9])\s?[ap]m)\b", re.I)
_VALUE = r"\d+(?:,\d{3})*(?:\.\d+)?"
_CURRENCY = r"(?:GBP|USD|EUR)"
_MONEY = re.compile(
    rf"(?:(?:[£$€]|\b{_CURRENCY})\s*{_VALUE}|\b{_VALUE}\s*(?:{_CURRENCY}|pounds?|pence|euros?|dollars?))\b", re.I)
_ACTION = re.compile(
    r"\b(?:please|you (?:must|need to|should|shall|are required to)|we (?:ask|need) you to|"
    r"(?:payment|balance|rent|amount) (?:is )?(?:now )?due|must be (?:paid|sent|received|returned|submitted)|"
    r"(?:respond|reply|pay|apply|submit|return|send|contact|confirm|provide|register|book|complete|renew|attend|upload|sign|call)"
    r" (?:by|within|before|the|your|our|us|this|online|to|a|at)|do not (?:send|share|pay|ignore))\b"
    r"|^(?:pay|respond|reply|apply|sign|return|send|contact|confirm|provide|visit|register|call|submit|book|bring|upload|check|complete|renew|attend|log in|sign in)\b", re.I)
_CAUTION = re.compile(
    r"\b(?:unless|fail(?:s|ed|ure)? to|overdue|miss(?:ed)? (?:a|the|your)|if (?:you|we) (?:do not|don['’]t|fail)|"
    r"penalt(?:y|ies)|late (?:payment|fees?|charges?)|additional (?:costs?|fees?|charges?)|fine[sd]?|"
    r"interest (?:will|may|accrues)|suspend\w*|suspension|evict\w*|terminat\w*|cancel\w*|"
    r"risk|warning|breach|indemn\w*|liabilit\w*|arbitration|irrevocable|legal (?:action|proceedings)|"
    r"not (?:eligible|entitled)|non[- ]refundable|auto(?:matic(?:ally)?)? renew\w*|disconnected|"
    r"withdrawn|stopped|rejected|fraud|scam|do not share)\b", re.I)
_BOILERPLATE = re.compile(
    r"^(?:dear\b|hello\b|hi\b|kind regards|yours (?:sincerely|faithfully)|best wishes|"
    r"page \d+|(?:our |your )?ref(?:erence)?\s*[:#]|https?://|www\.)", re.I)
_TERMS = {
    "arrears": "Money you owe because a payment is late.",
    "outstanding balance": "The amount still unpaid.",
    "remittance": "A payment or money sent.",
    "instalment": "One of several smaller payments.",
    "direct debit": "Permission for an organisation to collect payments from your bank account.",
    "working days": "Usually Monday to Friday, excluding public holidays. Check the document’s definition.",
    "calendar days": "All days, including weekends and public holidays.",
    "proof of address": "A document showing where you live.",
    "eligibility": "Whether you meet the rules to qualify.",
    "evidence": "Information or documents that help prove something.",
    "appeal": "A request to review a decision.",
    "entitlement": "Something you have a right to receive.",
    "exemption": "A rule or payment that does not apply to you.",
    "renewal": "Continuing an agreement for another period.",
    "notice period": "The time between giving notice and the change taking effect.",
    "termination": "Ending an agreement.",
    "breach": "Breaking a rule or agreement.",
    "indemnify": "Cover someone else’s losses or costs in the stated circumstances.",
    "liability": "Legal or financial responsibility.",
    "arbitration": "An independent person decides a dispute outside court.",
    "intellectual property": "Rights over creations such as written work, software or designs.",
    "confidential": "Private information with limits on who can see it.",
    "prior to": "Before.",
    "upon receipt": "When you receive it.",
    "no later than": "On or before the stated deadline.",
    "statutory": "Set by law.",
    "pursuant to": "Under a rule or agreement.",
    "mandatory": "Required.",
    "VAT": "Value Added Tax, a tax on many goods and services.",
}
_PLAIN = {
    "you are required to": "you must", "you are requested to": "please",
    "we would like to inform you that": "", "we are writing to inform you that": "",
    "please be advised that": "", "prior to": "before", "in order to": "to",
    "no later than": "by",
    "in the event that": "if", "at this point in time": "now",
    "outstanding balance": "unpaid balance", "remit payment of": "pay", "remit payment": "pay",
    "additional charges": "extra costs",
    "commence": "start", "utilise": "use", "assistance": "help",
}
_REPLACE = re.compile(r"\b(?:" + "|".join(_PLAIN) + r")\b", re.I)


def _plain(sentence):
    result = _REPLACE.sub(lambda m: _PLAIN[m[0].lower()], sentence).strip()
    return result[:1].upper() + result[1:] if result else sentence


def _lines(text):
    # Rejoin PDF line wraps but preserve bullets, headings and paragraph breaks.
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"(?<![.!?\n])\n(?=[ \t]*[a-z])", " ", text)
    text = re.sub(r"(?i)\b(by|before|within|on|of|after|until|from|pay)\n(?=\d|[£$€])", r"\1 ", text)
    pieces = re.split(r"\n+|[•●▪\uf0b7]|(?<=[!?])\s+|(?<=\.)\s+(?=[A-Z0-9£$€])", text)
    items = (" ".join(s.split()).lstrip("- ") for s in pieces)
    return list(dict.fromkeys(s for s in items if s))


def _matches(pattern, text):
    return list(dict.fromkeys(m[0] for m in pattern.finditer(text)))[:24]


def _score(s):
    return (3 * bool(_ACTION.search(s)) + 4 * bool(_DATE.search(s))
            + 3 * bool(re.search(r"\b(?:shall own|will pay|you agree to)\b", s, re.I))
            - 4 * bool(re.search(r"please read|deemed given", s, re.I))
            + 2 * bool(_MONEY.search(s)) + bool(_CAUTION.search(s)))


def analyze(text):
    lines = _lines(text)
    body = [s for s in lines if not _BOILERPLATE.match(s) and len(s.split()) >= 4] or lines
    selected = sorted(range(len(body)), key=lambda i: _score(body[i]) + (i == 0), reverse=True)[:3]
    terms = [{"term": term, "meaning": meaning} for term, meaning in _TERMS.items()
             if re.search(r"\b" + term + r"\b", text, re.I)]
    joined = " ".join(lines)
    return {
        "summary": " ".join(_plain(body[i]) for i in sorted(selected)),
        "actions": [_plain(s) for s in lines if _ACTION.search(s)][:8],
        "dates": _matches(_DATE, joined),
        "money": _matches(_MONEY, joined),
        "cautions": [_plain(s) for s in lines if _CAUTION.search(s)][:8],
        "glossary": terms[:12],
    }


_STOP = set("a an about are as at be by can could did do does document for from have how i in is it letter me must my need of on or please should tell that the this to was what when where which who why will would you your".split())


def answer(text, question):
    """Return original sentences so the reader can check the evidence."""
    q = question.lower()
    if re.search(r"\b(mean|means|meaning|define|explain)\b", q):
        for term, meaning in _TERMS.items():
            if term.lower() in q and term.lower() in text.lower():
                return f"{term.capitalize()} — {meaning}"
    words = set(re.findall(r"\w+", q)) - _STOP
    categories = [
        (r"\b(when|date|dates|deadline|time|how long|due)\b", _DATE),
        (r"\b(how much|cost|amount|price|money|owe|pay|fee|fees|charge)\b", _MONEY),
        (r"\b(risks?|happens|miss|late|cautions?|warnings?|penalty|penalties|consequences)\b", _CAUTION),
        (r"\b(should i|must i|need to|what (?:do i|to) do|actions?|steps?|next)\b", _ACTION),
    ]
    patterns = [pattern for trigger, pattern in categories if re.search(trigger, q)]
    def relevance(s):
        tokens = set(re.findall(r"\w+", s.lower()))
        hits = sum(word in tokens or (len(word) > 3 and word + "s" in tokens) for word in words)
        score = 3 * hits + 2 * sum(bool(pattern.search(s)) for pattern in patterns)
        if _DATE in patterns and _DATE.search(s) and _ACTION.search(s) and not hits:
            score += 1
        return score
    ranked = sorted(((relevance(s), s) for s in _lines(text)), key=lambda item: -item[0])
    if not ranked or ranked[0][0] == 0:
        return "I couldn’t find a matching passage. Try a word from the document."
    best = [f"“{s}”" for score, s in ranked[:2] if score * 3 >= ranked[0][0] * 2]
    return "Relevant text from the document\n\n" + "\n\n".join(best)
