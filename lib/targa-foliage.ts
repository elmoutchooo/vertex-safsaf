import type * as Three from "three";
import palms from "./targa-palms.json";

// Crown positions are extracted from the original Targa GLB, preserving planting.
// Feathered fronds replace the original ten straight blades on each trunk.
export function createTargaFoliage(THREE: typeof Three) {
  const positions: number[] = [], colours: number[] = [];
  const greens = ["#405c32", "#536c38", "#637747", "#385938"].map(value => new THREE.Color(value));
  let tint = greens[0];
  const triangle = (a: Three.Vector3, b: Three.Vector3, c: Three.Vector3) => {
    for (const p of [a,b,c]) { positions.push(p.x,p.y,p.z); colours.push(tint.r,tint.g,tint.b); }
  };
  palms.forEach((palm, tree) => {
    for (let frond = 0; frond < 18; frond++) {
      const tier = frond % 3;
      const angle = frond * 2.39996 + tree * .71;
      const length = 2.45 + .25 * Math.sin(frond * 4.1 + tree) + (2-tier) * .27;
      const forward = new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
      const sideways = new THREE.Vector3(-Math.sin(angle),0,Math.cos(angle));
      const at = (t: number) => new THREE.Vector3(palm.x,palm.y + tier*.16,palm.z)
        .addScaledVector(forward,length*t)
        .add(new THREE.Vector3(0,(.65+tier*.28)*Math.sin(Math.PI*t) - (.9-tier*.3)*t*t,0));
      tint=greens[(tree+frond)%greens.length];
      for (let segment = 1; segment <= 20; segment++) {
        const t = segment / 22;
        const root = at(t);
        const width = (.38 + .23 * Math.sin(Math.PI*t)) * Math.pow(1-t,.45);
        for (const side of [-1,1]) {
          const tip = root.clone().addScaledVector(sideways,side*width).addScaledVector(forward,.33*(1-t));
          tip.y -= .08 + .15*t;
          const middle=root.clone().lerp(tip,.47);
          const a=middle.clone().addScaledVector(forward,.065*(1-t*.6));
          const b=middle.clone().addScaledVector(forward,-.045*(1-t*.6));
          middle.y+=.035;
          triangle(root,a,middle); triangle(root,middle,b);
          triangle(a,tip,middle); triangle(middle,tip,b);
        }
        const next=at(t+1/22);
        const a=root.clone().addScaledVector(sideways,.018*(1-t));
        const b=root.clone().addScaledVector(sideways,-.018*(1-t));
        triangle(a,next,b);
      }
    }
  });
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colours,3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name="Targa_feathered_palm_crowns";
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  return mesh;
}
