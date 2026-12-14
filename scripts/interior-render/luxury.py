"""Editable luxury furnishing layer. Runs in render.py's Blender context."""
import random
random.seed(42)
scene.cycles.samples=12 if os.getenv('DRAFT') else 24
scene.cycles.adaptive_threshold=.04
scene.cycles.max_bounces=6
scene.cycles.diffuse_bounces=2
scene.cycles.glossy_bounces=2
scene.cycles.transmission_bounces=4
scene.render.threads=int(os.getenv('RENDER_THREADS','8'))
scene.view_settings.exposure=-.95

def pbr(name,colors,scale,stretch=(1,1,1),rough=.45,bump=.0006,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
 p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 co=n.new('ShaderNodeTexCoord');v=n.new('ShaderNodeVectorMath');v.operation='MULTIPLY';v.inputs[1].default_value=stretch;l.new(co.outputs['Object'],v.inputs[0])
 no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=scale;no.inputs['Detail'].default_value=5;no.inputs['Roughness'].default_value=.7;l.new(v.outputs[0],no.inputs['Vector'])
 ramp=n.new('ShaderNodeValToRGB')
 for el,c in zip(ramp.color_ramp.elements,colors):el.color=(*c,1)
 l.new(no.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs['Color'],p.inputs['Base Color'])
 b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.28;b.inputs['Distance'].default_value=bump;l.new(no.outputs['Fac'],b.inputs['Height']);l.new(b.outputs[0],p.inputs['Normal'])
 return m
stone=pbr('Honed vein-cut travertine',[(.22,.15,.09),(.48,.37,.25)],7,(1,1,8),.55,.001)
wood=pbr('Bookmatched walnut',[(.014,.006,.003),(.105,.036,.012)],4,(8,8,.28),.46,.0007)
ivory=pbr('Ivory boucle',[(.57,.49,.38),(.86,.79,.66)],250,(1,1,1),.9,.0012)
cognac=pbr('Cognac velvet',[(.10,.026,.008),(.27,.092,.026)],180,(1,1,1),.88,.0004)
taupe=pbr('Taupe velvet',[(.16,.11,.072),(.36,.27,.18)],180,(1,1,1),.87,.0004)
linen=pbr('Fine ivory linen',[(.66,.60,.49),(.91,.86,.75)],320,(1,1,1),.95,.00045)
bronze=pbr('Brushed dark bronze',[(.16,.083,.025),(.37,.22,.09)],280,(1,1,.03),.32,.0001,.85)
rug=pbr('Wool silk pile',[(.36,.28,.18),(.72,.61,.44)],160,(1,1,1),1,.002)
mirror=pbr('Silver mirror',[(.85,.85,.85),(.85,.85,.85)],1,rough=.015,metal=1)
porcelain=pbr('Glazed porcelain',[(.84,.84,.80),(.92,.92,.88)],1,rough=.17,bump=0)
def assign(o,m):o.data.materials.clear();o.data.materials.append(m);return o
def block(name,loc,dims,m,r=.015):return assign(cube(name,loc,dims,'eee7dc',r),m)
def rounded(name,loc,dims,m,r=.1):
 o=block(name,loc,dims,m,0);b=o.modifiers.new('Upholstery radius','BEVEL');b.width=min(r,min(dims)*.48);b.segments=8
 o.modifiers.new('Surface normals','WEIGHTED_NORMAL')
 for f in o.data.polygons:f.use_smooth=True
 return o
def ellipsoid(name,loc,dims,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=1,location=loc);o=bpy.context.object;o.name=name;o.scale=tuple(v/2 for v in dims);assign(o,m)
 for f in o.data.polygons:f.use_smooth=True
 return o
def remove(o):bpy.data.objects.remove(o,do_unlink=True)
def glow(name,loc,dims,strength=5):
 m=bpy.data.materials.get('Warm concealed LED')
 if not m:
  m=bpy.data.materials.new('Warm concealed LED');m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(1,.68,.32,1);p.inputs['Emission Color'].default_value=(1,.65,.28,1);p.inputs['Emission Strength'].default_value=strength
 return block(name,loc,dims,m,.001)

# Physically shared materials across all room views.
for o in list(scene.objects):
 if o.type!='MESH' or not o.data.materials:continue
 old=o.data.materials[0].name
 if old=='73503aFalse':assign(o,wood)
 elif old=='cabca5False':assign(o,stone)
 elif old=='aa8650False':assign(o,bronze)
 elif old=='dfd4bfFalse':assign(o,ivory)
 elif old in ('67735aFalse','3d6671False') and o.location.y>0:assign(o,cognac)
 elif old=='faf7edFalse':assign(o,linen if o.location.z<.8 else porcelain)
 # Remove visually heavy 65cm tile-grid proxy strips.
 if o.name.startswith('Plan_') and .001<o.location.z<.006:remove(o);continue
 if o.name.startswith(('Art frame','Canvas','Abstract composition','Coffee table book','Decorative bowl')):remove(o)

# Sculptural sofa, respecting the existing footprint and circulation.
sx,sy=(.5,1.6) if typeid==1 else (2.2,1.3)
direction=1 if typeid==1 else -1
for o in list(scene.objects):
 if o.type=='MESH' and o.name.startswith('Plan_') and abs(o.location.x-sx)<.5 and abs(o.location.y-sy)<1.3 and .18<o.location.z<1.05:remove(o)
rounded('Sofa upholstered plinth',(sx,sy,.23),(.86,2.3,.38),ivory,.18)
rounded('Continuous seat',(sx+direction*.045,sy,.47),(.76,2.08,.27),ivory,.13)
rounded('Sculptural sofa back',(sx-direction*.31,sy,.69),(.27,2.22,.60),ivory,.13)
for dy in [-1.03,1.03]:rounded('Rounded sofa arm',(sx+direction*.025,sy+dy,.56),(.86,.31,.62),ivory,.15)
for j,dy in enumerate([-.66,0,.65]):
 o=rounded('Tailored velvet cushion',(sx-direction*.12,sy+dy,.80),(.22,.52,.46),cognac if j!=1 else taupe,.1);o.rotation_euler.y=-direction*.20;o.rotation_euler.x=(j-1)*.09

# Travertine and walnut wall with recessed bronze light reveals.
def wall_panels(x,cy,length,face):
 count=max(3,int(length/.48));step=length/count
 for j in range(count):
  yy=cy-length/2+(j+.5)*step
  block('Full height feature panel',(x,yy,1.34),(.045,step-.014,2.62),stone if j%3!=1 else wood,.004)
  if j%2==0:
   block('Bronze reveal',(x+face*.027,yy-step/2+.012,1.34),(.012,.018,2.58),bronze,.002)
   glow('Vertical indirect line',(x+face*.034,yy-step/2+.026,1.34),(.006,.007,2.52))
wall_panels(.092 if typeid==1 else 2.625,sy,2.85,direction)
# Refined TV console and stone panel behind screen.
tx,ty=(2.94,1.6) if typeid==1 else (.065,1.35)
for o in list(scene.objects):
 if o.name.startswith('Oak wall slat'):remove(o)
block('TV stone backplate',(tx,ty,1.42),(.03,1.85,2.42),stone,.006)
for yy in [ty-1,ty+1]:block('TV walnut border',(tx,yy,1.35),(.055,.15,2.60),wood,.006)
glow('TV concealed console light',(tx-direction*.13,ty,.17),(.01,1.7,.008))

# Two oval nesting tables instead of primitive cylinder.
cx,cy=(1.6,1.5) if typeid==1 else (1.15,1.3)
for o in list(scene.objects):
 if o.type=='MESH' and o.name.startswith('Plan_') and abs(o.location.x-cx)<.01 and abs(o.location.y-cy)<.01 and .1<o.location.z<.5:remove(o)
rounded('Oval stone coffee table',(cx,cy-.14,.25),(.62,.91,.40),stone,.19)
smoke=pbr('Smoked bronze tabletop',[(.045,.029,.016),(.065,.043,.025)],1,rough=.13,metal=.55)
assign(cylinder('Bronze side table pedestal',(cx+.23,cy+.42,.27),.105,.49,'aa8650'),bronze)
o=assign(cylinder('Smoked glass oval',(cx+.23,cy+.42,.53),.30,.018,'242525'),smoke);o.scale.y=1.28
for i in range(2):block('Art book',(cx,cy-.16,.47+i*.025),(.22,.29,.024),linen,.002)
assign(cylinder('Ceramic bowl',(cx+.23,cy+.43,.58),.072,.065,'cabca5'),stone)
for o in scene.objects:
 if o.type=='MESH' and o.name.startswith('Plan_') and .009<o.location.z<.025 and min(o.dimensions)<.04:assign(o,rug)

# Full-height headboard walls, upholstered bed base and soft dimensional bedding.
beds=[(5.05,1.65),(6.3,5.35)] if typeid==1 else [(-.02,5.65)]
for bx,by in beds:
 hs=1 if typeid==1 else -1
 wallx=bx+hs*1.075
 wall_panels(wallx,by,2.60,-hs)
 for o in list(scene.objects):
  if o.type!='MESH':continue
  if o.name.startswith(('Headboard channel','Folded textured throw')) and abs(o.location.x-bx)<1.2 and abs(o.location.y-by)<1:remove(o)
  elif o.name.startswith('Plan_') and abs(o.location.x-bx)<1.15 and abs(o.location.y-by)<.9 and .2<o.location.z<1.3:
   if o.dimensions.z<.4 or (o.dimensions.x<.2 and o.dimensions.z>1):remove(o)
 rounded('Tailored bed surround',(bx,by,.27),(2.12,1.63,.43),ivory,.19)
 rounded('Upholstered headboard',(bx+hs*.99,by,.94),(.20,1.80,1.28),ivory,.09)
 rounded('Soft mattress',(bx,by,.53),(2.0,1.50,.25),linen,.12)
 for off in [-.38,.38]:
  o=rounded('Full linen pillow',(bx+hs*.65,by+off,.73),(.49,.65,.19),linen,.09);o.rotation_euler.y=hs*.09
  o=rounded('Accent velvet pillow',(bx+hs*.39,by+off,.77),(.30,.47,.18),cognac,.08);o.rotation_euler.y=hs*.2
 # Duvet includes hanging sides, gently wrinkled, rather than a flat block.
 verts=[];faces=[];nx,ny=64,50
 for ix in range(nx+1):
  xx=-.99+ix*1.93/nx
  for iy in range(ny+1):
   yy=-.86+iy*1.72/ny
   zz=.69-.20*max(0,(abs(yy)-.66)/.20)**1.3+.016*math.sin(ix*.47+iy*.3)+.009*math.sin(iy*.83+ix*.15)
   verts.append((bx+xx,by+yy,zz))
   if ix and iy:
    q=ix*(ny+1)+iy;faces.append((q-ny-2,q-ny-1,q,q-1))
 me=bpy.data.meshes.new('Draped bedding');me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new('Draped linen duvet',me);scene.collection.objects.link(o);assign(o,linen)
 for f in me.polygons:f.use_smooth=True
 for yy in [by-.99,by+.99]:
  xx=bx+hs*.78
  block('Floating nightstand',(xx,yy,.44),(.39,.39,.18),wood,.018)
  assign(cylinder('Pendant cord',(xx,yy,2.02),.007,1.24,'aa8650'),bronze)
  ellipsoid('Alabaster pendant',(xx,yy,1.38),(.18,.18,.24),stone)
  area('Bedside warm light',(xx,yy,1.3),(xx,yy,.4),12,.16,(1,.68,.40))

# Correct mirrored vanity surfaces and ceramic fittings, preserving plumbing positions.
for o in list(scene.objects):
 if o.type!='MESH':continue
 if o.name.startswith('Plan_') and o.data.materials and o.data.materials[0]==bronze and .60<o.dimensions.z<.7 and .45<max(o.dimensions.x,o.dimensions.y)<.6:assign(o,mirror)
 if o.name.startswith(('Basin dark recess','WC inset')):remove(o);continue
 if o.name.startswith('Torus') and o.location.z<.6:remove(o);continue
 if o.name.startswith('Basin tap'):assign(o,bronze)
for bx,by,bw,bd in ([(3.625,5.7,1.25,2.2),(5.9,7.95,3,1.3)] if typeid==1 else [(.225,7.95,2.65,1.3)]):
 wx,wy=(3.3,5.65) if typeid==1 and bw<2 else (bx+.12,by+.22)
 ellipsoid('Closed porcelain WC lid',(wx,wy,.51),(.36,.43,.065),porcelain)
 # White recessed basin bottom removes the black proxy opening.
 ellipsoid('Porcelain basin',(bx+bw/2-.25,by-.2,.922),(.245,.245,.025),porcelain)

# Ceiling coves: slim ledge and indirect light around the main living zone.
lx,ly,lw,ld=(1.5,2.95,2.80,5.55) if typeid==1 else (1.325,1.85,2.48,3.4)
for xx in [lx-lw/2,lx+lw/2]:
 block('Ceiling cove ledge',(xx,ly,2.57),(.10,ld,.045),linen,.004)
 glow('Cove LED',(xx,ly,2.61),(.015,ld,.008),4)
for yy in [ly-ld/2,ly+ld/2]:
 block('Ceiling cove ledge',(lx,yy,2.57),(lw,.10,.045),linen,.004)
 glow('Cove LED',(lx,yy,2.61),(lw,.015,.008),4)

# Daylight: physical sky and sun. No fabricated buildings or project views.
wn=scene.world.node_tree.nodes;wl=scene.world.node_tree.links
sky=wn.new('ShaderNodeTexSky');sky.sky_type='NISHITA';sky.sun_elevation=.65;sky.sun_rotation=2.6;sky.altitude=.1;sky.air_density=1.1
wl.new(sky.outputs[0],wn['Background'].inputs['Color']);wn['Background'].inputs['Strength'].default_value=.18
sun=bpy.data.lights.new('Afternoon sunlight','SUN');sun.energy=.65;sun.angle=.08;o=bpy.data.objects.new('Afternoon sunlight',sun);scene.collection.objects.link(o);o.rotation_euler=(.55,-.35,-.35)

# Olive foliage, modelled in 3D so it remains consistent through every view.
leafmat=pbr('Olive foliage',[(.027,.046,.009),(.12,.16,.035)],15,rough=.7,bump=.0001)
for o in list(scene.objects):
 if o.name.startswith('Sphere') and o.location.y<0:remove(o)
for px,py in ([(.30,-1.27),(5.80,-1.27)] if typeid==1 else [(.24,-1.28),(2.36,-1.28)]):
 assign(cylinder('Travertine olive planter',(px,py,.22),.18,.44,'cabca5'),stone)
 assign(cylinder('Olive trunk',(px,py,.90),.024,1.4,'73503a'),wood)
 verts=[];faces=[]
 for j in range(230):
  a=random.uniform(0,math.tau);rad=random.uniform(.07,.32);zz=random.uniform(.85,1.90)
  center=Vector((px+rad*math.cos(a),py+rad*math.sin(a),zz))
  length=random.uniform(.055,.095);side=Vector((math.cos(a),math.sin(a),.35))*length
  cross=Vector((-math.sin(a),math.cos(a),0))*.017
  k=len(verts);verts.extend([center-side,center+cross,center+side,center-cross,center+Vector((0,0,.01))]);faces.extend([(k,k+1,k+4),(k+1,k+2,k+4),(k+2,k+3,k+4),(k+3,k,k+4)])
 me=bpy.data.meshes.new('Olive leaves');me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new('Olive leaves',me);scene.collection.objects.link(o);assign(o,leafmat)

# Upholstery variation is real surface detail, not a baked photograph.
for o in list(scene.objects):
 if o.type=='MESH' and o.name.startswith(('Tailored velvet cushion','Full linen pillow','Accent velvet pillow')):
  bpy.context.view_layer.objects.active=o
  for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
  sub=o.modifiers.new('Fabric topology','SUBSURF');sub.levels=2;sub.render_levels=2
  tex=bpy.data.textures.new(o.name+' folds',type='CLOUDS');tex.noise_scale=.10;tex.noise_depth=2
  dis=o.modifiers.new('Natural cloth unevenness','DISPLACE');dis.texture=tex;dis.strength=.006;dis.mid_level=.5
