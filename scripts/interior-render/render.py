import bpy, math, json, os, sys
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
typeid=int(args[0]) if args else 2
root=os.path.dirname(os.path.abspath(__file__))
data=json.load(open(os.path.join(root,f'type-{typeid}.json')))
out=os.path.abspath(os.path.join(root,'../../public/panoramas',f'targa-type-{typeid}-render-v2'))
os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=8 if os.getenv("DRAFT") else 16;scene.cycles.use_denoising=True;scene.cycles.max_bounces=8;scene.cycles.diffuse_bounces=4
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.75,.82,1,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.35
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-.6
materials={}
def material(c,transparent=False):
 key=c+str(transparent)
 if key in materials:return materials[key]
 m=bpy.data.materials.new(key);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
 rgb=tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4));p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=.6
 if transparent:p.inputs['Transmission Weight'].default_value=1;p.inputs['Roughness'].default_value=.08;p.inputs['IOR'].default_value=1.45
 elif c=='aa8650':p.inputs['Metallic'].default_value=.8;p.inputs['Roughness'].default_value=.27
 elif c=='242525':p.inputs['Roughness'].default_value=.2
 else:
  tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=140 if c in ['dfd4bf','67735a','3d6671','faf7ed'] else 4;tex.inputs['Detail'].default_value=3
  bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.18;bump.inputs['Distance'].default_value=.015 if c=='73503a' else .005;l.new(tex.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],p.inputs['Normal'])
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=tuple(v*.72 for v in rgb)+(1,);ramp.color_ramp.elements[1].color=(*rgb,1);l.new(tex.outputs['Fac'],ramp.inputs['Fac']);l.new(ramp.outputs['Color'],p.inputs['Base Color'])
  if c=='73503a':
   coord=n.new('ShaderNodeTexCoord');mapping=n.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY';mapping.inputs[1].default_value=(4,4,.15);l.new(coord.outputs['Generated'],mapping.inputs[0]);l.new(mapping.outputs[0],tex.inputs['Vector']);p.inputs['Roughness'].default_value=.38
 materials[key]=m;return m
for object_index,a in enumerate(data['objects']):
 p=a['params'];c=a['color'];pos=(a['x'],a['y'],a['z'])
 if a['kind']=='BoxGeometry':
  dims=(p['width']+.24,p['depth']+.24,p['height']) if (c=='eee7dc' and a['z']>2.7) or (c=='cabca5' and a['z']<0) else (p['width'],p['depth'],p['height']);bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
  if min(dims)>.06 and c not in ['eee7dc','aaa38d']:
   mod=o.modifiers.new('Soft edges','BEVEL');mod.width=min(.045 if c in ['dfd4bf','faf7ed','3d6671','67735a'] else .012,min(dims)*.18);mod.segments=4;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 else:
  bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=p['radiusTop'],depth=p['height'],location=pos);o=bpy.context.object
  bevel=o.modifiers.new('Soft edges','BEVEL');bevel.width=.015;bevel.segments=3
  for face in o.data.polygons:face.use_smooth=True
 o.name=f'Plan_{object_index}'
 o.data.materials.append(material(c,a.get('transparent',False)))
# Union intersecting shell volumes to remove coplanar faces and light leaks.
shell=[o for o in scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0].name=='eee7dcFalse']
if shell:
 base=shell[0];bpy.context.view_layer.objects.active=base
 for other in shell[1:]:
  modifier=base.modifiers.new('Continuous shell','BOOLEAN');modifier.operation='UNION';modifier.solver='EXACT';modifier.object=other
  bpy.ops.object.modifier_apply(modifier=modifier.name);bpy.data.objects.remove(other,do_unlink=True)

# Join overlapping slab footprints into one continuous floor.
floors=[o for o in scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0].name=='cabca5False' and o.location.z<0]
if floors:
 base=floors[0];bpy.context.view_layer.objects.active=base
 for other in floors[1:]:
  mod=base.modifiers.new('Continuous floor','BOOLEAN');mod.operation='UNION';mod.solver='EXACT';mod.object=other;bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(other,do_unlink=True)
# Union the sofa arms/back/base so no coincident upholstery faces remain.
sx,sy=(.5,1.6) if typeid==1 else (2.2,1.3)
parts=[o for o in scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0].name=='dfd4bfFalse' and abs(o.location.x-sx)<.4 and abs(o.location.y-sy)<1.3 and o.location.z<1]
if parts:
 base=parts[0];bpy.context.view_layer.objects.active=base
 for other in parts[1:]:
  mod=base.modifiers.new('Seamless upholstery','BOOLEAN');mod.operation='UNION';mod.solver='EXACT';mod.object=other;bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(other,do_unlink=True)

