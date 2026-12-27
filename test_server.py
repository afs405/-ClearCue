"""Run with python -m unittest. No test submits documents to a provider."""
import http.client
import io
import json
import os
import threading
import unittest
import urllib.error
from unittest.mock import patch

import model
import server


def reply(value):
    part = {"type": "output_text", "text": json.dumps(value)}
    message = {"type": "message", "content": [part]}
    return io.BytesIO(json.dumps({"status": "completed", "output": [message]}).encode())


class AppTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.http = server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        cls.thread = threading.Thread(target=cls.http.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown()
        cls.thread.join()
        cls.http.server_close()

    def setUp(self):
        env = patch.dict(os.environ, OPENAI_API_KEY="mock-private-key")
        env.start()
        self.addCleanup(env.stop)
        opener = patch.object(model.urllib.request, "build_opener")
        self.send = opener.start().return_value.open
        self.addCleanup(opener.stop)

    def api(self, path, payload=None, status=200, **headers):
        with_pdf = isinstance(payload, bytes)
        headers["Content-Type"] = "application/pdf" if with_pdf else "application/json"
        conn = http.client.HTTPConnection(*self.http.server_address, timeout=5)
        self.addCleanup(conn.close)
        body = payload if with_pdf or payload is None else json.dumps(payload)
        conn.request("GET" if body is None else "POST", "/api/" + path, body, headers)
        resp = conn.getresponse()
        self.assertEqual(resp.status, status)
        self.assertEqual(resp.getheader("Cache-Control"), "no-store")
        data = resp.read()
        self.assertNotIn(b"mock-private-key", data)
        return json.loads(data)

    def test_local_is_default_even_with_key(self):
        self.assertEqual(self.api("status"), {"ai": True})
        self.assertIn("£10", self.api("analyze", {"text": "Please pay £10."})["money"])
        self.api("ask", {"text": "Please pay £10.", "question": "How much?", "useAI": False})
        self.api("analyze", {"text": "private", "useAI": "true"}, 400)
        self.api("analyze", {"text": "private", "useAI": True}, 403, Origin="https://example.org")
        self.send.assert_not_called()

    def test_key_absent(self):
        os.environ.pop("OPENAI_API_KEY")
        self.assertEqual(self.api("status"), {"ai": False})
        self.api("analyze", {"text": "private", "useAI": True}, 503)
        self.send.assert_not_called()

    def test_explicit_opt_in_and_request_shape(self):
        report = dict(summary="A reminder.", actions=[], money=[], dates=[], glossary=[], cautions=[])
        self.send.side_effect = [reply(report), reply({"answer": "By Friday."})]
        payload = {"useAI": True, "text": "Pay by Friday."}
        self.assertEqual(self.api("analyze", payload), report)
        self.assertEqual(self.api("ask", dict(payload, question="When?")), {"answer": "By Friday."})
        self.assertEqual(self.send.call_count, 2)
        req = self.send.call_args.args[0]
        body = json.loads(req.data)
        self.assertEqual(req.full_url, "https://api.openai.com/v1/responses")
        self.assertIs(body["store"], False)
        self.assertTrue(body["text"]["format"]["strict"])
        self.assertEqual(json.loads(body["input"]), {"document": "Pay by Friday.", "question": "When?"})

    def test_provider_errors_are_private(self):
        for failure in (RuntimeError("private"), TimeoutError("private"),
                        urllib.error.HTTPError("", 429, "private", {}, io.BytesIO(b"private"))):
            self.send.side_effect = failure
            error = self.api("analyze", {"text": "private", "useAI": True}, 502)
            self.assertNotIn("private", error["error"])

    def test_invalid_responses(self):
        for item in (reply({"summary": "partial"}), io.BytesIO(b'{"status":"incomplete"}'),
                     io.BytesIO(b"x" * 1_000_001)):
            self.send.return_value = item
            self.api("analyze", {"text": "private", "useAI": True}, 502)

    def test_input_limits(self):
        self.api("extract", b"not a PDF", 400)
        self.api("analyze", {"text": "x" * 100001}, 413)
        self.api("ask", {"text": "Hello", "question": "   "}, 400)
        self.send.assert_not_called()

    def test_pdf(self):
        try:
            from pypdf import PdfWriter
            from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject
        except ImportError:
            self.skipTest("Install pypdf to test PDF reading")
        pdf = PdfWriter()
        page = pdf.add_blank_page(width=300, height=300)
        stream = io.BytesIO()
        pdf.write(stream)
        self.assertIn("OCR", self.api("extract", stream.getvalue(), 400)["error"])
        content = DecodedStreamObject()
        content.set_data(b"BT /F1 12 Tf 10 200 Td (Pay by Friday.) Tj ET")
        page[NameObject("/Contents")] = content
        font = DictionaryObject({NameObject("/Type"): NameObject("/Font"),
                                 NameObject("/Subtype"): NameObject("/Type1"),
                                 NameObject("/BaseFont"): NameObject("/Helvetica")})
        page["/Resources"][NameObject("/Font")] = DictionaryObject({NameObject("/F1"): font})
        pdf.add_blank_page(width=300, height=300)
        stream = io.BytesIO()
        pdf.write(stream)
        text = self.api("extract", stream.getvalue())["text"]
        self.assertIn("Pay by Friday.", text)
        self.assertIn("1 of 2 pages", text)
        self.send.assert_not_called()
