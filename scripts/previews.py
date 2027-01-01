"""Fetch licensed public thumbnails only. Resume safely with a local cache."""
from archive import refs,agent,save
import json,sys,subprocess,time,re
from pathlib import Path
from urllib.parse import urlsplit

def run():
    out=refs/'study'
    out.mkdir(exist_ok=True)
    existing={p.stem for p in out.glob('*.jpg')}
    source=json.loads((refs/'catalogue.json').read_text())
    rights=json.loads((refs/'images.json').read_text())
    accepted={'CC0','CC BY 4.0','CC BY 3.0','CC BY 2.0','CC BY-SA 4.0','CC BY-SA 3.0','CC BY-SA 2.0'}
    limit=int(sys.argv[1]) if len(sys.argv)>1 else len(rights)
    candidates=[]
    for record in source['files']:
        key=str(record['id'])
        v=rights.get(key,{})
        if key in existing or not record['title'].lower().endswith(('.jpg','.jpeg')):continue
        if not v.get('Artist') or v.get('LicenseShortName') not in accepted or v.get('Restrictions'):continue
        if not v.get('LicenseUrl','').startswith(('https://creativecommons.org/','http://creativecommons.org/')):continue
        url=v.get('thumb','')
        if urlsplit(url).hostname not in ('upload.wikimedia.org','thumb.wikimedia.org'):continue
        candidates.append((key,url))
    count=0
    failures=0
    for key,url in candidates:
        if count>=limit:break
        time.sleep(.7)
        raw=subprocess.run(['curl','--silent','--show-error','--max-time','24','--compressed','-D','-','-A',agent,url],capture_output=True)
        if raw.returncode:continue
        if re.search(rb'HTTP/[.0-9]+ 429',raw.stdout[:2400]):
            print('Server rate limit. Pause and resume after the indicated interval.')
            break
        start=raw.stdout.find(b'\xff\xd8\xff')
        if start<0:
            print('No JPEG',key,raw.stdout[:32])
            failures+=1
            if failures>5:break
            continue
        (out/(key+'.jpg')).write_bytes(raw.stdout[start:])
        existing.add(key)
        save('previews.json',sorted(existing))
        count+=1
        if count%10==0:print('Previews',len(existing),flush=True)
    print('Local previews',len(existing),'eligible before this pass',len(candidates))
if __name__=='__main__':run()