# Architectural lighting with soft shadows and indirect light.
def area(name,pos,target,power,size,color=(1,.88,.72)):
 b=bpy.data.lights.new(name,'AREA');b.energy=power;b.shape='DISK';b.size=size;b.color=color;o=bpy.data.objects.new(name,b);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
centres=[(1.5,1.8),(1.5,4.8),(2.7,7.3),(4.7,1.6),(5.8,5.4),(3.6,5.8),(5.8,7.9)] if typeid==1 else [(1.3,1.7),(.8,3.4),(.2,5.7),(.2,7.9),(2.2,6.5)]
for i,(x,y) in enumerate(centres):
 area('Ceiling soft light',(x,y,2.62),(x,y,0),45 if i<5 else 30,.85)
 bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.095,depth=.025,location=(x,y,2.68));fixture=bpy.context.object;lm=bpy.data.materials.get('Fixture')
 if not lm:
  lm=bpy.data.materials.new('Fixture');lm.use_nodes=True;p=lm.node_tree.nodes.get('Principled BSDF');p.inputs['Emission Color'].default_value=(1,.79,.48,1);p.inputs['Emission Strength'].default_value=4
 fixture.data.materials.append(lm)
area('Daylight',(1.5,-2,2.4),(1.5,3,1),650,4,(.88,.94,1))
if typeid==1:area('Bedroom daylight',(4.7,-2,2.3),(4.7,2,1),400,3,(.9,.95,1))
else:area('Side daylight',(-1.9,3.5,2.3),(-.3,5,1),250,2,(.9,.95,1))
# Ground outside remains neutral, with simple planters instead of an invented neighbourhood.
for x,y in ([(-.5,-1.5),(6.5,-1.5)] if typeid==1 else [(-.5,-1.6),(3.1,-1.6)]):
 bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.23,depth=.45,location=(x,y,.22));bpy.context.object.data.materials.append(material('cabca5'))
 for i in range(6):
  angle=i*math.tau/6;bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=.18,location=(x+math.cos(angle)*.15,y+math.sin(angle)*.15,.62+i*.05));o=bpy.context.object;o.scale=(.5,.5,2);o.data.materials.append(material('67735a'))

# Close the wall piers between glazing and the adjoining walls.
for x,y,w,d in ([(.1,0,.2,.12),(2.975,0,.35,.12),(3.25,0,.2,.12),(6.05,0,.2,.12)] if typeid==1 else [(.0375,0,.075,.12),(2.6625,0,.175,.12)]):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,1.35));o=bpy.context.object;o.dimensions=(w,d,2.7);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material('eee7dc'))

# Detailed furnishing layer: joinery, textiles and functional furniture.
def cube(name,loc,dims,col,bevel=.008):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material(col))
 if bevel:
  b=o.modifiers.new('Crafted edges','BEVEL');b.width=min(bevel,min(dims)/3);b.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return o
def cylinder(name,loc,r,h,col):
 bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=h,location=loc);o=bpy.context.object;o.name=name;o.data.materials.append(material(col));b=o.modifiers.new('Edge','BEVEL');b.width=.005;b.segments=3
 for f in o.data.polygons:f.use_smooth=True
 return o
# A folded linen curtain on each side of the south glazing.
for cx,width in ([(1.5,2.6),(4.65,2.6)] if typeid==1 else [(1.325,2.5)]):
 for side in [-1,1]:
  verts=[];faces=[];start=cx+side*(width/2-.12)-.17
  for k in range(49):
   x=start+k*.34/48;y=.13+math.sin(k/48*math.pi*12)*.035
   verts.extend([(x,y,.05),(x,y,2.4)])
   if k:faces.append((2*k-2,2*k,2*k+1,2*k-1))
  mesh=bpy.data.meshes.new('Linen folds');mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new('Linen curtains',mesh);scene.collection.objects.link(o);o.data.materials.append(material('dfd4bf'))
  for f in mesh.polygons:f.use_smooth=True
