import type { Camera, Mesh, Scene, WebGLRenderer } from "three";

// Contact shading is rendered only for still desktop views. Orbiting uses the
// direct renderer, so the additional depth pass does not slow navigation.
export type ArchitecturalRenderOptions = { aoIntensity?: number; aoRadius?: number; samples?: number };

export async function createArchitecturalRenderer(renderer: WebGLRenderer, scene: Scene, camera: Camera, options: ArchitecturalRenderOptions = {}) {
  const { aoIntensity = .38, aoRadius = 1.15, samples = 4 } = options;
  const [{ EffectComposer }, { RenderPass }, { GTAOPass }, { OutputPass }] = await Promise.all([
    import("three/addons/postprocessing/EffectComposer.js"),
    import("three/addons/postprocessing/RenderPass.js"),
    import("three/addons/postprocessing/GTAOPass.js"),
    import("three/addons/postprocessing/OutputPass.js"),
  ]);
  const composer = new EffectComposer(renderer);
  // MSAA on the still frame: crisp balcony rails, glazing bars and roof edges.
  composer.renderTarget1.samples = samples;
  composer.renderTarget2.samples = samples;
  const base = new RenderPass(scene, camera);
  const ao = new GTAOPass(scene, camera, 1, 1);
  ao.blendIntensity = aoIntensity;
  ao.updateGtaoMaterial({ radius: aoRadius, thickness: .65, distanceFallOff: 1, samples: 16, screenSpaceRadius: false });
  ao.updatePdMaterial({ radius: 4, samples: 12 });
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
