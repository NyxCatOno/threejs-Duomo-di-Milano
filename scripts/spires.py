"""Transcribe only factual identifiers and the marker centres from the public VFD map."""
from pathlib import Path
import json, re, html
from urllib.request import urlopen
cache=Path('tmp/mappa.html')
if not cache.exists():
    cache.parent.mkdir(exist_ok=True)
    cache.write_bytes(urlopen('https://www.duomomilano.it/dona/adotta-una-guglia/',timeout=20).read())
source=cache.read_text()
markers={}
for card in source.split('data-spire-id="G')[1:]:
    match=re.match(r'(\d+)" style="top:(\d+)px;left:(\d+)px',card)
    if not match: continue
    i,y,x=map(int,match.groups())
    title=re.search(r'class="position">G\d+</span>(.*?)</h4>',card)
    link=re.search(r'<a href="(https://www.duomomilano.it/spire/[^"]+)',card)
    markers[i]=[i,x,y,html.unescape(title.group(1)).strip() if title else '',html.unescape(link.group(1)).split('?')[0] if link else '']
assert len(markers)==115 and markers[57][1:3]==[173,921]
data=[markers[i] for i in sorted(markers)]
Path('src/catalogue.ts').write_text('// Factual map markers from the Veneranda Fabbrica. See research/survey.md.\nexport const catalogue:[number,number,number,string,string][]='+'[\n'+',\n'.join(json.dumps(row, ensure_ascii=False) for row in data)+'\n]'+';\n')
print('Locations',len(data),'links',sum(bool(row[4]) for row in data))
