"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type * as THREE from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";

type MapperUnit = { id: number; unitNumber: string; type: string; floor: string; surface: number; status: string; modelNode: string | null };
type Props = { project: { id: number; name: string; slug: string }; modelUrl: string; initialUnits: MapperUnit[] };

function objectPath(object: THREE.Object3D, root: THREE.Object3D) {
  const parts: number[] = [];
  let current: THREE.Object3D | null = object;
  while (current && current !== root) {
    const parent: THREE.Object3D | null = current.parent;
    if (!parent) return "";
    parts.unshift(parent.children.indexOf(current));
    current = parent;
  }
  return current === root ? parts.join(".") : "";
}

function objectFromPath(root: THREE.Object3D, path: string) {
  let current: THREE.Object3D | undefined = root;
  for (const part of path.split(".").filter(Boolean)) {
    const index = Number(part);
    if (!current || !Number.isInteger(index)) return undefined;
    current = current.children[index];
  }
  return current;
}

function statusText(status: string) {
  return status === "AVAILABLE" ? "AVAILABLE" : status === "RESERVED" ? "RESERVED" : "SOLD";
}

export function ModelUnitMapper({ project, modelUrl, initialUnits }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<THREE.Object3D | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const selectedObjectRef = useRef<THREE.Object3D | null>(null);
  const helperRef = useRef<THREE.BoxHelper | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const markerRefs = useRef(new Map<number, HTMLButtonElement>());
  const anchorsRef = useRef(new Map<number, THREE.Vector3>());
  const nodeRefs = useRef(new Map<number, THREE.Object3D>());
  const [units, setUnits] = useState(initialUnits);
  const [selectedPath, setSelectedPath] = useState("");
  const [selectedName, setSelectedName] = useState("");
  const [unitId, setUnitId] = useState(initialUnits[0]?.id || 0);
  const [status, setStatus] = useState(initialUnits[0]?.status || "AVAILABLE");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function selectObject(object: THREE.Object3D, path: string, name: string) {
    selectedObjectRef.current = object;
    setSelectedPath(path);
    setSelectedName(name || `3D object ${path}`);
    const scene = sceneRef.current;
    if (!scene) return;
    if (helperRef.current) scene.remove(helperRef.current);
    import("three").then((THREEJS) => {
      if (selectedObjectRef.current !== object || !sceneRef.current) return;
      const helper = new THREEJS.BoxHelper(object, 0xd9ad70);
      helperRef.current = helper;
      sceneRef.current.add(helper);
    });
  }

  function chooseMappedUnit(id: number) {
    const unit = units.find((item) => item.id === id);
    if (!unit) return;
    setUnitId(id);
    setStatus(unit.status);
    const node = nodeRefs.current.get(id);
    const path = unit.modelNode?.split("|")[0] || "";
    if (node && path) selectObject(node, path, unit.modelNode?.split("|").slice(1).join("|") || node.name);
  }

  useEffect(() => {
    if (!mountRef.current || !/\.(glb|gltf)(?:$|\?)/i.test(modelUrl)) {
      setError("Upload a GLB or GLTF model before opening the visual mapper.");
      return;
    }
    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let observer: ResizeObserver | null = null;
    let animation = 0;
    let pointerStart = { x: 0, y: 0 };

    (async () => {
      try {
        const THREEJS = await import("three");
        const [{ OrbitControls }, { GLTFLoader }] = await Promise.all([
          import("three/addons/controls/OrbitControls.js"),
          import("three/addons/loaders/GLTFLoader.js"),
        ]);
        if (disposed || !mountRef.current) return;
        const mount = mountRef.current;
        const scene = new THREEJS.Scene();
        scene.background = new THREEJS.Color(0x201c19);
        sceneRef.current = scene;
        const camera = new THREEJS.PerspectiveCamera(38, 1, 0.01, 10000);
        const mobile = window.matchMedia("(max-width: 800px), (pointer: coarse)").matches;
        renderer = new THREEJS.WebGLRenderer({ antialias: !mobile, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.8));
        renderer.outputColorSpace = THREEJS.SRGBColorSpace;
        renderer.toneMapping = THREEJS.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.1;
        renderer.domElement.className = "model-mapper-canvas";
        mount.appendChild(renderer.domElement);
        scene.add(new THREEJS.HemisphereLight(0xfff5e6, 0x342b26, 2.4));
        const light = new THREEJS.DirectionalLight(0xffedd0, 4.2);
        light.position.set(7, 11, 8);
        scene.add(light);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.075;
        controls.rotateSpeed = -0.72;
        controls.screenSpacePanning = true;
        controlsRef.current = controls;

        const loader = new GLTFLoader();
        loader.load(modelUrl, (gltf) => {
          if (disposed) return;
          const model = gltf.scene;
          const box = new THREEJS.Box3().setFromObject(model);
          const center = box.getCenter(new THREEJS.Vector3());
          const size = box.getSize(new THREEJS.Vector3());
          model.position.sub(center);
          scene.add(model);
          model.updateMatrixWorld(true);
          modelRef.current = model;
          const dimension = Math.max(size.x, size.y, size.z, 1);
          camera.position.set(dimension * 1.55, dimension * 1.05, dimension * 1.55);
          controls.target.set(0, size.y * 0.04, 0);
          controls.minDistance = dimension * 0.18;
          controls.maxDistance = dimension * 7;
          controls.update();

          anchorsRef.current.clear();
          nodeRefs.current.clear();
          units.forEach((unit) => {
            const path = unit.modelNode?.split("|")[0] || "";
            const node = path ? objectFromPath(model, path) : undefined;
            if (!node) return;
            const nodeBox = new THREEJS.Box3().setFromObject(node);
            const anchor = nodeBox.getCenter(new THREEJS.Vector3());
            anchor.y = nodeBox.max.y + dimension * 0.025;
            anchorsRef.current.set(unit.id, anchor);
            nodeRefs.current.set(unit.id, node);
          });
          setReady(true);
        }, undefined, () => setError("The 3D model could not be loaded."));

        const raycaster = new THREEJS.Raycaster();
        const pointer = new THREEJS.Vector2();
        const onPointerDown = (event: PointerEvent) => { pointerStart = { x: event.clientX, y: event.clientY }; };
        const onPointerUp = (event: PointerEvent) => {
          const root = modelRef.current;
          if (!root || Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 6) return;
          const rect = renderer!.domElement.getBoundingClientRect();
          pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
          raycaster.setFromCamera(pointer, camera);
          const hit = raycaster.intersectObject(root, true).find((item) => item.object.visible);
          if (!hit) return;
          let chosen = hit.object;
          let cursor: THREE.Object3D | null = hit.object;
          while (cursor?.parent && cursor.parent !== root) {
            if (/(villa|apartment|appartement|unit|lot|apt|bloc|block)[-_ ]?[a-z0-9]+/i.test(cursor.parent.name)) chosen = cursor.parent;
            cursor = cursor.parent;
          }
          const path = objectPath(chosen, root);
          if (path) selectObject(chosen, path, chosen.name || hit.object.name);
        };
        renderer.domElement.addEventListener("pointerdown", onPointerDown);
        renderer.domElement.addEventListener("pointerup", onPointerUp);

        const resize = () => {
          if (!renderer) return;
          const width = Math.max(1, mount.clientWidth), height = Math.max(1, mount.clientHeight);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer.setSize(width, height, false);
        };
        observer = new ResizeObserver(resize);
        observer.observe(mount);
        resize();
        const projected = new THREEJS.Vector3();
        const animate = () => {
          if (disposed || !renderer) return;
          controls.update();
          helperRef.current?.update();
          renderer.render(scene, camera);
          anchorsRef.current.forEach((anchor, id) => {
            const marker = markerRefs.current.get(id);
            if (!marker) return;
            projected.copy(anchor).project(camera);
            const visible = projected.z > -1 && projected.z < 1;
            marker.style.left = `${(projected.x * .5 + .5) * 100}%`;
            marker.style.top = `${(-projected.y * .5 + .5) * 100}%`;
            marker.style.opacity = visible ? "1" : "0";
            marker.style.pointerEvents = visible ? "auto" : "none";
          });
          animation = requestAnimationFrame(animate);
        };
        animate();

        return () => {
          renderer?.domElement.removeEventListener("pointerdown", onPointerDown);
          renderer?.domElement.removeEventListener("pointerup", onPointerUp);
        };
      } catch {
        setError("The visual 3D mapper is unavailable on this device.");
      }
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(animation);
      observer?.disconnect();
      controlsRef.current?.dispose();
      renderer?.dispose();
      renderer?.domElement.remove();
      modelRef.current = null;
      sceneRef.current = null;
      anchorsRef.current.clear();
      nodeRefs.current.clear();
    };
  }, [modelUrl]);

  async function saveMapping() {
    const selectedUnit = units.find((unit) => unit.id === unitId);
    const object = selectedObjectRef.current;
    if (!selectedUnit || !object || !selectedPath) return;
    setBusy(true);
    setNotice("Saving…");
    try {
      const modelNode = `${selectedPath}|${selectedName}`;
      const response = await fetch("/api/units", { method: "PATCH", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ id: selectedUnit.id, modelNode, status }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save mapping");
      setUnits((current) => current.map((unit) => unit.id === selectedUnit.id ? { ...unit, modelNode, status } : unit));
      const THREEJS = await import("three");
      const box = new THREEJS.Box3().setFromObject(object);
      const anchor = box.getCenter(new THREEJS.Vector3());
      anchor.y = box.max.y + box.getSize(new THREEJS.Vector3()).length() * .035;
      anchorsRef.current.set(selectedUnit.id, anchor);
      nodeRefs.current.set(selectedUnit.id, object);
      setNotice(`${selectedUnit.unitNumber} mapped and ${statusText(status).toLowerCase()}.`);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save mapping");
    } finally {
      setBusy(false);
    }
  }

  async function clearMapping() {
    if (!unitId) return;
    setBusy(true);
    try {
      const response = await fetch("/api/units", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: unitId, modelNode: "" }) });
      if (!response.ok) throw new Error("Unable to remove mapping");
      setUnits((current) => current.map((unit) => unit.id === unitId ? { ...unit, modelNode: null } : unit));
      anchorsRef.current.delete(unitId);
      nodeRefs.current.delete(unitId);
      setNotice("3D link removed.");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to remove mapping");
    } finally {
      setBusy(false);
    }
  }

  return <main className="model-mapper-page">
    <header className="model-mapper-head"><Link href="/admin">← Dashboard</Link><div><small>ALTARYS 3D INVENTORY</small><strong>{project.name}</strong></div><Link href={`/projects/${project.slug}/model`} target="_blank">Public preview ↗</Link></header>
    <section className="model-mapper-workspace">
      <div className="model-mapper-stage" ref={mountRef}>
        {!ready&&!error&&<div className="model-mapper-loading"><i/><span>Loading interactive model…</span></div>}
        {error&&<div className="model-mapper-error">{error}</div>}
        {units.filter((unit)=>unit.modelNode).map((unit)=><button key={unit.id} ref={(element)=>{if(element)markerRefs.current.set(unit.id,element);else markerRefs.current.delete(unit.id)}} className={`model-mapper-marker ${unit.status.toLowerCase()}`} onClick={()=>chooseMappedUnit(unit.id)}><strong>{statusText(unit.status)}</strong><small>{unit.unitNumber}</small></button>)}
        <div className="model-mapper-tip">Drag to rotate · Click a villa or apartment to select it</div>
      </div>
      <aside className="model-mapper-panel">
        <span>VISUAL UNIT MAPPER</span><h1>Select it.<br/><em>Set its status.</em></h1><p>1. Click a villa or apartment in the model. 2. Choose its unit record. 3. Set the sales status and save.</p>
        <div className={`model-node-selection ${selectedPath?"selected":""}`}><small>SELECTED 3D OBJECT</small><strong>{selectedPath?selectedName:"Nothing selected yet"}</strong><code>{selectedPath||"Click directly on the model"}</code></div>
        {units.length?<><label>Villa / Apartment<select value={unitId} onChange={(event)=>{const id=Number(event.target.value);setUnitId(id);setStatus(units.find((unit)=>unit.id===id)?.status||"AVAILABLE")}}>{units.map((unit)=><option key={unit.id} value={unit.id}>{unit.unitNumber} · {unit.type} · {unit.floor}</option>)}</select></label><label>Sales status<select value={status} onChange={(event)=>setStatus(event.target.value)}><option value="AVAILABLE">AVAILABLE · Disponible</option><option value="RESERVED">RESERVED · Réservé</option><option value="SOLD">SOLD · Vendu</option></select></label><button className="model-mapper-save" disabled={busy||!selectedPath||!unitId} onClick={saveMapping}>{busy?"Saving…":"Save label on 3D model"}</button><button className="model-mapper-clear" disabled={busy||!units.find((unit)=>unit.id===unitId)?.modelNode} onClick={clearMapping}>Remove current 3D link</button></>:<div className="model-mapper-empty"><strong>No units in this project</strong><span>Create villas or apartments in Admin → Units first.</span></div>}
        {notice&&<div className="model-mapper-notice">{notice}</div>}
        <div className="model-mapper-summary"><span><i className="available"/>{units.filter((unit)=>unit.status==="AVAILABLE").length} available</span><span><i className="reserved"/>{units.filter((unit)=>unit.status==="RESERVED").length} reserved</span><span><i className="sold"/>{units.filter((unit)=>unit.status==="SOLD").length} sold</span></div>
      </aside>
    </section>
  </main>;
}
