import type { Camera, Mesh, Scene, WebGLRenderer } from "three";

// Contact shading is rendered only for still desktop views. Orbiting uses the
// direct renderer, so the additional depth pass does not slow navigation.
export async function createArchitecturalRenderer(renderer: WebGLRenderer, scene: Scene, camera: Camera) {
  const [{ EffectComposer }, { RenderPass }, { GTAOPass }, { OutputPass }] = await Promise.all([
    import("three/addons/postprocessing/EffectComposer.js"),
    import("three/addons/postprocessing/RenderPass.js"),
    import("three/addons/postprocessing/GTAOPass.js"),
    import("three/addons/postprocessing/OutputPass.js"),
  ]);
  const composer = new EffectComposer(renderer);
  composer.renderTarget1.samples = 2;
  composer.renderTarget2.samples = 2;
  const base = new RenderPass(scene, camera);
  const ao = new GTAOPass(scene, camera, 1, 1);
  ao.blendIntensity = .38;
  ao.updateGtaoMaterial({ radius: 1.15, thickness: .65, distanceFallOff: 1, samples: 12, screenSpaceRadius: false });
  ao.updatePdMaterial({ radius: 4, samples: 8 });
  const renderAO = ao.render.bind(ao);
  ao.render = (...args: Parameters<typeof renderAO>) => {
    // Glazing and safety nets should not behave like solid walls in the AO depth buffer.
    const hidden: Mesh[] = [];
    scene.traverse(object => {
      const mesh = object as Mesh;
      if (!mesh.isMesh || !mesh.visible) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      if (materials.every(material => material.transparent && material.opacity < .98)) {
        hidden.push(mesh);
        mesh.visible = false;
      }
    });
    try { renderAO(...args); }
    finally { hidden.forEach(mesh => { mesh.visible = true; }); }
  };
  const output = new OutputPass();
  composer.addPass(base);
  composer.addPass(ao);
  composer.addPass(output);
  return {
    render: () => composer.render(),
    resize: (width: number, height: number) => composer.setSize(width, height),
    dispose: () => { base.dispose(); ao.dispose(); output.dispose(); composer.dispose(); },
  };
}
