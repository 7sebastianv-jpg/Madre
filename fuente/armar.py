# Arma la app instalable (carpeta de arriba) a partir de fuente/index.html.
import hashlib,pathlib,re
d=pathlib.Path(__file__).parent;o=d.parent;s=(d/'index.html').read_text()
s,k=re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>','''<meta name="theme-color" content="#5a1140">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="iconos/192.png"><link rel="apple-touch-icon" href="iconos/192.png">
<style>@font-face{font-family:Outfit;src:url(letra.woff2) format("woff2");font-weight:100 900;font-display:swap}</style>
<script src="almacen.js"></script>''',s);assert k==1
s=re.sub(r'<meta name="claude:search"[^>]*>\n','',s)
(o/'index.html').write_text(s)
h=hashlib.sha256()
for f in['index.html','almacen.js','manifest.webmanifest','letra.woff2','iconos/192.png','iconos/512.png']:h.update((o/f).read_bytes())
(o/'sw.js').write_text((d/'sw.src.js').read_text().replace('__V__',h.hexdigest()[:10]))
