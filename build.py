import concurrent.futures,urllib.request,pathlib,shutil,base64
p=pathlib.Path('public')
p.mkdir(exist_ok=True)
for f in ['index.html','app.js','manifest.webmanifest','sw.js','data.js','catalog.js']:
 if pathlib.Path(f).exists():shutil.copy(f,p)
if pathlib.Path('icon.txt').exists():(p/'iron-amen-cross.png').write_bytes(base64.b64decode(open('icon.txt').read()))
def fetch(item):
 i,name=item
 for j in range(2):
  path=p/f'{i}-{j}.jpg'
  if path.exists():continue
  for attempt in range(3):
   try:
    data=urllib.request.urlopen(f'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/{name}/{j}.jpg',timeout=12).read()
    assert data.startswith(b'\xff\xd8')
    path.write_bytes(data)
    break
   except Exception as e:print(name,e,flush=True)
with concurrent.futures.ThreadPoolExecutor(8) as pool:list(pool.map(fetch,enumerate(open('ids').read().splitlines())))
expected = [p/f'{i}-{j}.jpg' for i, _ in enumerate(open('ids')) for j in range(2)]
missing = [str(f) for f in expected if not f.is_file()]
if missing:
 raise SystemExit('Missing exercise photos: ' + ', '.join(missing))
