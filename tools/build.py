"""Turn Prototype.dc.html into a standalone index.html (no claude.ai runtime needed).
Usage: python3 build.py <Prototype.dc.html> <out_dir>"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
src_path, out_dir = sys.argv[1], sys.argv[2]
out_name = sys.argv[3] if len(sys.argv) > 3 else 'index.html'
PAGES = {'Prototype.dc.html': 'index.html', 'PrototypeOld.dc.html': 'old.html'}
s = open(src_path, encoding='utf-8').read()

title = re.search(r'<title>(.*?)</title>', s, re.S).group(1).strip()
xdc = re.search(r'<x-dc>(.*)</x-dc>', s, re.S).group(1)
helmet = re.search(r'<helmet>(.*?)</helmet>', xdc, re.S).group(1)
body_tpl = xdc.replace(re.search(r'<helmet>.*?</helmet>', xdc, re.S).group(0), '', 1).strip()
logic = re.search(r'<script type="text/x-dc" data-dc-script[^>]*>(.*?)</script>', s, re.S).group(1)
for k, v in PAGES.items():
    body_tpl = body_tpl.replace('href="' + k + '"', 'href="' + v + '"')
body_tpl = body_tpl.replace('href="index.html" data-go="calc"', 'href="index.html#calc"')
lang = re.search(r'<html[^>]*lang="([^"]+)"', s).group(1)

runtime = open(os.path.join(HERE, 'runtime.js'), encoding='utf-8').read()
morphdom = open(os.path.join(HERE, '..', 'vendor', 'package', 'dist', 'morphdom-umd.min.js'), encoding='utf-8').read()

for bad in ('</script', '</template'):
    assert bad not in body_tpl.lower() or bad == '</template' and '<template' in body_tpl.lower(), bad

html = f'''<!doctype html>
<html lang="{lang}" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#FFFFFF">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="التمويل العقاري">
<title>{title}</title>
{helmet.strip()}
<style>#app{{min-height:100vh;min-height:100dvh}}</style>
</head>
<body>
<template id="dc-template">
{body_tpl}
</template>
<div id="app"></div>
<script>
{morphdom}
</script>
<script>
{runtime}
</script>
<script>
{logic.strip()}
window.mountDC(Component, {{}});
</script>
</body>
</html>
'''
os.makedirs(out_dir, exist_ok=True)
open(os.path.join(out_dir, out_name), 'w', encoding='utf-8').write(html)
print('wrote', os.path.join(out_dir, out_name), len(html))
