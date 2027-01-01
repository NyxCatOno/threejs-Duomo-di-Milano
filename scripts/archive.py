"""Public Wikimedia Commons inventory. Link to work pages, never assume a licence from category names."""
from pathlib import Path
import json, subprocess, re, sys, time, html
from urllib.parse import urlencode, quote
from collections import deque
import hashlib

cache=Path('tmp/commons')
cache.mkdir(parents=True,exist_ok=True)
refs=Path('references')
agent='DuomoDiMilanoStudy/1.0 (local research; Wikimedia Commons architectural reference review)'
def get(url):
    path=cache/(hashlib.sha256(url.encode()).hexdigest()+'.json')
    if path.exists():return json.loads(path.read_bytes())
    for n in range(3):
        time.sleep(3+n*6)
        try:
            response=subprocess.check_output(['curl','--silent','--show-error','--max-time','30','--compressed','-D','-','-A',agent,url])
            header,body=response.rsplit(b'\r\n\r\n',1)
            if re.search(rb'HTTP/[.0-9]+ 429',header):
                wait=re.search(rb'(?i)retry-after: *(\d+)',header)
                seconds=max(int(wait[1]) if wait else 65,65)
                print('Pausing for the API limit',seconds,flush=True)
                time.sleep(seconds)
                continue
            obj=json.loads(body)
            if 'error' in obj:raise ValueError(str(obj['error'])[:170])
            path.write_bytes(body)
            return obj
        except (ValueError,subprocess.CalledProcessError) as err:
            print('retry',type(err).__name__,str(err)[:136],flush=True)
    raise OSError('Source temporarily unavailable')
def query(**params):
    return get('https://commons.wikimedia.org/w/api.php?'+urlencode(dict(action='query',format='json',**params)))
def members(name):
    params=dict(list='categorymembers',cmtitle='Category:'+name,cmtype='subcat|file',cmlimit=500)
    while True:
        result=query(**params)
        yield from result['query']['categorymembers']
        if 'continue' not in result:break
        params.update(result['continue'])
def save(path,data):
    target=refs/path
    tmp=target.with_suffix('.part')
    tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
    tmp.replace(target)
def inventory():
    roots=['Plans of the Duomo (Milan)','Exterior of the Duomo (Milan)','Interior of the Duomo (Milan)','Duomo (Milan) at night','Baptistery of San Giovanni alle Fonti (Milan)','Duomo di Milano - Stained-glass windows','Sculptures in the Duomo (Milan)','Duomo (Milan) - Roof','Portals of Duomo (Milan)','Duomo (Milan) - Facade','Duomo (Milan) - Apse exterior','Duomo di Milano - Main nave','Duomo di Milano - Pipe organ','Duomo di Milano - Presbytery','Duomo (Milan) - Flanks','Scurolo di san Carlo','Duomo (Milan)']
    todo=deque((n,0) for n in roots)
    seen=set()
    files={}
    failed=[]
    while todo:
        name,depth=todo.popleft()
        if name in seen:continue
        seen.add(name)
        try:
            for row in members(name):
                title=row['title']
                if row['ns']==14:
                    if depth<3 and name!='Duomo (Milan)' and not re.search(r'(?i)historical| in art|music|exhibition| in [0-9]{4}|museum|photographers|people|artwork|public domain|festival|procession|paintings by|paintings of|files by',title):
                        todo.append((title[9:],depth+1))
                    continue
                if row['ns']!=6 or not title.lower().endswith(('.jpg','.jpeg','.webp','.png','.tiff','.tif','.svg')):continue
                item=files.setdefault(row['pageid'],dict(id=row['pageid'],title=title[5:],categories=[]))
                if name not in item['categories']:item['categories'].append(name)
        except (KeyError,OSError):
            failed.append(name)
        previous=refs/'catalogue.json'
        if not previous.exists() or len(files)>=len(json.loads(previous.read_text())['files']):
            save('catalogue.json',dict(categories=sorted(seen),failed=failed,files=list(files.values())))
        print(len(seen),len(files),name,flush=True)
def metadata():
    files=json.loads((refs/'catalogue.json').read_text())['files']
    previous=refs/'images.json'
    items=json.loads(previous.read_text()) if previous.exists() else {}
    files=[i for i in files if str(i['id']) not in items]
    if 'priorities' in sys.argv:
        order=['Gargoyles','Pipe organ','Presbytery','Apse exterior','Roof','Flanks','Facade','night','nave','Scurolo','Floor','Statues','Stained-glass']
        basket=[]
        for term in order:
            basket.extend([i for i in files if any(term in name for name in i['categories']) and i['title'].lower().endswith('.jpg')][:20])
        focus={i['id']:i for i in basket}
        files=list(focus.values())
    if 'sample' in sys.argv:files=files[:50]
    def clean(v):
        return re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>', '',str(v)))).strip()
    for offset in range(0,len(files),50):
        pageids='|'.join(str(i['id']) for i in files[offset:offset+50])
        try:
            data=query(pageids=pageids,prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=330,iiextmetadatafilter='Artist|LicenseShortName|LicenseUrl|DateTimeOriginal|Restrictions')
        except OSError:continue
        for key,page in data.get('query',{}).get('pages',{}).items():
            if not page.get('imageinfo'):continue
            info=page['imageinfo'][0]
            fields={k:clean(v['value']) for k,v in info.get('extmetadata',{}).items()}
            items[key]=dict(w=info['width'],h=info['height'],page=info['descriptionurl'],url=info['url'],thumb=info.get('thumburl',''),**fields)
        save('images.json',items)
        print('Rights information',len(items),flush=True)
if __name__=='__main__':
    if 'metadata' not in sys.argv:inventory()
    metadata()
