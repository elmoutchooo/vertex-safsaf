"""Extract numbered entrance positions from the architect's PDF, without inferred numbering.
Usage: python scripts/extract-targa-plan.py '/path/to/RESIDENCE TARGA final_M(6).pdf'
Requires PyMuPDF and Pillow. Source PDF remains in the owner's document storage.
"""
import sys,json,hashlib,collections
from pathlib import Path
import fitz
from PIL import Image
source=Path(sys.argv[1]); doc=fitz.open(source)
colors={255:'A',8388736:'B',16711680:'C',11013890:'D',8421631:'E',16743437:'F'}
# The colours identify the six explicitly named blocks in the source drawing.
clip=fitz.Rect(330,330,2180,1730)
config=[('RDC',1,'DUP',86),('MEZZANINE',2,None,0),('R+1',3,'A1',90),('R+2',4,'A2',90)]
result={'sourceFile':source.name,'sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'referenceDate':'21-07-2026','floors':{}}
Path('public/plans').mkdir(exist_ok=True)
for floor,index,prefix,count in config:
 page=doc[index];pins={};original=[]
 for b in page.get_text('dict')['blocks']:
  for l in b.get('lines',[]):
   for s in l['spans']:
    label=s['text'].strip()
    if prefix and s['color'] in colors and label.isdigit() and fitz.Rect(s['bbox']).intersects(clip):
     box=fitz.Rect(s['bbox']);number=f'{prefix}-{colors[s["color"]]}-{int(label):02}'
     if number in pins:raise ValueError('Duplicate '+number)
     pins[number]=[round((box.x0+box.x1)/2-clip.x0,3),round((box.y0+box.y1)/2-clip.y0,3)]
     original.append({'number':number,'page':index+1,'bbox':list(box),'text':label,'color':s['color']})
 assert len(pins)==count,(floor,len(pins))
 pix=page.get_pixmap(matrix=fitz.Matrix(3200/clip.width,3200/clip.width),clip=clip,alpha=False)
 filename=f'targa-{index+1}-architect-plan.webp'
 Image.frombytes('RGB',[pix.width,pix.height],pix.samples).save('public/plans/'+filename,'WEBP',quality=88,method=6)
 result['floors'][floor]={'page':index+1,'image':'/plans/'+filename,'width':clip.width,'height':clip.height,'pins':pins,'sourceLabels':original}
 print(floor,len(pins),'markers,',Path('public/plans/'+filename).stat().st_size,'bytes')
Path('lib/targa-plan-reference.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
print('Total numbered units',sum(len(f['pins'])for f in result['floors'].values()))
