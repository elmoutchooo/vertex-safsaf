import fs from 'node:fs';
const map=JSON.parse(fs.readFileSync('lib/miraya-floor-map.json'));
const reference={floors:{}};
for(const floor of Object.keys(map.floors)){
  const units=Object.entries(map.units).filter(([,u])=>u[floor]).map(([number,u])=>({number,...u[floor]}));
  const polygons=unit=>unit.polygons||unit.parts.map(([x,z,xx,zz])=>[[x,z],[xx,z],[xx,zz],[x,zz]]);
  const points=units.flatMap(u=>polygons(u).flat());
  const x0=Math.min(...points.map(p=>p[0]))-5,z0=Math.min(...points.map(p=>p[1]))-5;
  const width=Math.ceil((Math.max(...points.map(p=>p[0]))-x0+5)*12),height=Math.ceil((Math.max(...points.map(p=>p[1]))-z0+5)*12);
  const pin=([x,y,z])=>[+(12*(x-x0)).toFixed(2),+(12*(z-z0)).toFixed(2)];
  const paths=units.map(u=>polygons(u).map(p=>`<polygon points="${p.map(([x,z])=>`${12*(x-x0)},${12*(z-z0)}`).join(' ')}" fill="#f1eadf" stroke="#8f816e" stroke-width="1.5"/>`).join('')).join('');
  const tag={RDC:'rdc','R+1':'r1','R+2':'r2',VILLAS:'villas'}[floor];
  const image=`/plans/miraya/site-${tag}.svg`;
  fs.writeFileSync(`public${image}`,`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#fcfaf5"/>${paths}</svg>`);
  reference.floors[floor]={width,height,image,page:0,pins:Object.fromEntries(units.map(u=>[u.number,pin(u.anchor)]))};
}
fs.writeFileSync('lib/miraya-plan-reference.json',JSON.stringify(reference)+'\n');