# Kitchen cabinet fronts with narrow joints, brushed brass handles, stone backsplash.
kx,ky,kw=(3.1,8.02,2.1) if typeid==1 else (.7,3.76,1.3)
cube('Stone backsplash',(kx,ky+.26,1.38),(kw,.018,.85),'cabca5')
count=4 if typeid==1 else 3
for i in range(count):
 xx=kx-kw/2+(i+.5)*kw/count
 cube('Base cabinet front',(xx,ky-.308,.47),(kw/count-.014,.028,.79),'73503a')
 cube('Cabinet pull',(xx,ky-.334,.8),(.18,.018,.016),'aa8650')
 cube('Upper cabinet front',(xx,ky-.188,1.98),(kw/count-.013,.025,.69),'73503a')
 cube('Upper cabinet pull',(xx,ky-.209,1.69),(.16,.018,.013),'aa8650')
# A compact inset sink and a bent brass spout.
cylinder('Sink recess',(kx-.4,ky-.03,.966),.145,.009,'242525')
bpy.ops.mesh.primitive_torus_add(major_radius=.148,minor_radius=.012,major_segments=48,minor_segments=12,location=(kx-.4,ky-.03,.974));bpy.context.object.data.materials.append(material('aa8650'))
spout=cylinder('Tap spout',(kx-.4,ky-.095,1.245),.018,.13,'aa8650');spout.rotation_euler.x=math.pi/2
# Cooktop burners and a stoneware vase.
for dx in [-.14,.14]:
 for dy in [-.10,.10]:cylinder('Induction zone',(kx+.25+dx,ky-.1+dy,.976),.075,.003,'444444')
cylinder('Ceramic utensil holder',(kx-.48,ky+.05,1.07),.065,.23,'cabca5')
for dx in [-.025,.015,.035]:cylinder('Wood utensil',(kx-.48+dx,ky+.05,1.23),.009,.3,'73503a')
# Slatted oak TV wall and slim border around the display.
tx,ty=(2.94,1.6) if typeid==1 else (.065,1.35)
for i in range(22):cube('Oak wall slat',(tx,ty-.95+i*.09,1.2),(.035,.032,2.38),'73503a',.003)
# Abstract art above the sofa, built from actual geometry, not a fabricated photograph.
ax,ay=(.085,1.6) if typeid==1 else (2.64,1.3)
cube('Art frame',(ax,ay,1.77),(.045,1.45,.76),'aa8650')
front=ax+(.028 if typeid==1 else -.028)
cube('Canvas',(front,ay,1.77),(.014,1.41,.72),'cabca5',0)
for dy,z,w,h,col in [(-.3,1.77,.31,.51,'73503a'),(.04,1.89,.29,.22,'dfd4bf'),(.34,1.68,.3,.35,'67735a')]:cube('Abstract composition',(front+(.012 if typeid==1 else -.012),ay+dy,z),(.01,w,h),col,.003)
# Books and bowl on the coffee table.
cx,cy=(1.6,1.5) if typeid==1 else (1.15,1.3)
for i,col in enumerate(['cabca5','eee7dc']):cube('Coffee table book',(cx-.055,cy,.49+i*.024),(.23,.17,.022),col,.002)
cylinder('Decorative bowl',(cx+.13,cy+.1,.49),.085,.045,'aa8650')
# Dining chairs: legs and backs for the existing seats.
if typeid==1:
 for yy in [4.25,5.25]:
  for xx in [.25,1.65]:
   for dx in [-.15,.15]:
    for dy in [-.15,.15]:cube('Chair leg',(xx+dx,yy+dy,.23),(.032,.032,.43),'73503a')
   cube('Upholstered chair back',(xx+(-.18 if xx<1 else .18),yy,.7),(.085,.43,.48),'dfd4bf',.04)
 for yy in [4.2,5.4]:cube('Dining table pedestal',(.95,yy,.37),(.4,.09,.71),'73503a')
# Guardrails along the exposed side edges of the narrow Type 2 balconies.
if typeid==2:
 for rx,y0,y1 in [(-1.1,0,3),(0,-1.6,0),(2.65,-1.6,0)]:
  cube('Balcony handrail',(rx,(y0+y1)/2,1.0),(.035,y1-y0,.035),'aa8650')
  for i in range(int((y1-y0)/.22)+1):cube('Balcony baluster',(rx,y0+i*.22,.5),(.02,.02,1),'aa8650',.003)
# Bed upholstery seam and a folded throw.
for bx,by in ([(5.05,1.65),(6.3,5.35)] if typeid==1 else [(-.02,5.65)]):
 hs=1 if typeid==1 else -1
 for i in range(7):cube('Headboard channel',(bx+hs*1.107,by-.72+i*.24,.9),(.012,.012,1.13),'cabca5',.003)
 cube('Folded textured throw',(bx-hs*.55,by,.665),(.52,1.43,.06),'67735a',.025)

