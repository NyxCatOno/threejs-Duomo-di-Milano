"""Download selected originals only after checking per-image rights and attribution."""
from archive import refs,agent,save
from urllib.parse import urlsplit
import subprocess,time,json,sys,re
inventory=json.loads((refs/'catalogue.json').read_text())
rights=json.loads((refs/'images.json').read_text())
credits=json.loads((refs/'sources.json').read_text())
known={s['title'] for s in credits}
by_id={str(f['id']):f for f in inventory['files']}
for key in sys.argv[1:]:
    if key not in rights:continue
    v=rights[key]
    # These three file pages explicitly permit derivatives under attribution.
    # Keep the permission local to these reviewed works and their author.
    attribution = (key in {'2149048','2149062','3218059'} and v.get('Artist')=='G.dallorto'
        and v.get('LicenseShortName')=='Attribution' and v['page'].startswith('https://commons.wikimedia.org/wiki/File:'))
    if attribution:
        v={**v,'Artist':"Giovanni Dall'Orto (G.dallorto)",'LicenseUrl':v['page']+'#Licensing'}
    title=by_id[key]['title']
    if title in known:continue
    url=v['url']
    if urlsplit(url).hostname!='upload.wikimedia.org' or not title.lower().endswith(('.jpg','.jpeg')):continue
    if not attribution and not re.fullmatch(r'CC (?:BY|BY-SA) [234]\.0|CC BY-SA 2\.5 it|CC0',v.get('LicenseShortName','')):continue
    if not v.get('Artist') or v.get('Restrictions') or not v.get('LicenseUrl'):continue
    time.sleep(9)
    res=subprocess.run(['curl','-A',agent,'--silent','--show-error','--max-time','45','--max-filesize','50000000','-D','-',url],capture_output=True)
    if res.returncode:continue
    header=res.stdout[:2000]
    if re.search(rb'HTTP/[.0-9]+ 429',header):
        print('Rate limited. Stopping at',key,flush=True)
        break
    start=res.stdout.find(b'\xff\xd8\xff')
    if start<0:continue
    label='W'+key
    (refs/(label+'.jpg')).write_bytes(res.stdout[start:])
    credits.append(dict(file=label,title=title,author=v['Artist'],license=v['LicenseShortName'],terms=v['LicenseUrl'],url=v['page']))
    known.add(title)
    save('sources.json',credits)
    print(label,title,flush=True)
