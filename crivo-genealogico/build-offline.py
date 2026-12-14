#!/usr/bin/env python3
"""Build an offline HTML from the reviewed static Crivo sources; never embeds GEDCOM data."""
from pathlib import Path
import argparse, base64, hashlib
p=Path(__file__).resolve().parent
def digest(s): return "'sha256-"+base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()+"'"
def build(out):
    h=(p/'index.html').read_text(encoding='utf-8')
    style=(p/'style.css').read_text(encoding='utf-8')
    engine=(p/'engine.js').read_text(encoding='utf-8')
    app=(p/'app.js').read_text(encoding='utf-8')
    logo='data:image/svg+xml;base64,'+base64.b64encode((p/'crivo-logo.svg').read_bytes()).decode()
    h=h.replace("script-src 'self'; style-src 'self';",f"script-src {digest(engine)} {digest(app)}; style-src {digest(style)};")
    h=h.replace('<link rel="stylesheet" href="style.css">','<style>'+style+'</style>').replace('<script src="engine.js?v=6"></script><script src="app.js?v=6"></script>','<script>'+engine+'</script><script>'+app+'</script>')
    h=h.replace('href="crivo-logo.svg"','href="'+logo+'"').replace('src="crivo-logo.svg"','src="'+logo+'"').replace('href="../" class="nta"','href="https://jsinatro.github.io/nta/" class="nta"')
    out.write_text(h,encoding='utf-8')
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('output',type=Path);args=parser.parse_args();build(args.output)
