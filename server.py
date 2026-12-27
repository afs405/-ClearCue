"""Loopback-only ClearCue server. Document data is never written to disk."""
import argparse
import io
import json
import mimetypes
import os
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

import engine
import model


PUBLIC = Path(__file__).resolve().parent / "public"
MAX_TEXT = 100_000
MAX_PDF = 10 * 1024 * 1024


class Problem(Exception):
    def __init__(self, message, status=400):
        self.status = status
        super().__init__(message)


def extract_pdf(data):
    if b"%PDF-" not in data[:1024]:
        raise Problem("Please choose a PDF file.")
    try:
        from pypdf import PdfReader
    except ImportError:
        raise Problem("PDF support needs pypdf. You can still paste the text.", 503)
    try:
        pdf = PdfReader(io.BytesIO(data), strict=False)
        if pdf.is_encrypted and not pdf.decrypt(""):
            raise Problem("Choose an unlocked PDF or paste the text.")
        if len(pdf.pages) > 100:
            raise Problem("Please choose a PDF with 100 pages or fewer.", 413)
        parts = []
        blank_pages = 0
        count = 0
        for page in pdf.pages:
            part = (page.extract_text() or "").strip()
            # Some PDF generators put every word on its own line.
            if part.count("\n") > 12 and part.count("\n") > len(part.split()) / 2:
                part = re.sub(r"\s+", " ", part)
            if part:
                count += len(part) + (2 if parts else 0)
                if count > MAX_TEXT:
                    raise Problem("Please paste a shorter section (up to 100,000 characters).", 413)
                parts.append(part)
            else:
                blank_pages += 1
        if not parts:
            raise Problem("No readable text found. Scanned pages need text recognition (OCR) first.")
        if blank_pages:
            parts.insert(0, f"[{blank_pages} of {len(pdf.pages)} pages had no readable text. "
                            "Check the original for images or missing details.]")
        return re.sub(r"(?<=[,;])\n\n(?=[a-z])", " ", "\n\n".join(parts))
    except Problem:
        raise
    except Exception:
        raise Problem("Could not read this PDF. Try an unlocked copy or paste the text.")


def field(payload, name, limit):
    value = payload.get(name)
    if not isinstance(value, str) or not value.strip():
        raise Problem(f"Please enter some {name}." if name == "text" else "Please enter a question.")
    if len(value) > limit:
        raise Problem(f"Please limit the {name} to {limit:,} characters.", 413)
    return value.strip()


def ai_enabled():
    return bool(os.getenv("OPENAI_API_KEY", "").strip())


def process(path, data):
    if path == "/api/extract":
        return {"text": extract_pdf(data)}
    try:
        payload = json.loads(data.decode("utf-8"))
    except (ValueError, RecursionError):
        raise Problem("Invalid JSON.")
    if not isinstance(payload, dict) or type(payload.get("useAI", False)) is not bool:
        raise Problem("Expected an object with a true or false useAI setting.")
    text = field(payload, "text", MAX_TEXT)
    question = field(payload, "question", 2000) if path == "/api/ask" else None
    provider = engine
    if payload.get("useAI") is True:
        if not ai_enabled():
            raise Problem("AI is not configured. Switch to local mode.", 503)
        provider = model
    try:
        if question:
            return {"answer": provider.answer(text, question)}
        return provider.analyze(text)
    except model.ModelError as exc:
        if provider is not engine:
            # model.py uses sanitised, actionable messages, never the HTTP body.
            raise Problem(str(exc), 502) from None
        raise
    except Exception:
        if provider is not engine:
            raise Problem("AI could not complete the request. Try a shorter passage or switch to local mode.", 502)
        raise


class Handler(BaseHTTPRequestHandler):
    timeout = 30

    def log_message(self, *args):
        pass

    def reply(self, status, body, mime="application/json; charset=utf-8"):
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy",
                         "default-src 'self'; frame-ancestors 'none'; object-src 'none'; "
                         "script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; "
                         "img-src 'self' data: blob:; font-src 'self' data: blob:; "
                         "base-uri 'none'; form-action 'none'; style-src 'self' 'unsafe-inline'")
        self.end_headers()
        self.wfile.write(body)

    def dispatch(self):
        host = self.headers.get("Host", "").lower()
        port = self.server.server_port
        if host not in (f"127.0.0.1:{port}", f"localhost:{port}"):
            raise Problem("Use the local ClearCue address.", 403)
        if self.headers.get("Origin", "http://" + host) != "http://" + host:
            raise Problem("Only local requests are allowed.", 403)
        path = urlsplit(self.path).path
        if self.command == "POST":
            if path not in ("/api/extract", "/api/ask", "/api/analyze"):
                raise Problem("Unknown endpoint.", 404)
            if path != "/api/extract" and self.headers.get_content_type() != "application/json":
                raise Problem("Expected application/json.", 415)
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0:
                raise Problem("Nothing was submitted.")
            if length > (MAX_PDF if path == "/api/extract" else 2_000_000):
                raise Problem("Choose a PDF of 10 MB or less, or paste a shorter passage.", 413)
            data = self.rfile.read(length)
            if len(data) != length:
                raise Problem("The upload was incomplete. Try selecting your file again.")
            return self.reply(200, process(path, data))
        if path == "/api/status":
            return self.reply(200, {"ai": ai_enabled()})
        file = (PUBLIC / (unquote(path).lstrip("/") or "index.html")).resolve()
        if not file.is_relative_to(PUBLIC.resolve()) or not file.is_file():
            raise Problem("File not found.", 404)
        mime = {".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css"}.get(file.suffix)
        self.reply(200, file.read_bytes(), mime or mimetypes.guess_type(file.name)[0] or "application/octet-stream")

    def do_GET(self):
        try:
            self.dispatch()
        except Problem as exc:
            self.reply(exc.status, {"error": str(exc)})
        except (ConnectionError, TimeoutError):
            pass
        except ValueError:
            self.reply(400, {"error": "Invalid request."})
        except Exception:
            self.reply(500, {"error": "Could not process this request. Try a shorter passage."})

    do_POST = do_GET


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), Handler) as server:
        print(f"ClearCue running at http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
