#!/usr/bin/env python3
"""
translate_server.py — Autonomous Translation Server & Local File Syncer
Runs a local server on port 8000 that serves static files and provides
the /api/save-entry endpoint to automatically write uploaded manuscript
scans and translated ledger entries to disk.
"""

import os
import sys
import json
import base64
import re
from http.server import SimpleHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SITE_CONTENT_PATH = os.path.join(BASE_DIR, "data", "site-content.json")
MANUSCRIPTS_DIR = os.path.join(BASE_DIR, "assets", "manuscripts")


class TranslationHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/save-entry":
            self.handle_save_entry()
        else:
            self.send_error(404, "Endpoint not found")

    def handle_save_entry(self):
        try:
            content_length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(content_length)
            entry = json.loads(body.decode("utf-8"))

            os.makedirs(MANUSCRIPTS_DIR, exist_ok=True)

            # 1. Save uploaded image / scan if present in base64
            image_rel_path = "assets/brand-stencil-hires.jpg"
            data_url = entry.get("imageDataUrl", "")
            file_name = entry.get("fileName", "")

            if data_url and ";base64," in data_url:
                header, b64_data = data_url.split(";base64,", 1)
                ext = "png"
                if "jpeg" in header or "jpg" in header:
                    ext = "jpg"
                elif "webp" in header:
                    ext = "webp"
                elif "pdf" in header:
                    ext = "pdf"

                clean_slug = re.sub(r"[^a-zA-Z0-9_-]", "-", entry.get("id", "scan"))
                saved_name = f"{clean_slug}.{ext}"
                target_file = os.path.join(MANUSCRIPTS_DIR, saved_name)

                with open(target_file, "wb") as f:
                    f.write(base64.b64decode(b64_data))

                image_rel_path = f"assets/manuscripts/{saved_name}"

            # 2. Update data/site-content.json
            site_data = {}
            if os.path.exists(SITE_CONTENT_PATH):
                with open(SITE_CONTENT_PATH, "r", encoding="utf-8") as f:
                    site_data = json.load(f)

            if "diary" not in site_data:
                site_data["diary"] = []

            # Format entry for site-content.json
            diary_item = {
                "id": entry.get("id", f"folio-{len(site_data['diary']) + 1:03d}"),
                "date": entry.get("date", "2026-11-08"),
                "title": entry.get("title", "untitled manuscript"),
                "source": entry.get("source", "archival scan"),
                "summary": entry.get("summary", ""),
                "original_text": entry.get("original_text", ""),
                "translation": entry.get("translation", ""),
                "notes": entry.get("notes", ""),
                "images": [
                    {
                        "url": image_rel_path,
                        "caption": f"plate: {entry.get('title', 'manuscript capture')}"
                    }
                ],
                "pdf": entry.get("pdf", ""),
                "status": "live"
            }

            # Prepend newest translation
            # If entry id already exists, update it in place
            existing_idx = next((i for i, item in enumerate(site_data["diary"]) if item.get("id") == diary_item["id"]), None)
            if existing_idx is not None:
                site_data["diary"][existing_idx] = diary_item
            else:
                site_data["diary"].insert(0, diary_item)

            with open(SITE_CONTENT_PATH, "w", encoding="utf-8") as f:
                json.dump(site_data, f, indent=2, ensure_ascii=False)

            response = {
                "success": True,
                "saved_image": image_rel_path,
                "entry_id": diary_item["id"],
                "message": "Saved to assets/manuscripts/ and updated data/site-content.json"
            }

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(response).encode("utf-8"))

        except Exception as e:
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"success": False, "error": str(e)}).encode("utf-8"))


if __name__ == "__main__":
    print(f"[*] Starting iamdustin.com & fwtt server on http://localhost:{PORT}")
    print(f"[*] Serving files from: {BASE_DIR}")
    print(f"[*] Translation auto-save endpoint ready at http://localhost:{PORT}/api/save-entry")
    server = HTTPServer(("0.0.0.0", PORT), TranslationHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[*] Server stopped.")