# Bathroom fittings with a visible basin and WC seat rather than solid proxy blocks.
for bx,by,bw,bd in ([(3.625,5.7,1.25,2.2),(5.9,7.95,3,1.3)] if typeid==1 else [(.225,7.95,2.65,1.3)]):
 cylinder('Basin dark recess',(bx+bw/2-.25,by-.2,.923),.12,.008,'242525')
 bpy.ops.mesh.primitive_torus_add(major_radius=.13,minor_radius=.022,major_segments=64,minor_segments=16,location=(bx+bw/2-.25,by-.2,.93));bpy.context.object.data.materials.append(material('faf7ed'))
 cylinder('Basin tap',(bx+bw/2-.09,by-.2,1.03),.012,.27,'aa8650')
 wx,wy=(3.3,5.65) if typeid==1 and bw<2 else (bx+.12,by+.22)
 cylinder('WC inset',(wx,wy,.49),.145,.025,'242525')
 bpy.ops.mesh.primitive_torus_add(major_radius=.155,minor_radius=.038,major_segments=64,minor_segments=16,location=(wx,wy,.51));bpy.context.object.scale=(1,1.15,.5);bpy.context.object.data.materials.append(material('faf7ed'))
# Continuous fabric drapes across the mattress, gently folded at the foot.
for bx,by in ([(5.05,1.65),(6.3,5.35)] if typeid==1 else [(-.02,5.65)]):
 verts=[];faces=[]
 for ix in range(41):
  for iy in range(31):
   x=bx-1+ix*.05;y=by-.74+iy*1.48/30;z=.634+.009*math.sin(ix*.8+iy*.5)+.006*math.sin(iy*.9)
   verts.append((x,y,z))
   if ix and iy:
    n=ix*31+iy;faces.append((n-32,n-31,n,n-1))
 mesh=bpy.data.meshes.new('Duvet textile');mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new('Duvet textile',mesh);scene.collection.objects.link(o);o.data.materials.append(material('faf7ed'))
 for f in mesh.polygons:f.use_smooth=True
exec(compile(open(os.path.join(root,'luxury.py')).read(), 'luxury.py', 'exec'))
cam=bpy.data.cameras.new('Interior camera');obj=bpy.data.objects.new('Interior camera',cam);scene.collection.objects.link(obj);scene.camera=obj
names=['terrasse','salon','cuisine','chambre','salle-de-bain'] if typeid==1 else ['salon','cuisine','chambre','salle-de-bain','terrasse-salon','terrasse-chambre']
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(root,f'type-{typeid}.blend'))
only=args[1] if len(args)>1 else None
for i,p in enumerate(data['stops']):
 name=names[i]
 if only and name!=only:continue
 # Positions stay in the circulation area; opening direction reveals the furnished room.
 views1={'salon':(2.05,2.95,.6,1.15),'cuisine':(1.45,6.8,3.1,8.0),'chambre':(3.65,2.85,5.2,1.4),'salle-de-bain':(3.38,4.95,3.67,6.0)}
 views2={'terrasse-chambre':(-.55,1.2,-.55,3.0),'salon':(1.1,2.2,2.1,.7),'cuisine':(1.9,2.95,.7,3.7),'chambre':(1.05,4.5,-.2,5.75),'salle-de-bain':(.55,7.57,-.1,8.2)}
 v=(views1 if typeid==1 else views2).get(name,(p['x'],p['y'],p['x']-math.sin(p['yaw']),p['y']+math.cos(p['yaw'])))
 obj.location=(v[0],v[1],1.5);target=Vector((v[2],v[3],1.5));obj.rotation_euler=(target-obj.location).to_track_quat('-Z','Y').to_euler()
 cam.type='PANO';cam.panorama_type='EQUIRECTANGULAR';scene.render.resolution_x=1024 if os.getenv("DRAFT") else 4096;scene.render.resolution_y=512 if os.getenv("DRAFT") else 2048;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True)
 cam.type='PERSP';cam.lens=16;obj.rotation_euler=(Vector((v[2],v[3],.92))-obj.location).to_track_quat('-Z','Y').to_euler();scene.render.resolution_x=900;scene.render.resolution_y=600;scene.render.filepath=os.path.join(out,name+'-cover.png');bpy.ops.render.render(write_still=True)
 print('DONE',typeid,name,flush=True)
