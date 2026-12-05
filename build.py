from pathlib import Path
import base64,json,shutil,hashlib
def load_services():
    items=[]
    for line in Path("src/services.txt").read_text().splitlines():
        if line.startswith("# "):
            group=line[2:]
            continue
        fields=line.split("|")
        assert len(fields)==8,fields
        items.append(dict(zip(("slug","name","intro","heading","process","outputs","question","answer"),fields),group=group))
    descriptions=dict(line.split("|",1) for line in Path("src/descriptions.txt").read_text().splitlines())
    for item in items:
        item["description"]=descriptions[item["slug"]]
    parents={i["slug"]:i for i in items}
    for line in Path("src/specialisms.txt").read_text().splitlines():
        parent,*fields=line.split("|")
        assert len(fields)==5
        parents[parent].setdefault("children",[]).append(dict(zip(("slug","name","intro","process","outputs"),fields)))
    return items
assets={}
for p in Path('assets').rglob('*'):
    if p.is_file():
        assets['/'+p.relative_to('assets').as_posix()]=base64.b64encode(p.read_bytes()).decode()
home=Path('src/home.html').read_text().split('<main id="main">')[1].split('<footer')[0]
home=home.replace('Islamabad','Lahore').replace('Gulberg Greens','Lahore').replace('href="#expertise"','href="/services/"').replace('Explore our expertise','Explore services').replace('<div class="cards" id="cards"></div>','<div class="cards" id="cards"></div><p class="home-directory"><a class="btn" href="/services/">View the service directory</a></p>')
asset_version=hashlib.sha256((''.join(assets[k] for k in sorted(assets))).encode()).hexdigest()[:12]
prefix=dict(SEO_PAGE=json.loads(Path("src/seo-services.json").read_text()),STANDARD=json.loads(Path("src/standard-pages.json").read_text()),STUDIES=json.loads(Path("src/studies.json").read_text()),ASSET_VERSION=asset_version,ASSETS=assets,DEFAULT_SERVICES=load_services(),HOME=home,SEED=json.loads(Path('src/seed.json').read_text()),OWNER_HASH=Path('src/owner-hash.txt').read_text().strip() if Path('src/owner-hash.txt').exists() else '')
bundle='\n'.join('const '+key+'='+json.dumps(value,ensure_ascii=True)+';' for key,value in prefix.items())
sources = [Path('src/' + name).read_text() for name in ('features.mjs','cms.mjs','pages.mjs','assistant.mjs','worker.mjs')]
target=Path('dist/server/index.js')
target.parent.mkdir(exist_ok=True,parents=True)
target.write_text(bundle + '\n' + Path('src/runtime.mjs').read_text() + '\nfunction renderer(state,revision,hidden){\n' + '\n'.join(sources) + '\nreturn worker;\n}\n')
if Path('.openai/hosting.json').is_file():
    Path('dist/.openai').mkdir(exist_ok=True);shutil.copyfile('.openai/hosting.json','dist/.openai/hosting.json')

Path('netlify/public').mkdir(parents=True,exist_ok=True)
