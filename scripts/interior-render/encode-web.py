"""Create byte-verified, lossless WebP transport assets; preserve source PNGs."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import json
root=Path(__file__).resolve().parents[2]
files=sorted((root/'public/panoramas').glob('targa-type-*-render-v1/*.png'))
def encode(path):
    target=path.with_suffix('.webp')
    with Image.open(path) as src:
        src.save(target,format='WEBP',lossless=True,exact=True,method=4)
        with Image.open(target) as result:
            assert src.size==result.size
            assert src.convert('RGBA').tobytes()==result.convert('RGBA').tobytes(),path
    return path.stat().st_size,target.stat().st_size
with ThreadPoolExecutor(max_workers=4) as pool: sizes=list(pool.map(encode,files))
p=root/'lib/media-variants.json';data=json.loads(p.read_text())
for f in files:
    if f.stem.endswith('-cover'):continue
    original='/'+str(f.relative_to(root/'public'));url=original.removesuffix('.png')+'.webp'
    data['panoramas'][original]={'preview':url,'full':url}
p.write_text(json.dumps(data,indent=2)+'\n')
old=sum(s[0] for s in sizes);new=sum(s[1] for s in sizes)
print(json.dumps({'images':len(sizes),'original_bytes':old,'webp_bytes':new,'reduction_percent':round(100*(1-new/old),1),'pixel_identity':'all passed'}))
