"""Regenerate the Pages entry point and invalidate stale offline assets."""
import hashlib
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parent
def update(target, text):
    if '--check' in sys.argv:
        if target.read_text(encoding='utf8') != text:
            raise SystemExit('Run python build_demo.py to update ' + target.name)
    else:
        target.write_text(text, encoding='utf8', newline='\n')

html = (root / 'public/index.html').read_text(encoding='utf-8-sig')
html = html.replace('<html lang="en-GB">', '<html lang="en-GB" data-demo>')
html = re.sub(r'(src|href)="([a-z]+\.(?:js|css|svg))"', r'\1="public/\2"', html)
html = html.replace('</head>', '''<meta name="theme-color" content="#0c6453">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="public/icons/apple-touch-icon.png">
<link rel="stylesheet" href="public/install.css">
<script src="public/install.js" defer></script>
</head>''')
html = html.replace('</main>', '<button id="install" type="button">Install ClearCue</button>\n</main>')
update(root / 'index.html', html)

worker = root / 'sw.js'
if worker.exists():
    base = worker.read_text(encoding='utf8')
    marker = r"const CACHE_VERSION = '[a-zA-Z0-9_-]+';"
    template = re.sub(marker, 'CACHE_PLACEHOLDER', base)
    assert 'CACHE_PLACEHOLDER' in template
    digest = hashlib.sha256((html + template).encode())
    for asset in [root / 'manifest.webmanifest', *sorted((root/'public').rglob('*'), key=lambda path: path.relative_to(root).as_posix())]:
        if asset.is_file():
            digest.update(asset.relative_to(root).as_posix().encode())
            data = asset.read_bytes()
            if asset.suffix in {'.css','.js','.mjs','.html','.svg','.webmanifest','.md','.txt'}:
                data = data.replace(b'\r\n', b'\n')
            digest.update(data)
    version = digest.hexdigest()[:16]
    update(worker, template.replace('CACHE_PLACEHOLDER', f"const CACHE_VERSION = '{version}';"))
