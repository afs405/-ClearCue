"""Generate the GitHub Pages entry point using the desktop interface."""
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parent
html = (root / 'public/index.html').read_text(encoding='utf-8-sig')
html = html.replace('<html lang="en-GB">', '<html lang="en-GB" data-demo>')
html = re.sub(r'(src|href)="([a-z]+\.(?:js|css|svg))"', r'\1="public/\2"', html)
target = root / 'index.html'
if '--check' in sys.argv:
    if target.read_text(encoding='utf8') != html:
        raise SystemExit('Run python build_demo.py to update index.html')
else:
    target.write_text(html, encoding='utf8')
