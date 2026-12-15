"use client";
import { DirectionIcon } from "@/components/Icons";


import { BackLink } from "./BackLink";
import Link from "next/link";
import { HomeJourney, HomeActions } from "@/components/HomeJourney";
import { UnitPlanDialog } from "@/components/UnitPlanDialog";
import { unitPlan } from "@/lib/unit-plan-types";
import { useEffect, useMemo, useRef, useState } from "react";
import type * as THREE from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { langHref, type Lang } from "@/lib/i18n";
import mirayaRoofs from "@/lib/miraya-roofs.json";
import { nearestMarker } from "@/lib/model-marker-hit";
import { residenceBlock } from "@/lib/model-blocks";
import { architecturalHeading, framingDistance } from "@/lib/model-framing";
import { createSelectionReturn } from "@/lib/model-selection-view";
import { modelAsset } from "@/lib/viewer-assets";
import { createTargaPrivatePools } from "@/lib/targa-private-pools";
import { createTargaFoliage } from "@/lib/targa-foliage";
import { architecturalFinish, architecturalGlass } from "@/lib/architectural-finishes";
import { applyMobileFinish, mobileFinishKind, projectMobileFinishUV, modelRestingPixelRatio } from "@/lib/mobile-model-quality";
import { loadCompressedModel } from "@/lib/load-model";
import { stackLayers, floorBase, smoothStep } from "@/lib/model-stack";
import { modelFloors, unitOnFloor } from "@/lib/model-floors";
import { ArchitecturalPlanViewer, type PlanControls } from "@/components/ArchitecturalPlanViewer";
import { PALM_CATEGORIES, palmUnitPricing } from "@/lib/palm-resort-pricing";

type ModelUnit = { id: number; unitNumber: string; type: string; floor: string; surface: number; price: number; status: string; modelNode?: string | null; floorPlan?: string | null; tourUrl?: string | null };
type Props = { projectSlug?: string; url: string; title: string; projectName: string; backHref: string; tourHref?: string; coverImage?: string | null; lang: Lang; units?: ModelUnit[] };
const floorOrder = ["SOUS-SOL", "RDC", "MEZZANINE", "R+1", "R+2", "VILLAS"];
function ViewerIcon({ name }: { name: "plus" | "minus" | "rotate" | "home" | "expand" | "close" }) {
  const paths = { plus: "M12 5v14M5 12h14", minus: "M5 12h14", rotate: "M20 7v5h-5M20 12a8 8 0 1 0-2 5", home: "M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6", expand: "M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5", close: "m6 6 12 12M18 6 6 18" };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}
function normalizeFloor(value: string) {
  const floor = value.trim().toUpperCase().replace(/\s+/g, "");
  if (/SOUS|BASEMENT|S-?S/.test(floor)) return "SOUS-SOL";
  if (/RDC.*MEZZ|MEZZ.*RDC/.test(floor)) return "RDC";
  if (/MEZZ|MEZ/.test(floor)) return "MEZZANINE";
  if (/R\+?2|2E|SECOND/.test(floor)) return "R+2";
  if (/R\+?1|1E|FIRST/.test(floor)) return "R+1";
  if (/RDC|GROUND|REZ/.test(floor)) return "RDC";
  return value.trim().toUpperCase() || "RDC";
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

const EMPTY_UNITS: ModelUnit[] = [];

export function ModelViewer({ projectSlug = "targa-island", url, title, projectName, backHref, tourHref, coverImage, lang, units = EMPTY_UNITS }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const roofNodesRef = useRef<THREE.Object3D[]>([]);
  const floorNodesRef = useRef(new Map<string, THREE.Object3D[]>());
  const unitAnchorsRef = useRef(new Map<string, THREE.Vector3>());
  const blockMarkerRefs = useRef(new Map<string, HTMLButtonElement>());
  const blockFocusRef = useRef<(block: string | null) => void>(() => undefined);
  const focusedBlockRef = useRef<string | null>(null);
  const [focusedBlock, setFocusedBlock] = useState<string | null>(null);
  const unitMarkerRefs = useRef(new Map<number, HTMLButtonElement>());
  const modelLayerRef = useRef("ROOF");
  const floorPrefetchRef = useRef<(layer: string) => void>(() => undefined);
  const floorSceneRef = useRef<(layer: string) => Promise<void>>(async () => undefined);
  const unitFocusRef = useRef<(id: number | null, restoreView?: boolean) => void>(() => undefined);
  const cancelCameraFlightRef = useRef<() => void>(() => undefined);
  const resetViewRef = useRef<() => void>(() => undefined);
  const requestRenderRef = useRef<() => void>(() => undefined);
  const homeRef = useRef({ camera: [5, 4, 5] as [number, number, number], target: [0, 0, 0] as [number, number, number] });
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [floorLoading, setFloorLoading] = useState(false);
  const [floorMotion, setFloorMotion] = useState("");
  const [floorError, setFloorError] = useState("");
  const [autoRotate, setAutoRotate] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenAvailable, setFullscreenAvailable] = useState(false);
  const [planMode, setPlanMode] = useState(false);
  const planControlsRef = useRef<PlanControls | null>(null);
  const [imageView, setImageView] = useState({ x: 0, y: 0, zoom: 1 });
  const [modelLayer, setModelLayer] = useState("ROOF");
  const [unitPlanOpen, setUnitPlanOpen] = useState(false);
  const [selectedUnitId, setSelectedUnitId] = useState<number | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const isModel = useMemo(() => /\.(glb|gltf)(?:$|\?)/i.test(url), [url]);
  const floorMap = useMemo(() => modelFloors(url), [url]);
  const hasPlanView = Boolean(floorMap);
  const hasArchitectPlan = Boolean(floorMap) && projectSlug === "targa-island";
  const floorLevels = useMemo(() => (floorMap ? Object.keys(floorMap.floors) : Array.from(new Set(units.map((unit) => normalizeFloor(unit.floor))))).sort((a, b) => {
    const aIndex = floorOrder.indexOf(a);
    const bIndex = floorOrder.indexOf(b);
    return (aIndex < 0 ? 99 : aIndex) - (bIndex < 0 ? 99 : bIndex) || a.localeCompare(b);
  }), [units, floorMap]);
  const unitsById = useMemo(() => new Map(units.map((unit) => [unit.id, unit])), [units]);
  const belongsToFloor = (unit: ModelUnit, floor: string) => floorMap ? Boolean(unitOnFloor(floorMap, unit.unitNumber, floor)) : normalizeFloor(unit.floor) === floor;
  // Markers use architect-registered interior centers, independent of V40 HIT volumes.
  // The illustrative building geometry is not an exact architectural reconstruction.
  const blockMode = projectSlug === "miraya" && modelLayer !== "ROOF" && modelLayer !== "VILLAS" && !planMode;
  const floorBlocks = Array.from(new Set(units.filter(unit => belongsToFloor(unit, modelLayer)).map(unit => residenceBlock(unit.unitNumber)).filter((block): block is string => Boolean(block)))).sort();
  const visibleUnits = planMode || !ready || floorLoading || floorError || modelLayer === "ROOF" ? [] : units.filter((unit) => belongsToFloor(unit, modelLayer) && (!blockMode || residenceBlock(unit.unitNumber) === focusedBlock) && unitAnchorsRef.current.has(`${unit.id}:${modelLayer}`));
  const fr = lang === "fr";
  const selectedUnit = units.find((unit) => unit.id === selectedUnitId) || null;
  const selectedPlan = selectedUnit ? unitPlan(projectSlug, selectedUnit.unitNumber) : null;
  const selectedHasPlan = Boolean(selectedPlan && selectedPlan.planSrc !== null);
  const selectedPlanKind = selectedPlan?.kind ?? "duplex";
  const selectedPlanType = selectedPlan?.type;
  const statusLabel = (status: string) => status === "AVAILABLE" ? (fr ? "Disponible" : "Available") : status === "RESERVED" ? (fr ? "Réservé" : "Reserved") : (fr ? "Vendu" : "Sold");
  const floorLabel = (floor: string) => floor === "ROOF" ? (fr ? "Vue d’ensemble" : "Overview") : floor === "RDC" ? (fr ? "Rez-de-chaussée" : "Ground floor") : floor === "MEZZANINE" ? "Mezzanine" : floor === "VILLAS" ? "Villas" : floor;
  const floorUnits = modelLayer === "ROOF" ? units : units.filter((unit) => belongsToFloor(unit, modelLayer));
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const categoryLegendRef = useRef<HTMLDivElement | null>(null);
  // Quand la légende s'ouvre, « Trouvez votre espace » descend sous elle au lieu de la recouvrir.
  useEffect(() => {
    const legend = categoryLegendRef.current;
    const root = legend?.parentElement;
    const launch = root?.querySelector<HTMLElement>(".home-journey-launch");
    if (!legend || !root || !launch) return;
    launch.style.top = "";
    if (!categoriesOpen) return;
    const place = () => {
      launch.style.top = "";
      const legendBox = legend.getBoundingClientRect();
      const launchBox = launch.getBoundingClientRect();
      if (launchBox.top < legendBox.bottom && launchBox.bottom > legendBox.top) launch.style.top = `${legendBox.bottom - root.getBoundingClientRect().top + 10}px`;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(legend);
    return () => { observer.disconnect(); launch.style.top = ""; };
  }, [categoriesOpen]);
  const floorPricedUnits = floorUnits.filter((unit) => palmUnitPricing(unit.unitNumber));
  const showCategories = units.some((unit) => palmUnitPricing(unit.unitNumber));
  const unitRef = (unitNumber: string) => palmUnitPricing(unitNumber)?.reference ?? unitNumber;
  const formatMad = (value: number) => `MAD ${Math.round(value).toLocaleString(fr ? "fr-FR" : "en-GB")}`;
  const selectedPricing = selectedUnit ? palmUnitPricing(selectedUnit.unitNumber) : null;

  useEffect(() => {
    setFullscreenAvailable(Boolean(document.fullscreenEnabled));
    const sync = () => setFullscreen(document.fullscreenElement === shellRef.current);
    document.addEventListener("fullscreenchange", sync);
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape" && !document.querySelector("dialog[open]")) selectUnit(null); };
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("fullscreenchange", sync); document.removeEventListener("keydown", escape); };
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === shellRef.current) await document.exitFullscreen();
      else await shellRef.current?.requestFullscreen();
    } catch { setFullscreenAvailable(false); }
  }

  function applyLayerVisibility(layer: string) {
    if (floorMap) { void floorSceneRef.current(layer); return; }
    roofNodesRef.current.forEach((node) => { node.visible = layer === "ROOF"; });
    floorNodesRef.current.forEach((nodes, floor) => {
      const selectedIndex = floorOrder.indexOf(layer);
      const floorIndex = floorOrder.indexOf(floor);
      const visible = layer === "ROOF" || selectedIndex < 0 || floorIndex <= selectedIndex;
      nodes.forEach((node) => { node.visible = visible; });
    });
    requestRenderRef.current();
  }

  function focusBlock(block: string | null) {
    focusedBlockRef.current = block; setFocusedBlock(block);
    selectUnit(null, false);
    setAutoRotate(false); blockFocusRef.current(block);
  }

  function selectLayer(layer: string) {
    focusedBlockRef.current = null; setFocusedBlock(null);
    modelLayerRef.current = layer;
    setModelLayer(layer);
    selectUnit(null, false);
    if (planMode && layer !== "ROOF") {
      setAutoRotate(false);
      setFloorLoading(false);
      setFloorError("");
    } else { setPlanMode(false); applyLayerVisibility(layer); }
  }

  function changePresentation(plan: boolean) {
    focusedBlockRef.current = null; setFocusedBlock(null);
    selectUnit(null, false);
    setPlanMode(plan);
    if (plan) {
      setAutoRotate(false);
      if (modelLayer === "ROOF") { modelLayerRef.current = "RDC"; setModelLayer("RDC"); }
    } else applyLayerVisibility(modelLayerRef.current);
  }

  const restoredSelection = useRef(false);
  useEffect(() => {
    if (!ready || restoredSelection.current) return;
    restoredSelection.current = true;
    const number = new URLSearchParams(window.location.search).get("unit");
    const home = units.find(unit => unit.unitNumber === number);
    if (home) void openHome(home);
  }, [ready]);

  async function openHome(home: {id:number;unitNumber:string}) {
    const unit = unitsById.get(home.id);
    if (!unit) return;
    const layer = floorLevels.find(floor => belongsToFloor(unit, floor));
    if (!layer) return;
    setPlanMode(false); setAutoRotate(false);
    focusedBlockRef.current = null; setFocusedBlock(null);
    selectUnit(null, false);
    modelLayerRef.current = layer; setModelLayer(layer);
    if (floorMap) await floorSceneRef.current(layer);
    else applyLayerVisibility(layer);
    if (modelLayerRef.current !== layer) return;
    const block = residenceBlock(unit.unitNumber);
    if (projectSlug === "miraya" && layer !== "VILLAS" && block) {
      focusedBlockRef.current = block; setFocusedBlock(block);
    }
    selectUnit(unit.id);
    unitFocusRef.current(unit.id);
  }

  function selectUnit(id: number | null, restoreView = true) {
    setSelectedUnitId(id);
    const address = new URL(window.location.href);
    const home = id === null ? null : unitsById.get(id);
    if (home) address.searchParams.set("unit", home.unitNumber);
    else address.searchParams.delete("unit");
    window.history.replaceState(window.history.state, "", address.pathname + address.search);
    setUnitPlanOpen(false);
    if (id === null) unitFocusRef.current(null, restoreView);
    else if (!hasArchitectPlan) { setAutoRotate(false); unitFocusRef.current(id); }
  }

  useEffect(() => {
    if (!isModel || !mountRef.current) return;
    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let activeScene: THREE.Scene | null = null;
    let observer: ResizeObserver | null = null;
    let environmentTarget: THREE.WebGLRenderTarget | null = null;
    const finishTextures: THREE.Texture[] = [];
    let architecturalRenderer: Awaited<ReturnType<typeof import("@/lib/architectural-renderer").createArchitecturalRenderer>> | null = null;
    let frame = 0;
    const downloadController = new AbortController();
    setReady(false);
    setProgress(0);
    setError("");
    roofNodesRef.current = [];
    floorNodesRef.current.clear();
    unitAnchorsRef.current.clear();

    let initializationStage = "engine";
    (async () => {
      try {
        const asset = modelAsset(url, units.some((unit) => Boolean(unit.modelNode)));
        const compressed = asset.url.endsWith(".gz") && typeof DecompressionStream !== "undefined";
        // Transfer the model while loading the engine, instead of a serial waterfall.
        const download = compressed ? loadCompressedModel(asset.url, downloadController.signal, (value) => { if (!disposed) setProgress(value); }).then((buffer) => ({ buffer, error: null }), (error: unknown) => ({ buffer: null, error })) : null;
        const [THREEJS, { OrbitControls }, { GLTFLoader }, { mergeGeometries }, { RoomEnvironment }, { Sky }] = await Promise.all([
          import("three"),
          import("three/addons/controls/OrbitControls.js"),
          import("three/addons/loaders/GLTFLoader.js"),
          import("three/addons/utils/BufferGeometryUtils.js"),
          import("three/addons/environments/RoomEnvironment.js"),
          import("three/addons/objects/Sky.js"),
        ]);
        if (disposed || !mountRef.current) return;

        const mount = mountRef.current;
        const mobileGpu = window.matchMedia("(max-width: 800px), (pointer: coarse)").matches;
        const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8;
        const lowPower = mobileGpu || (navigator.hardwareConcurrency || 8) <= 4 || deviceMemory <= 4;
        const modelSource = url;
        const scene = new THREEJS.Scene();
        activeScene = scene;
        const finishDownloads = projectSlug === "targa-island" && retry === 0 ? Promise.all(
          ["travertine", "walnut"].map(async name => {
            try {
              const texture = await new THREEJS.TextureLoader().loadAsync(`/materials/targa/${name}-v1.webp`);
              if (disposed) { texture.dispose(); return null; }
              texture.colorSpace = THREEJS.SRGBColorSpace;
              texture.wrapS = texture.wrapT = THREEJS.RepeatWrapping;
              texture.anisotropy = lowPower ? 4 : 16;
              finishTextures.push(texture);
              return texture;
            } catch { return null; }
          })
        ) : Promise.resolve([null, null]);
        const camera = new THREEJS.PerspectiveCamera(38, 1, 0.01, 10000);
        initializationStage = "graphics";
        let compatibilityMode = retry > 0;
        try {
          renderer = new THREEJS.WebGLRenderer({ antialias: !compatibilityMode, alpha: true, powerPreference: compatibilityMode ? "default" : "high-performance", precision: "highp", logarithmicDepthBuffer: projectSlug === "miraya" });
        } catch (initialError) {
          console.warn("Model renderer: retrying with compatible GPU settings", initialError);
          compatibilityMode = true;
          renderer = new THREEJS.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "default", precision: "mediump", logarithmicDepthBuffer: projectSlug === "miraya" });
        }
        // Keep native materials on touch GPUs: procedural normal derivatives and
        // float sky convolution can produce black surfaces on iOS without a GL error.
        // This is independent of resolution, antialiasing and model geometry.
        const proceduralMaterials = !mobileGpu && !compatibilityMode;
        // Shader failures often only log to the console, leaving a black canvas.
        renderer.debug.onShaderError = () => {
          if (disposed) return;
          if (retry === 0) setRetry(1);
          else setError(fr ? "Le rendu 3D n’est pas compatible avec ce navigateur. Essayez le plan 2D." : "3D rendering is unavailable in this browser. Try the 2D plan.");
        };
        // Architectural files are often triangle-heavy. A modest DPR cap keeps
        // rotation fluid without making the model visibly soft.
        let restingPixelRatio = modelRestingPixelRatio(window.devicePixelRatio || 1, mobileGpu, compatibilityMode, mount.clientWidth, mount.clientHeight);
        renderer.setPixelRatio(restingPixelRatio);
        let renderedPixelRatio = restingPixelRatio;
        renderer.outputColorSpace = THREEJS.SRGBColorSpace;
        renderer.toneMapping = THREEJS.ACESFilmicToneMapping;
        renderer.toneMappingExposure = projectSlug === "targa-island" ? 0.8 : floorMap ? 1.0 : 1.1;
        renderer.shadowMap.enabled = Boolean(floorMap) && !compatibilityMode;
        // PCF with a filter radius: soft architectural shadows (PCFSoft is deprecated in r185).
        renderer.shadowMap.type = THREEJS.PCFShadowMap;
        renderer.shadowMap.autoUpdate = false;
        initializationStage = "lighting";
        try {
        if (floorMap && !compatibilityMode && !mobileGpu) {
          const pmrem = new THREEJS.PMREMGenerator(renderer);
          const room = projectSlug === "targa-island" ? new THREEJS.Scene() : new RoomEnvironment();
          let sky: InstanceType<typeof Sky> | null = null;
          if (projectSlug === "targa-island") {
            sky = new Sky();
            sky.scale.setScalar(450);
            sky.material.uniforms.turbidity.value = 2.5;
            sky.material.uniforms.rayleigh.value = 1.2;
            sky.material.uniforms.sunPosition.value.set(.35, .65, .55).normalize();
            room.add(sky);
          }
          try {
            environmentTarget = pmrem.fromScene(room, 0.04, .1, 1000, { size: lowPower ? 128 : 512 });
            scene.environment = environmentTarget.texture;
            // The outdoor sky is substantially brighter than RoomEnvironment.
            // Keep its indirect light low so stone colour and recesses survive tone mapping.
            scene.environmentIntensity = projectSlug === "targa-island" ? 0.16 : 0.5;
          } catch (environmentError) {
            console.warn("Model environment: using direct lighting", environmentError);
          } finally {
            if (sky) { sky.geometry.dispose(); sky.material.dispose(); }
            if ("dispose" in room) (room as InstanceType<typeof RoomEnvironment>).dispose();
            pmrem.dispose();
          }
        }
        } catch (lightingError) {
          console.warn("Optional model lighting disabled", lightingError);
          scene.environment = null;
        }
        initializationStage = "controls";
        renderer.sortObjects = true;
        renderer.domElement.className = "model-canvas";
        renderer.domElement.setAttribute("aria-label", fr ? "Maquette 3D interactive" : "Interactive 3D model");
        mount.appendChild(renderer.domElement);
        renderer.domElement.addEventListener("webglcontextlost", (event) => {
          event.preventDefault();
          if (!disposed) {
            if (retry === 0) setRetry(1);
            else setError(fr ? "La maquette a besoin d’être rechargée." : "The model needs to be reloaded.");
          }
        }, { passive: false });

        scene.add(new THREEJS.HemisphereLight(0xfff8ec, 0x55535b, projectSlug === "targa-island" ? (mobileGpu ? 1.15 : 0.6) : floorMap ? 0.6 : 2.2));
        const key = new THREEJS.DirectionalLight(projectSlug === "targa-island" ? 0xfff4e4 : 0xffefcf, projectSlug === "targa-island" ? 2.3 : floorMap ? 3.4 : 3.5);
        key.position.set(6, 10, 7);
        key.castShadow = Boolean(floorMap) && !compatibilityMode;
        // Cached shadow map: regenerate for floor changes, never for orbiting.
        const shadowResolution = compatibilityMode || deviceMemory < 4 ? 1024 : lowPower ? 2048 : 4096;
        key.shadow.mapSize.set(shadowResolution, shadowResolution);
        key.shadow.radius = lowPower ? 2 : 3;
        key.shadow.blurSamples = 12;
        key.shadow.normalBias = projectSlug === "targa-island" ? 0.025 : 0.06;
        key.shadow.bias = -0.0001;
        scene.add(key);
        const fill = new THREEJS.DirectionalLight(0xdce5ff, projectSlug === "targa-island" ? 0.48 : floorMap ? 0.35 : 1.4);
        fill.position.set(-7, 5, -5);
        scene.add(fill);

        if (floorMap && !compatibilityMode && !lowPower) {
          try {
            const { createArchitecturalRenderer } = await import("@/lib/architectural-renderer");
            if (disposed) return;
            const presentation = await createArchitecturalRenderer(renderer, scene, camera, projectSlug === "miraya" ? { aoIntensity: .45, aoRadius: 1.6 } : {});
            if (disposed) { presentation.dispose(); return; }
            architecturalRenderer = presentation;
          } catch (cause) {
            console.warn("Contact shading unavailable; keeping direct rendering", cause);
          }
        }

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.075;
        controls.rotateSpeed = -0.72;
        controls.zoomSpeed = 0.82;
        controls.screenSpacePanning = true;
        controls.minDistance = 0.1;
        controls.maxDistance = 5000;
        controls.autoRotateSpeed = 0.8;
        // Architectural views should retain a readable elevation, including after dragging.
        if (floorMap) {
          controls.minPolarAngle = Math.PI * .10;
          controls.maxPolarAngle = Math.PI * .39;
        }
        controlsRef.current = controls;
        cameraRef.current = camera;

        let needsRender = true;
        let markerVerticalOffset = 0;
        let floorMotionTick: ((now: number) => void) | null = null;
        let refit: (() => void) | null = null;
        requestRenderRef.current = () => { needsRender = true; };
        controls.addEventListener("change", requestRenderRef.current);

        const registerLayer = (object: THREE.Object3D, layer: string) => {
          if (layer === "ROOF") roofNodesRef.current.push(object);
          else if (floorOrder.includes(layer)) floorNodesRef.current.set(layer, [...(floorNodesRef.current.get(layer) || []), object]);
        };
        const objectLayer = (object: THREE.Object3D) => {
          const names: string[] = [];
          let current: THREE.Object3D | null = object;
          while (current) { if (current.name) names.push(current.name); current = current.parent; }
          const name = names.join(" ");
          if (/(^|[^a-z])(roof|toiture|terrasse|rooftop)([^a-z]|$)/i.test(name)) return "ROOF";
          const floor = normalizeFloor(name);
          return floorOrder.includes(floor) ? floor : "STATIC";
        };

        let cameraFlight: { start: number; from: THREE.Vector3; to: THREE.Vector3; targetFrom: THREE.Vector3; targetTo: THREE.Vector3 } | null = null;
        cancelCameraFlightRef.current = () => { cameraFlight = null; };
        const flyTo = (position: THREE.Vector3, target: THREE.Vector3) => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            cameraFlight = null;
            camera.position.copy(position); controls.target.copy(target); controls.update();
          } else cameraFlight = { start: performance.now(), from: camera.position.clone(), to: position, targetFrom: controls.target.clone(), targetTo: target };
          needsRender = true;
        };
        controls.addEventListener("start", () => { cameraFlight = null; });
        const loader = new GLTFLoader();
        const prepareModel = async (gltf: Awaited<ReturnType<typeof loader.loadAsync>>) => {
          if (disposed) return;
          try {
          setProgress(90);
          // Optional mobile detail never blocks the model becoming interactive.
          const [stoneTexture, woodTexture] = mobileGpu ? [null, null] : await finishDownloads;
          if (disposed) return;
          const sourceModel = gltf.scene;
          sourceModel.updateMatrixWorld(true);
          const box = new THREEJS.Box3().setFromObject(sourceModel);
          const center = box.getCenter(new THREEJS.Vector3());
          const size = box.getSize(new THREEJS.Vector3());
          const maxDimension = Math.max(size.x, size.y, size.z, 1);

          const objectsByName = new Map<string, THREE.Object3D>();
          const normalized = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
          sourceModel.traverse((object) => {
            const key = normalized(object.name);
            if (key && !objectsByName.has(key)) objectsByName.set(key, object);
          });

          units.forEach((unit) => {
            if (floorMap) {
              for (const floor of floorLevels) {
                const info = unitOnFloor(floorMap, unit.unitNumber, floor);
                if (info) {
                  const anchor = new THREEJS.Vector3(...info.anchor).sub(center);
                  anchor.y -= floorBase(floorMap.floors, floor);
                  unitAnchorsRef.current.set(`${unit.id}:${floor}`, anchor);
                }
              }
              return;
            }
            const unitKey = normalized(unit.unitNumber);
            const mappedPath = unit.modelNode?.split("|")[0] || "";
            const match = (mappedPath ? objectFromPath(sourceModel, mappedPath) : undefined)
              || objectsByName.get(unitKey) || objectsByName.get(`unit${unitKey}`) || objectsByName.get(`villa${unitKey}`);
            if (match) {
              const unitBox = new THREEJS.Box3().setFromObject(match);
              if (unitBox.isEmpty()) return;
              const anchor = unitBox.getCenter(new THREEJS.Vector3()).sub(center);
              anchor.y = unitBox.max.y - center.y + maxDimension * 0.01;
              unitAnchorsRef.current.set(`${unit.id}:${normalizeFloor(unit.floor)}`, anchor);
            }
          });
          // Late-afternoon architectural sun (~40° elevation): longer, readable cast
          // shadows give the massing depth, as in a CGI render.
          const shadowExtent = maxDimension * (floorMap ? 0.8 : 0.65);
          if (floorMap) key.position.set(maxDimension * 0.62, maxDimension * 0.7, maxDimension * 0.52);
          else key.position.set(maxDimension * 0.35, maxDimension * 0.85, maxDimension * 0.55);
          Object.assign(key.shadow.camera, { left: -shadowExtent, right: shadowExtent, top: shadowExtent, bottom: -shadowExtent, near: 0.5, far: maxDimension * 3 });
          key.shadow.camera.updateProjectionMatrix();

          // Thousands of tiny Blender objects create thousands of WebGL draw calls.
          // Merge compatible display geometry by material while keeping unit hit meshes out of the render tree.
          const optimizedRoot = new THREEJS.Group();
          optimizedRoot.name = "ALTARYS_OPTIMIZED_MODEL";
          const groups = new Map<string, { geometries: THREE.BufferGeometry[]; material: THREE.Material; layer: string; transparent: boolean }>();
          const glassMaterials = new Map<string, THREE.Material>();
          const finishMaterials = new Map<string, THREE.Material>();
          const refinedFinish = (source: THREE.Material) => {
            if(projectSlug !== "targa-island") return source;
            const cached=finishMaterials.get(source.uuid);if(cached)return cached;
            const m=source.clone() as THREE.MeshStandardMaterial;
            if(!m.isMeshStandardMaterial)return source;
            const name=m.name;
            if(/Water/.test(name)) {m.color.set("#167c91");m.roughness=.17;m.metalness=.18;m.opacity=.9;m.transparent=true;m.depthWrite=false;}
            else if(/Wall_Warm/.test(name)){m.color.set("#cfbfaa");m.roughness=.88;m.metalness=0;}
            else if(/Facade_White|Organic_Mashrabiya/.test(name)){m.color.set("#d9cfbe");m.roughness=.82;m.metalness=0;}
            else if(/Travertine|Stone_Frame/.test(name)){m.color.set("#b09a7a");m.roughness=.76;m.metalness=0;}
            else if(/Paving/.test(name)){m.color.multiplyScalar(.78);m.roughness=.84;m.metalness=0;}
            else if(/Landscape/.test(name)){m.color.set("#60734a");m.roughness=.96;m.metalness=0;}
            else if(/Turf/.test(name)){m.color.set("#3f7056");m.roughness=.94;m.metalness=0;}
            else if(/Palm_Leaf/.test(name)){m.color.multiplyScalar(.68);m.roughness=.92;m.metalness=0;}
            else if(/Dark_Metal|Technical_Louver/.test(name)){m.color.set("#343936");m.metalness=.65;m.roughness=.3;}
            else if(/Metal|Brass/.test(name)){m.metalness=.72;m.roughness=.32;}
            else if(/Wood/.test(name)){m.roughness=.65;m.metalness=0;}
            if (proceduralMaterials) {
            if (/Water/.test(name)) architecturalFinish(m, "water");
            else if (/Travertine|Stone_Frame|Facade_White_Stone|Paving/.test(name)) architecturalFinish(m, "stone", stoneTexture);
            else if (/Wood/.test(name)) architecturalFinish(m, "wood", woodTexture);
            else if (/Wall_Warm|Facade_White|Organic_Mashrabiya|Terracotta/.test(name)) architecturalFinish(m, "plaster");
            }
            if (mobileGpu && !compatibilityMode && mobileFinishKind(name)) {
              void finishDownloads.then(textures => {
                if (disposed) return;
                applyMobileFinish(m, textures[mobileFinishKind(name) === "wood" ? 1 : 0]);
                needsRender = true;
              });
            }
            m.needsUpdate=true;finishMaterials.set(source.uuid,m);return m;
          };
          const hierarchyName = (object: THREE.Object3D) => {
            const names: string[] = [];
            let current: THREE.Object3D | null = object;
            while (current && current !== sourceModel) {
              if (current.name) names.push(current.name);
              current = current.parent;
            }
            return names.join(" ");
          };
          const glassMaterial = (source: THREE.Material) => {
            const cached = glassMaterials.get(source.uuid);
            if (cached) return cached;
            const material = source.clone() as THREE.MeshStandardMaterial & { transmission?: number; thickness?: number };
            // The exported Blender file marks some windows as opaque and contains
            // coplanar INNER/OUTER panes. A cheap alpha material is both steadier
            // and much lighter than real-time transmission on mobile GPUs.
            material.transparent = true;
            material.opacity = projectSlug === "targa-island" ? 0.25 : lowPower ? 0.34 : 0.42;
            material.depthWrite = false;
            material.depthTest = true;
            material.side = lowPower ? THREEJS.FrontSide : THREEJS.DoubleSide;
            material.polygonOffset = true;
            material.polygonOffsetFactor = 1;
            material.polygonOffsetUnits = 1;
            material.metalness = 0;
            material.roughness = Math.max(0.16, material.roughness || 0);
            if (projectSlug === "targa-island") {
              const clearBalustrade = /Rooftop|Clear_Glass/i.test(source.name);
              // Authored warm interior emission made daylight windows look peach.
              material.emissive?.set(0x000000);
              material.emissiveIntensity = 0;
              material.color.set(clearBalustrade ? "#84928f" : "#344c50");
              material.opacity = clearBalustrade ? .22 : .86;
              material.roughness = clearBalustrade ? .09 : .16;
              material.metalness = clearBalustrade ? .05 : .18;
              material.envMapIntensity = clearBalustrade ? 1.1 : 1.7;
              if (proceduralMaterials) architecturalGlass(material);
            }
            if (typeof material.transmission === "number") material.transmission = 0;
            if (typeof material.thickness === "number") material.thickness = 0;
            material.needsUpdate = true;
            glassMaterials.set(source.uuid, material);
            return material;
          };
          const glassChunk = (name: string) => {
            const block = name.match(/(?:^|\s)([A-Z])_(?:[NSEW])_/i)?.[1]?.toUpperCase() || "X";
            const floor = name.match(/_F(\d+)_/i)?.[1] || "X";
            const side = name.match(/_([NSEW])_F\d+_/i)?.[1]?.toUpperCase() || "X";
            return `${block}-${side}-F${floor}`;
          };
          const displayMeshes: THREE.Mesh[] = [];
          sourceModel.traverse((object) => {
            const mesh = object as THREE.Mesh;
            if (mesh.isMesh) displayMeshes.push(mesh);
          });
          for (let meshIndex = 0; meshIndex < displayMeshes.length; meshIndex += 1) {
            const mesh = displayMeshes[meshIndex];
            if (!mesh.isMesh || !mesh.geometry || Array.isArray(mesh.material) || (mesh as THREE.SkinnedMesh).isSkinnedMesh) continue;
            if (/^(HIT_|UNIT_)/i.test(mesh.name)) continue;
            const fullName = hierarchyName(mesh);
            if (/INNER[_\s-]?GLASS|GLASS[_\s-]?INNER/i.test(fullName)) continue;
            const layer = objectLayer(mesh);
            const physicalMaterial = mesh.material as THREE.MeshStandardMaterial & { transmission?: number };
            if (projectSlug === "targa-island" && physicalMaterial.name === "Palm_Leaf") continue;
            const transparent = /GLASS|VITRE|WINDOW/i.test(`${fullName} ${physicalMaterial.name}`)
              || physicalMaterial.transparent
              || physicalMaterial.opacity < 0.98
              || (physicalMaterial.transmission || 0) > 0;
            const authoredTransparent = /Water|Safety_Net/i.test(physicalMaterial.name);
            const material = transparent && !authoredTransparent ? glassMaterial(mesh.material) : refinedFinish(mesh.material);
            if (projectSlug === "targa-island" && mobileGpu && !compatibilityMode && mobileFinishKind(material.name)) projectMobileFinishUV(mesh);
            // The shipped Targa variant is already merged offline. Keep its
            // existing buffers instead of cloning and merging them on every visit.
            if (asset.optimized) {
              const display = (mesh as THREE.InstancedMesh).isInstancedMesh ? mesh.clone(false) : new THREEJS.Mesh(mesh.geometry, material);
              display.material = material;
              display.position.set(0,0,0); display.quaternion.identity(); display.scale.set(1,1,1); display.updateMatrix();
              display.applyMatrix4(mesh.matrixWorld);
              if ((display as THREE.InstancedMesh).isInstancedMesh) {
                // Recompute aggregate bounds after cloning GPU instances so distant
                // parts of a batch cannot disappear when the camera approaches it.
                (display as THREE.InstancedMesh).computeBoundingBox();
                (display as THREE.InstancedMesh).computeBoundingSphere();
              }
              display.renderOrder = transparent ? 20 : 0;
              display.castShadow = !transparent;
              display.receiveShadow = !transparent;
              optimizedRoot.add(display);
              registerLayer(display, layer);
              continue;
            }
            const attributes = Object.keys(mesh.geometry.attributes).sort().join(",");
            // Opaque geometry can be merged very aggressively. Transparent panes
            // stay in facade/floor chunks so Three.js can depth-sort them correctly.
            const spatialChunk = transparent ? glassChunk(fullName) : "SOLID";
            const signature = `${material.uuid}|${layer}|${spatialChunk}|${attributes}|${mesh.geometry.index ? "i" : "n"}`;
            const transformed = mesh.geometry.clone();
            transformed.applyMatrix4(mesh.matrixWorld);
            const group = groups.get(signature);
            if (group) group.geometries.push(transformed);
            else groups.set(signature, { geometries: [transformed], material, layer, transparent });
            // Do not lock the page while thousands of Blender nodes are prepared.
            if (meshIndex > 0 && meshIndex % 240 === 0) {
              await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
              if (disposed) return;
            }
          }

          let groupIndex = 0;
          for (const group of groups.values()) {
            if (disposed) return;
            const merged = group.geometries.length === 1 ? group.geometries[0] : mergeGeometries(group.geometries, false);
            if (!merged) {
              group.geometries.forEach((geometry) => {
                const mesh = new THREEJS.Mesh(geometry, group.material);
                mesh.castShadow = !group.transparent;
                mesh.receiveShadow = !group.transparent;
                mesh.frustumCulled = true;
                mesh.renderOrder = group.transparent ? 20 : 0;
                optimizedRoot.add(mesh);
                registerLayer(mesh, group.layer);
              });
            } else {
              group.geometries.forEach((geometry) => { if (geometry !== merged) geometry.dispose(); });
              const mesh = new THREEJS.Mesh(merged, group.material);
              mesh.castShadow = !group.transparent;
              mesh.receiveShadow = !group.transparent;
              mesh.frustumCulled = true;
              mesh.renderOrder = group.transparent ? 20 : 0;
              optimizedRoot.add(mesh);
              registerLayer(mesh, group.layer);
            }
            groupIndex += 1;
            if (groupIndex % 12 === 0) await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
          }
          optimizedRoot.position.copy(center).multiplyScalar(-1);
          scene.add(optimizedRoot);
          // Reuse the authored garden, pool and furniture; no building geometry.
          const residenceLandscape = new THREEJS.Group();
          residenceLandscape.name = "Residence_ground_and_pool";
          residenceLandscape.position.copy(optimizedRoot.position);
          if (projectSlug === "miraya") {
            optimizedRoot.children.forEach(object => {
              const mesh = object as THREE.Mesh;
              if (!mesh.isMesh || Array.isArray(mesh.material)) return;
              if (!/_(Lawn|Deep_blue_water|Deep_teal_tiles|Ivory_pool_paving|Shrub_deep|Shrub_light|Shrub_olive|Palm_leaves|Palm_trunk|Grey_linen|Dark_furniture|Charcoal_parasols|Cars|Parking)$/.test(mesh.material.name)) return;
              // The non-instanced palm batch belongs to rooftop planters.
              if (/_Palm_leaves$/.test(mesh.material.name) && !(mesh as THREE.InstancedMesh).isInstancedMesh) return;
              const gardenMesh = mesh.clone(false);
              if (/_Ivory_pool_paving$/.test(mesh.material.name)) {
                // This material is also used on roofs: retain only ground triangles.
                const geometry = mesh.geometry.clone();
                const positions = geometry.attributes.position, indices = geometry.index;
                const groundIndices: number[] = [];
                const point = new THREEJS.Vector3();
                mesh.updateMatrix();
                for (let i = 0; i < (indices?.count ?? positions.count); i += 3) {
                  const triangle = [0,1,2].map(k => indices ? indices.getX(i+k) : i+k);
                  if (triangle.every(index => point.fromBufferAttribute(positions,index).applyMatrix4(mesh.matrix).y <= .1)) groundIndices.push(...triangle);
                }
                geometry.setIndex(groundIndices);
                gardenMesh.geometry = geometry;
              }
              // Fine foliage shadows cost much more than they contribute at this scale.
              if (/_Shrub_|_Palm_leaves$/.test(mesh.material.name)) {
                gardenMesh.castShadow = false;
                mesh.castShadow = false;
              }
              residenceLandscape.add(gardenMesh);
            });
          }
          if (projectSlug === "targa-island") {
            optimizedRoot.children.forEach(object => {
              const mesh = object as THREE.Mesh;
              if (!mesh.isMesh || Array.isArray(mesh.material)) return;
              const name = mesh.material.name;
              if (!/^(Paving|Road|Landscape|Courtyard_Travertine_Ivory|Courtyard_Grout|Courtyard_Tile_Inlay|Pool_Mosaic_Turquoise|Pool_Water_PBR|Pool_Edge_Travertine|Palm_Trunk|Palm_Leaf)$/.test(name)) return;
              const gardenMesh = mesh.clone(false);
              // Paving, planting and water batches also contain rooftop features.
              // Keep only authored ground triangles, while retaining whole palms.
              const ceiling = /^Palm_/.test(name) ? 7 : .35;
              const positions = mesh.geometry.attributes.position, indices = mesh.geometry.index;
              const groundIndices: number[] = [];
              const point = new THREEJS.Vector3();
              mesh.updateMatrix();
              for (let i = 0; i < (indices?.count ?? positions.count); i += 3) {
                const a = indices ? indices.getX(i) : i;
                const b = indices ? indices.getX(i + 1) : i + 1;
                const c = indices ? indices.getX(i + 2) : i + 2;
                if ([a,b,c].every(index => point.fromBufferAttribute(positions,index).applyMatrix4(mesh.matrix).y <= ceiling)) groundIndices.push(a,b,c);
              }
              if (!groundIndices.length) return;
              // Share GPU vertex buffers with the overview; only the index is new.
              const geometry = new THREEJS.BufferGeometry();
              for (const [key, attribute] of Object.entries(mesh.geometry.attributes)) geometry.setAttribute(key, attribute);
              geometry.setIndex(groundIndices);
              gardenMesh.geometry = geometry;
              gardenMesh.castShadow = false;
              residenceLandscape.add(gardenMesh);
            });
          }
          if (projectSlug === "targa-island") {
            const privatePools = createTargaPrivatePools(THREEJS, proceduralMaterials);
            optimizedRoot.add(privatePools);
            // The same gardens remain visible when a storey is isolated.
            residenceLandscape.add(privatePools.clone(true));
            const foliage = createTargaFoliage(THREEJS);
            optimizedRoot.add(foliage);
            residenceLandscape.add(foliage.clone(false));
          }
          residenceLandscape.visible = false;
          scene.add(residenceLandscape);
          if (!asset.optimized) {
            const sourceGeometries = new Set(displayMeshes.map((mesh) => mesh.geometry));
            sourceGeometries.forEach((geometry) => geometry.dispose());
          }
          if (!floorMap) applyLayerVisibility(modelLayerRef.current);

          const width = Math.max(1, mount.clientWidth);
          const height = Math.max(1, mount.clientHeight);
          const aspect = width / height;
          const verticalFov = THREEJS.MathUtils.degToRad(camera.fov);
          // Fit the full authored bounds, with a margin for edge markers.
          const overviewDistanceFor = (heading: THREE.Vector3, viewportAspect: number) =>
            framingDistance(size.toArray(), heading.toArray(), viewportAspect, verticalFov, .90, .90);
          const target = new THREEJS.Vector3(0, 0, 0);
          const direction = new THREEJS.Vector3(...architecturalHeading(aspect)).normalize();
          const distance = overviewDistanceFor(direction, aspect);
          const cameraPosition = target.clone().addScaledVector(direction, distance);
          const cameraHome: [number, number, number] = [cameraPosition.x, cameraPosition.y, cameraPosition.z];
          const targetHome: [number, number, number] = [target.x, target.y, target.z];
          // Keep depth precision for closely spaced architectural surfaces at every zoom.
          camera.near = Math.max(0.05, maxDimension / 500);
          camera.far = maxDimension * 6;
          camera.updateProjectionMatrix();
          camera.position.set(...cameraHome);
          controls.target.set(...targetHome);
          controls.minDistance = maxDimension * 0.16;
          controls.maxDistance = maxDimension * 3.2;
          controls.update();
          homeRef.current = { camera: cameraHome, target: targetHome };
          let floorRoot: THREE.Group | null = null;
          const floorRoots = new Map<string, THREE.Group>();
          const floorDownloads = new Map<string, Promise<THREE.Group>>();
          const floorBuffers = new Map<string, Promise<ArrayBuffer>>();
          const fetchFloor = (path: string) => {
            if (!floorBuffers.has(path)) floorBuffers.set(path,loadCompressedModel(path,downloadController.signal,()=>{}).catch(error => { floorBuffers.delete(path); throw error; }));
            return floorBuffers.get(path)!;
          };
          floorPrefetchRef.current = layer => {
            if (!floorMap || projectSlug !== "miraya") return;
            const path = floorMap.assets?.[layer] || floorMap.asset;
            if (!path || floorRoots.has(path) || floorDownloads.has(path)) return;
            void fetchFloor(path).catch(()=>{});
          };
          let activeFloor: THREE.Object3D | null = null;
          let displayedLayer = "ROOF";
          let floorRequest = 0;
          const visibleStoreys = new Map<string, THREE.Object3D>();
          let fadingMeshes: {mesh: THREE.Mesh; original: THREE.Material; fade: THREE.Material; opacity: number}[] = [];
          let delayedCaps: THREE.Object3D[] = [];
          let motionEntries: {object: THREE.Object3D; from: number; to: number; hide: boolean; selected: boolean}[] = [];
          const finishFloorMotion = () => {
            floorMotionTick = null;
            markerVerticalOffset = 0;
            for (const entry of motionEntries) {
              entry.object.position.y = entry.to;
              if (entry.hide) entry.object.visible = false;
            }
            motionEntries = [];
            for (const {mesh, original, fade} of fadingMeshes) {
              mesh.material = original;
              fade.dispose();
            }
            fadingMeshes = [];
            delayedCaps.forEach(cap => { cap.visible = true; });
            delayedCaps = [];
            stageShadow.visible = displayedLayer !== "ROOF" && !residenceLandscape.visible;
            unitOutlines.visible = true;
            renderer!.shadowMap.needsUpdate = true;
            setFloorMotion(""); needsRender = true;
          };
          const animateStack = (previous: string, next: string) => {
            if (previous === next || previous === "VILLAS" || next === "VILLAS" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
              finishFloorMotion(); return;
            }
            const started = performance.now();
            const duration = mobileGpu ? 360 : 460;
            stageShadow.visible = false; unitOutlines.visible = false;
            setFloorMotion(`${floorLabel(previous)} → ${floorLabel(next)}`);
            floorMotionTick = now => {
              const t = Math.min(1, (now - started) / duration);
              const ease = smoothStep(t);
              for (const entry of motionEntries) {
                entry.object.position.y = entry.from + (entry.to - entry.from) * ease;
                if (entry.selected) markerVerticalOffset = entry.object.position.y - entry.to;
              }
              // Let the lower roof clear the departing slab before revealing it.
              delayedCaps.forEach(cap => { cap.visible = t > .16; });
              const fadeAmount = 1 - smoothStep((t - .12) / .88);
              fadingMeshes.forEach(({fade, opacity}) => { fade.opacity = opacity * fadeAmount; });
              needsRender = true;
              if (t === 1) finishFloorMotion();
            };
          };
          const fitFloor = (object: THREE.Object3D, moveCamera = true) => {
            const bounds = new THREEJS.Box3();
            if (visibleStoreys.size) visibleStoreys.forEach(storey => bounds.union(new THREEJS.Box3().setFromObject(storey)));
            else bounds.setFromObject(object);
            const extent = bounds.getSize(new THREEJS.Vector3());
            const focus = bounds.getCenter(new THREEJS.Vector3());
            const heading = new THREEJS.Vector3(...architecturalHeading(camera.aspect)).normalize();
            const distance = framingDistance(extent.toArray(), heading.toArray(), camera.aspect, verticalFov, .90, .90);
            currentOverview = { position: focus.clone().addScaledVector(heading, distance), target: focus };
            if (moveCamera) resetViewRef.current();
          };
          refit = () => { if (!floorMotionTick) { if (focusedBlockRef.current) blockFocusRef.current(focusedBlockRef.current); else if (activeFloor) fitFloor(activeFloor); else {
              const heading = new THREEJS.Vector3(...architecturalHeading(camera.aspect)).normalize();
              const distance = overviewDistanceFor(heading, camera.aspect);
              currentOverview={position:target.clone().addScaledVector(heading,distance),target:target.clone()};
              homeRef.current={camera:currentOverview.position.toArray() as [number,number,number],target:target.toArray() as [number,number,number]};
              resetViewRef.current();
            } } };
          let currentOverview = { position: camera.position.clone(), target: controls.target.clone() };
          const highlight = new THREEJS.Group();
          const unitOutlines = new THREEJS.Group();
          const stageShadow = new THREEJS.Mesh(new THREEJS.PlaneGeometry(maxDimension * 3, maxDimension * 3), new THREEJS.ShadowMaterial({ opacity: 0.14 }));
          stageShadow.rotation.x = -Math.PI / 2;
          stageShadow.position.y = -center.y - 0.025;
          stageShadow.receiveShadow = true;
          stageShadow.visible = false;
          scene.add(highlight, unitOutlines, stageShadow);
          const clearOutlines = () => {
            unitOutlines.children.forEach(child => {
              const line = child as THREE.LineSegments;
              line.geometry.dispose();
              (line.material as THREE.Material).dispose();
            });
            unitOutlines.clear();
          };
          const clearHighlight = () => {
            highlight.children.forEach((child) => {
              const mesh = child as THREE.Mesh;
              mesh.geometry?.dispose();
              (mesh.material as THREE.Material)?.dispose();
            });
            highlight.clear();
          };
          const selectionReturn = createSelectionReturn();
          unitFocusRef.current = (id, restoreView = false) => {
            if (floorMotionTick) finishFloorMotion();
            clearHighlight();
            if (id === null) {
              const previous = selectionReturn.clear(restoreView);
              if (previous) flyTo(new THREEJS.Vector3(...previous.position), new THREEJS.Vector3(...previous.target));
              needsRender = true;
              return;
            }
            const unit = id === null ? null : unitsById.get(id);
            const info = unit && unitOnFloor(floorMap, unit.unitNumber, modelLayerRef.current);
            if (!info || !floorMap) { needsRender = true; return; }
            // If a floor/block is still flying into view, return to its intended
            // framing instead of an arbitrary intermediate animation frame.
            selectionReturn.remember({
              position: (cameraFlight?.to ?? camera.position).toArray() as [number, number, number],
              target: (cameraFlight?.targetTo ?? controls.target).toArray() as [number, number, number],
            });
            const [bottom, top] = floorMap.floors[modelLayerRef.current];
            const villaView = projectSlug === "miraya" && modelLayerRef.current === "VILLAS";
            const y = (villaView ? info.anchor[1] - .30 : top) - floorBase(floorMap.floors, modelLayerRef.current) - center.y + (projectSlug === "miraya" ? .075 : .04);
            if (villaView) {
              const points = info.parts;
              const width = Math.max(...points.map(p=>p[2]))-Math.min(...points.map(p=>p[0]));
              const depth = Math.max(...points.map(p=>p[3]))-Math.min(...points.map(p=>p[1]));
              const focus = new THREEJS.Vector3(info.anchor[0]-center.x,y-2.5,info.anchor[2]-center.z);
              const heading = new THREEJS.Vector3(.6,.85,1).normalize();
              const distance = framingDistance([width,7,depth],heading.toArray(),camera.aspect,verticalFov,.65,mobileGpu ? .42 : .62);
              flyTo(focus.clone().addScaledVector(heading,Math.max(distance,maxDimension*.16)),focus);
            }
            if (!villaView) {
              const points = info.polygons?.flat() || info.parts.flatMap(([x0,z0,x1,z1]) => [[x0,z0],[x1,z1]]);
              if (points.length) {
                const width = Math.max(...points.map(p=>p[0])) - Math.min(...points.map(p=>p[0]));
                const depth = Math.max(...points.map(p=>p[1])) - Math.min(...points.map(p=>p[1]));
                const focus = new THREEJS.Vector3(info.anchor[0]-center.x,y-1,info.anchor[2]-center.z);
                const heading = new THREEJS.Vector3(.28,1.3,1).normalize();
                const distance = framingDistance([width,3,depth],heading.toArray(),camera.aspect,verticalFov,.65,mobileGpu ? .42 : .6);
                flyTo(focus.clone().addScaledVector(heading,Math.max(distance,maxDimension*.16)),focus);
              }
            }
            const tint = unit.status === "SOLD" ? 0xb44846 : unit.status === "RESERVED" ? 0xb48632 : 0x29836a;
            const polygons = info.polygons || info.parts.map(([x0,z0,x1,z1]) => [[x0,z0],[x1,z0],[x1,z1],[x0,z1]]);
            for (const polygon of polygons) {
              const shape = new THREEJS.Shape(polygon.map(([x,z]) => new THREEJS.Vector2(x-center.x, center.z-z)));
              const panel = new THREEJS.Mesh(new THREEJS.ShapeGeometry(shape), new THREEJS.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.26, depthWrite: false, side: THREEJS.DoubleSide }));
              panel.rotation.x = -Math.PI / 2;
              panel.position.y = y;
              panel.renderOrder = 24;
              highlight.add(panel);
              const points = [...polygon, polygon[0]].map(([x,z]) => new THREEJS.Vector3(x-center.x, y+0.02, z-center.z));
              const line = new THREEJS.Line(new THREEJS.BufferGeometry().setFromPoints(points), new THREEJS.LineBasicMaterial({ color: tint, depthTest: false }));
              line.renderOrder = 25;
              highlight.add(line);
            }
            needsRender = true;
          };
          resetViewRef.current = () => flyTo(currentOverview.position, currentOverview.target);
          blockFocusRef.current = block => {
            if (floorMotionTick) finishFloorMotion();
            if (!block || !floorMap) { resetViewRef.current(); return; }
            const bounds = new THREEJS.Box3();
            const layer = modelLayerRef.current;
            const base = floorBase(floorMap.floors, layer);
            for (const unit of units) {
              if (residenceBlock(unit.unitNumber) !== block) continue;
              const info = unitOnFloor(floorMap, unit.unitNumber, layer);
              if (!info) continue;
              const polygons = info.polygons || info.parts.map(([x0,z0,x1,z1]) => [[x0,z0],[x1,z1]]);
              for (const polygon of polygons) for (const [x,z] of polygon) {
                bounds.expandByPoint(new THREEJS.Vector3(x-center.x,-center.y,z-center.z));
                bounds.expandByPoint(new THREEJS.Vector3(x-center.x,info.anchor[1]-base-center.y,z-center.z));
              }
            }
            if (bounds.isEmpty()) return;
            const extent = bounds.getSize(new THREEJS.Vector3());
            const focus = bounds.getCenter(new THREEJS.Vector3());
            const heading = new THREEJS.Vector3(.28,1.5,1).normalize();
            const distance = framingDistance(extent.toArray(),heading.toArray(),camera.aspect,verticalFov,.84,mobileGpu ? .51 : .70);
            flyTo(focus.clone().addScaledVector(heading,Math.max(distance,maxDimension*.16)),focus);
          };
          floorSceneRef.current = async (layer) => {
            if (!floorMap || !renderer) return;
            const request = ++floorRequest;
            setFloorError("");
            finishFloorMotion();
            if (layer === "ROOF") {
              residenceLandscape.visible = false;
              const previousLayer = displayedLayer;
              visibleStoreys.clear();
              setFloorLoading(false);
              floorRoots.forEach(root => { root.visible = false; });
              optimizedRoot.visible = true;
              displayedLayer = "ROOF";
              activeFloor = null;
              stageShadow.visible = false;
              clearHighlight();
              clearOutlines();
              const overviewHeading = new THREEJS.Vector3(...architecturalHeading(camera.aspect)).normalize();
              const overviewDistance = overviewDistanceFor(overviewHeading, camera.aspect);
              currentOverview = { position: target.clone().addScaledVector(overviewHeading, overviewDistance), target: target.clone() };
              resetViewRef.current();
              const baseY = optimizedRoot.position.y;
              const fromY = baseY + Math.max(3, maxDimension * .025);
              optimizedRoot.position.y = fromY;
              motionEntries = [{object: optimizedRoot, from: fromY, to: baseY, hide: false, selected: false}];
              animateStack(previousLayer, "ROOF");
              renderer.shadowMap.needsUpdate = true;
              needsRender = true;
              return;
            }
            try {
              const requestedLayers = stackLayers(floorMap.floors, layer);
              // Load all required storeys concurrently, retaining cached geometry on switches.
              await Promise.all(requestedLayers.map(async loadLayer => {
              const floorAsset = floorMap.assets?.[loadLayer] || floorMap.asset;
              if (!floorRoots.has(floorAsset)) {
                setFloorLoading(true);
                if (!floorDownloads.has(floorAsset)) floorDownloads.set(floorAsset, fetchFloor(floorAsset).then(buffer => loader.parseAsync(buffer, "")).finally(() => floorBuffers.delete(floorAsset)).then(result => {
                  const root = result.scene;
                  root.updateMatrixWorld(true);
                  root.traverse(object => {
                    const mesh = object as THREE.Mesh;
                    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
                    const glass = /GLASS|VITRE|WINDOW/i.test(`${mesh.name} ${mesh.material.name}`) || mesh.material.transparent;
                    if (glass && !/Water|Safety_Net/i.test(mesh.material.name)) mesh.material = glassMaterial(mesh.material);
                    else mesh.material = refinedFinish(mesh.material);
                    if (projectSlug === "targa-island" && mobileGpu && !compatibilityMode && mobileFinishKind(mesh.material.name)) projectMobileFinishUV(mesh);
                    mesh.castShadow = !glass;
                    mesh.receiveShadow = !glass;
                    mesh.renderOrder = glass ? 20 : 0;
                  });
                  // One roof mesh per loaded storey, following the authored block perimeter.
                  // No textures, extra downloads, or individual apartment roof tiles.
                  if (projectSlug === "miraya" && loadLayer in mirayaRoofs) {
                    const outlines = mirayaRoofs[loadLayer as keyof typeof mirayaRoofs];
                    const vertices: number[] = [];
                    const y = floorMap.floors[loadLayer][1] + .055;
                    for (const {outline} of outlines) {
                      const contour = outline.map(([x,z]) => new THREEJS.Vector2(x,-z));
                      for (const triangle of THREEJS.ShapeUtils.triangulateShape(contour, [])) {
                        for (const i of triangle) vertices.push(contour[i].x,y,-contour[i].y);
                      }
                      // A slim perimeter fascia closes the cut without revealing room divisions.
                      outline.forEach(([x,z],i) => {
                        const [nx,nz] = outline[(i+1)%outline.length];
                        vertices.push(x,y,z, nx,y,nz, nx,y-.12,nz, x,y,z, nx,y-.12,nz, x,y-.12,z);
                      });
                    }
                    const geometry = new THREEJS.BufferGeometry();
                    geometry.setAttribute("position",new THREEJS.Float32BufferAttribute(vertices,3));
                    geometry.computeVertexNormals();
                    const roof = new THREEJS.Mesh(geometry,new THREEJS.MeshStandardMaterial({color:0xd6c9b4,roughness:.94,metalness:0,side:THREEJS.DoubleSide}));
                    roof.name = "Miraya_continuous_roof";
                    roof.receiveShadow = true;
                    root.getObjectByName(loadLayer)?.add(roof);
                  }
                  if (disposed) {
                    root.traverse(object => { const mesh = object as THREE.Mesh; if (mesh.isMesh) { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); } });
                    throw new Error("Viewer closed");
                  }
                  root.position.copy(center).multiplyScalar(-1);
                  root.visible = false;
                  scene.add(root);
                  floorRoots.set(floorAsset, root);
                  return root;
                }).catch(reason => { floorDownloads.delete(floorAsset); throw reason; }));
                await floorDownloads.get(floorAsset);
              }
              }));
              if (disposed || request !== floorRequest || modelLayerRef.current !== layer) return;
              const previousStoreys = new Map(visibleStoreys);
              visibleStoreys.clear();
              const floorAsset = floorMap.assets?.[layer] || floorMap.asset;
              floorRoot = floorRoots.get(floorAsset)!;
              const root = floorRoot;
              activeFloor = null;
              root.visible = true;
              optimizedRoot.visible = false;
              residenceLandscape.visible = layer !== "VILLAS";
              stageShadow.visible = true;
              clearOutlines();
              const outlineVertices: number[] = [];
              const capY = floorMap.floors[layer][1] - floorBase(floorMap.floors, layer) - center.y + 0.022;
              for (const unit of hasArchitectPlan || projectSlug === "miraya" ? [] : units) {
                const unitFloor = unitOnFloor(floorMap, unit.unitNumber, layer);
                if (!unitFloor) continue;
                for (const [x0,z0,x1,z1] of unitFloor.parts) {
                  const corners = [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
                  corners.forEach(([x,z],i) => { const [nx,nz] = corners[(i+1)%4]; outlineVertices.push(x-center.x,capY,z-center.z,nx-center.x,capY,nz-center.z); });
                }
              }
              const outlineGeometry = new THREEJS.BufferGeometry();
              outlineGeometry.setAttribute("position", new THREEJS.Float32BufferAttribute(outlineVertices, 3));
              unitOutlines.add(new THREEJS.LineSegments(outlineGeometry, new THREEJS.LineBasicMaterial({ color: 0x8e7b5b, transparent: true, opacity: 0.27, depthWrite: false })));
              // Altarys Palm Resort : chaque appartement prend la couleur de sa catégorie de prix.
              if (projectSlug === "miraya" && layer !== "VILLAS") {
                const tintY = floorMap.floors[layer][1] - floorBase(floorMap.floors, layer) - center.y + .06;
                for (const unit of units) {
                  const pricing = palmUnitPricing(unit.unitNumber);
                  const unitFloor = pricing && unitOnFloor(floorMap, unit.unitNumber, layer);
                  if (!pricing || !unitFloor) continue;
                  const polygons = unitFloor.polygons || unitFloor.parts.map(([x0,z0,x1,z1]) => [[x0,z0],[x1,z0],[x1,z1],[x0,z1]]);
                  for (const polygon of polygons) {
                    const shape = new THREEJS.Shape(polygon.map(([x,z]) => new THREEJS.Vector2(x-center.x, center.z-z)));
                    const panel = new THREEJS.Mesh(new THREEJS.ShapeGeometry(shape), new THREEJS.MeshBasicMaterial({ color: pricing.category.color, transparent: true, opacity: 0.55, depthWrite: false, side: THREEJS.DoubleSide }));
                    panel.rotation.x = -Math.PI / 2;
                    panel.position.y = tintY;
                    panel.renderOrder = 22;
                    unitOutlines.add(panel);
                  }
                }
              }
              const nextSet = new Set(requestedLayers);
              const descending = displayedLayer !== "ROOF" && displayedLayer !== "VILLAS" && layer !== "VILLAS"
                && floorMap.floors[layer][0] < floorMap.floors[displayedLayer][0];
              motionEntries = [];
              const lift = Math.max(2, maxDimension * .022);
              floorRoots.forEach(cachedRoot => {
                cachedRoot.visible = false;
                cachedRoot.traverse(object => {
                  if (!floorMap.floors[object.name]) return;
                  const wanted = nextSet.has(object.name);
                  const wasVisible = previousStoreys.has(object.name);
                  const restY = -floorBase(floorMap.floors, object.name);
                  object.position.y = restY;
                  object.visible = wanted || wasVisible;
                  if (object.visible) cachedRoot.visible = true;
                  const cap = object.getObjectByName("Miraya_continuous_roof");
                  if (cap) {
                    cap.visible = object.name === layer || (descending && object.name === displayedLayer);
                    if (descending && object.name === layer) {
                      cap.visible = false;
                      delayedCaps.push(cap);
                    }
                  }
                  if (wanted) {
                    visibleStoreys.set(object.name, object);
                    if (object.name === layer) activeFloor = object;
                    // Existing lower storeys stay exactly in place throughout the transition.
                    if (!wasVisible) motionEntries.push({object, from: restY + lift, to: restY, hide: false, selected: object.name === layer});
                  } else if (wasVisible) {
                    motionEntries.push({object, from: restY, to: restY + lift, hide: true, selected: false});
                    if (descending) object.traverse(child => {
                      const mesh = child as THREE.Mesh;
                      if (!mesh.isMesh || Array.isArray(mesh.material)) return;
                      const original = mesh.material;
                      const fade = original.clone();
                      fade.transparent = true;
                      fade.depthWrite = false;
                      mesh.material = fade;
                      fadingMeshes.push({mesh, original, fade, opacity: original.opacity});
                    });
                  }
                });
                cachedRoot.updateMatrixWorld(true);
              });
              // Reframe both directions so a previous zoom or drag cannot leave the next floor distant.
              if (activeFloor) fitFloor(activeFloor);
              for (const entry of motionEntries) {
                entry.object.position.y = entry.from;
                if (entry.selected) markerVerticalOffset = entry.from - entry.to;
              }
              const previousLayer = displayedLayer;
              displayedLayer = layer;
              animateStack(previousLayer, layer);
              clearHighlight();
              setFloorLoading(false);
              renderer.shadowMap.needsUpdate = true;
              needsRender = true;
            } catch {
              if (!disposed && request === floorRequest && modelLayerRef.current === layer) {
                setFloorLoading(false);
                setFloorError(fr ? "Ce niveau n’a pas pu être chargé. Réessayez." : "This floor could not be loaded. Try again.");
              }
            }
          };
          if (floorMap) void floorSceneRef.current(modelLayerRef.current);
          renderer!.shadowMap.needsUpdate = true;
          setProgress(100);
          setReady(true);
          needsRender = true;
          } catch {
            if (!disposed) setError(fr ? "La maquette est trop complexe ou endommagée." : "This model is too complex or damaged.");
          }
        };
        const failModel = () => { if (!disposed) setError(fr ? "Impossible de charger cette maquette." : "Unable to load this model."); };
        const loadOriginal = () => loader.load(modelSource, prepareModel, (event) => {
          if (!disposed && event.total) setProgress(Math.min(85, Math.round(event.loaded / event.total * 85)));
        }, failModel);
        if (download) {
          void download.then((result) => {
            if (disposed) return;
            if (!result.buffer) { loadOriginal(); return; }
            loader.parse(result.buffer, "", prepareModel, () => { if (!disposed) loadOriginal(); });
          });
        } else loadOriginal();

        let previousWidth=0,previousHeight=0;
        const resize = () => {
          if (!mount || !renderer) return;
          const width = Math.max(1, mount.clientWidth);
          const height = Math.max(1, mount.clientHeight);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          restingPixelRatio = modelRestingPixelRatio(window.devicePixelRatio || 1, mobileGpu, compatibilityMode, width, height);
          renderer.setSize(width, height, false);
          architecturalRenderer?.resize(width, height);
          // Safari toolbar expansion changes height while a user is exploring.
          // Update the renderer without resetting the chosen orbit/zoom each time.
          const majorResize=!previousWidth || Math.abs(width-previousWidth)>2 || Math.abs(height-previousHeight)/Math.max(1,previousHeight)>.25;
          previousWidth=width;previousHeight=height;
          if(majorResize)refit?.();
          needsRender = true;
        };
        observer = new ResizeObserver(resize);
        observer.observe(mount);
        resize();

        let wasMoving = false;
        const animate = () => {
          if (disposed || !renderer) return;
          floorMotionTick?.(performance.now());
          if (cameraFlight) {
            const t = Math.min(1, (performance.now() - cameraFlight.start) / 650);
            const ease = t * t * (3 - 2 * t);
            camera.position.lerpVectors(cameraFlight.from, cameraFlight.to, ease);
            controls.target.lerpVectors(cameraFlight.targetFrom, cameraFlight.targetTo, ease);
            needsRender = true;
            if (t === 1) cameraFlight = null;
          }
          const controlsChanged = controls.update();
          const moving = Boolean(floorMotionTick || cameraFlight || controlsChanged);
          if (wasMoving && !moving) needsRender = true;
          wasMoving = moving;
          const desiredPixelRatio = moving && floorMap
            ? Math.min(restingPixelRatio, mobileGpu ? 2 : 1.5) : restingPixelRatio;
          if (desiredPixelRatio !== renderedPixelRatio) {
            renderer.setPixelRatio(desiredPixelRatio);
            renderedPixelRatio = desiredPixelRatio;
            needsRender = true;
          }
          if (needsRender || controlsChanged) {
            if (architecturalRenderer && !moving) {
              try { architecturalRenderer.render(); }
              catch (effectError) {
                console.warn("Optional model effects disabled", effectError);
                const failedEffects = architecturalRenderer;
                architecturalRenderer = null;
                try { failedEffects.dispose(); } catch { /* keep direct rendering */ }
                renderer.setRenderTarget(null);
                renderer.render(scene, camera);
              }
            } else renderer.render(scene, camera);
            const projected = new THREEJS.Vector3();
            const width = mountRef.current!.clientWidth, height = mountRef.current!.clientHeight;
            blockMarkerRefs.current.forEach((marker, block) => {
              const anchors = units.filter(unit => residenceBlock(unit.unitNumber) === block).map(unit => unitAnchorsRef.current.get(`${unit.id}:${modelLayerRef.current}`)).filter((point): point is THREE.Vector3 => Boolean(point));
              marker.style.visibility = "hidden";
              if (!anchors.length) return;
              projected.set(0,0,0); anchors.forEach(anchor => projected.add(anchor)); projected.divideScalar(anchors.length); projected.y += markerVerticalOffset; projected.project(camera);
              if (projected.z <= -1 || projected.z >= 1 || Math.abs(projected.x) > .96 || Math.abs(projected.y) > .96) return;
              marker.style.left = `${(projected.x*.5+.5)*width + mount.offsetLeft}px`;
              marker.style.top = `${(-projected.y*.5+.5)*height + mount.offsetTop}px`;
              marker.style.visibility = "visible";
            });
            unitMarkerRefs.current.forEach((marker, id) => {
              marker.style.visibility = "hidden";
              const anchor = unitAnchorsRef.current.get(`${id}:${modelLayerRef.current}`);
              if (!anchor) return;
              projected.copy(anchor); projected.y += markerVerticalOffset; projected.project(camera);
              if (modelLayerRef.current === "ROOF" || projected.z <= -1 || projected.z >= 1 || Math.abs(projected.x) > .98 || Math.abs(projected.y) > .98) return;
              // Project the fixed model-space anchor directly. Never move a unit
              // sideways to resolve screen-space collisions during camera motion.
              marker.style.left = `${(projected.x * .5 + .5) * width + mount.offsetLeft}px`;
              marker.style.top = `${(-projected.y * .5 + .5) * height + mount.offsetTop}px`;
              marker.style.visibility = "visible";
            });
            needsRender = false;
          }
          frame = requestAnimationFrame(animate);
        };
        initializationStage = "render";
        animate();
      } catch (cause) {
        console.error("Model viewer initialization failed", cause);
        if (!disposed && retry === 0) {
          // One automatic recovery; the effect cleanup releases the failed GPU context.
          setRetry(1);
        } else if (!disposed) {
          const detail = cause instanceof Error ? cause.message.slice(0, 180) : "Unknown error";
          setError(`${fr ? "Le moteur 3D n’a pas pu démarrer" : "The 3D engine could not start"} (${initializationStage}). ${detail}`);
        }
      }
    })();

    return () => {
      disposed = true;
      downloadController.abort();
      cancelAnimationFrame(frame);
      observer?.disconnect();
      controlsRef.current?.dispose();
      requestRenderRef.current = () => undefined;
      floorSceneRef.current = async () => undefined;
      floorPrefetchRef.current = () => undefined;
      unitFocusRef.current = () => undefined;
      cancelCameraFlightRef.current = () => undefined;
      resetViewRef.current = () => undefined;
      blockFocusRef.current = () => undefined;
      environmentTarget?.dispose();
      finishTextures.forEach(texture => texture.dispose());
      architecturalRenderer?.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      roofNodesRef.current = [];
      floorNodesRef.current.clear();
      unitAnchorsRef.current.clear();
      if (activeScene) {
        const geometries = new Set<THREE.BufferGeometry>();
        const materials = new Set<THREE.Material>();
        activeScene.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (!mesh.isMesh && !(object as THREE.Line).isLine) return;
          if (mesh.geometry) geometries.add(mesh.geometry);
          const meshMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          meshMaterials.filter(Boolean).forEach((material) => materials.add(material));
        });
        geometries.forEach((geometry) => geometry.dispose());
        materials.forEach((material) => material.dispose());
        activeScene.clear();
        activeScene = null;
      }
      if (renderer) {
        renderer.renderLists.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      }
    };
  }, [floorLevels, floorMap, fr, hasArchitectPlan, isModel, projectSlug, units, unitsById, url, retry]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
      requestRenderRef.current();
    }
  }, [autoRotate]);

  function zoom(factor: number) {
    if (planMode) { planControlsRef.current?.zoom(factor); return; }
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) {
      setImageView((current) => ({ ...current, zoom: Math.max(0.75, Math.min(3, current.zoom * factor)) }));
      return;
    }
    cancelCameraFlightRef.current();
    camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
    controls.update();
  }

  function reset() {
    focusedBlockRef.current = null; setFocusedBlock(null);
    selectUnit(null, false);
    if (planMode) { planControlsRef.current?.reset(); return; }
    if (cameraRef.current && controlsRef.current) {
      if (floorMap) { resetViewRef.current(); return; }
      cameraRef.current.position.set(...homeRef.current.camera);
      controlsRef.current.target.set(...homeRef.current.target);
      controlsRef.current.update();
    }
    setImageView({ x: 0, y: 0, zoom: 1 });
  }

  return <div className={`model-viewer-shell vx ${floorMap ? "model-premium" : ""} ${planMode ? "show-architect-plan" : ""} ${selectedUnitId !== null ? "has-unit-selection" : ""}` } ref={shellRef}>
    <div className="model-viewer-grid"><i/><i/><i/><i/></div><div className="model-crosshair"><i/><b/></div><div className="model-coordinates"><span>31.6295° N</span><i/><span>007.9811° W</span></div>
    <div className="model-viewer-head vx-bar">
      <BackLink fallback={backHref} fr={fr} className="model-back-link vx-back" feedback/>
      <Link className="viewer-brand model-home-link vx-title" href={langHref("/", lang)} aria-label={fr ? "ALTARYS — Retour à l’accueil" : "ALTARYS — Back to home"} title={fr ? "Retour à l’accueil" : "Back to home"}><span><strong>{projectName}</strong><small>{fr ? "Maquette 3D" : "3D model"}{units.length > 0 && <> · {units.filter(unit => unit.status === "AVAILABLE").length} / {units.length} {fr ? "disponibles" : "available"}</>}</small></span></Link>
      <div className="vx-bar-end">
        {hasPlanView && <div className="model-presentation-switch vx-seg" aria-label={fr ? "Mode de présentation" : "Presentation mode"}><button aria-pressed={!planMode} className={!planMode ? "active" : ""} onClick={() => changePresentation(false)}>3D</button><button aria-pressed={planMode} className={planMode ? "active" : ""} onClick={() => changePresentation(true)}>{hasArchitectPlan ? (fr ? "Plan original" : "Original plan") : "Plan 2D"}</button></div>}
        {fullscreenAvailable && <button className="vx-icon" onClick={toggleFullscreen} aria-label={fullscreen ? (fr ? "Quitter le plein écran" : "Exit fullscreen") : (fr ? "Plein écran" : "Fullscreen")} aria-pressed={fullscreen}><ViewerIcon name="expand"/></button>}
        <a className="vx-cta" href={`${backHref}#enquire`}>{fr ? "Prendre rendez-vous" : "Book a visit"}</a>
      </div>
    </div>

    {units.length > 0 && <HomeJourney project={projectSlug} projectName={projectName} homes={units} fr={fr} ready={ready || !isModel} onSelect={home => void openHome(home)}/>}
    {planMode && modelLayer !== "ROOF" && <ArchitecturalPlanViewer projectSlug={projectSlug} key={modelLayer} ref={planControlsRef} floor={modelLayer} units={units} selectedId={selectedUnitId} onSelect={selectUnit} fr={fr} onGroundFloor={() => selectLayer("RDC")}/>}

    {isModel ? <div className="model-stage" ref={mountRef} /> : <div
      className="model-image-stage"
      onPointerDown={(event) => { dragRef.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerMove={(event) => { if (!dragRef.current) return; const dx = event.clientX - dragRef.current.x; const dy = event.clientY - dragRef.current.y; dragRef.current = { x: event.clientX, y: event.clientY }; setImageView((current) => ({ ...current, x: current.x - dx * 0.28, y: Math.max(-35, Math.min(35, current.y + dy * 0.2)) })); }}
      onPointerUp={() => { dragRef.current = null; }}
      onPointerCancel={() => { dragRef.current = null; }}
      onWheel={(event) => setImageView((current) => ({ ...current, zoom: Math.max(0.75, Math.min(3, current.zoom - event.deltaY * 0.001)) }))}
    >
      <div className="model-image-orbit" style={{ transform: `perspective(1400px) rotateX(${imageView.y}deg) rotateY(${imageView.x}deg) scale(${imageView.zoom})` }}>
        <img src={url || coverImage || ""} alt={title} draggable={false} />
      </div>
      <p>{fr ? "Aperçu interactif · Pour une vraie navigation 3D, téléversez un fichier GLB." : "Interactive preview · Upload a GLB file for full 3D navigation."}</p>
    </div>}

    {blockMode && ready && !floorLoading && !floorError && !focusedBlock && floorBlocks.map(block => <button key={block} className="model-block-marker" ref={element => { if(element) blockMarkerRefs.current.set(block,element); else blockMarkerRefs.current.delete(block); requestRenderRef.current(); }} style={{visibility:"hidden"}} onClick={() => focusBlock(block)} aria-label={`${fr ? "Explorer le bloc" : "Explore block"} ${block}`}><strong>{block}</strong><span>{units.filter(unit => belongsToFloor(unit,modelLayer) && residenceBlock(unit.unitNumber)===block).length} {fr ? "biens" : "homes"}</span><b aria-hidden="true"><DirectionIcon direction="up-right"/></b></button>)}
    {blockMode && focusedBlock && <div className="model-block-navigation vx-panel"><button onClick={() => focusBlock(null)}><DirectionIcon direction="left"/> {fr ? "Tous les blocs" : "All blocks"}</button><strong>{fr ? "Bloc" : "Block"} {focusedBlock}</strong><div aria-label={fr ? "Biens du bloc" : "Homes in this block"}>{units.filter(unit => belongsToFloor(unit,modelLayer) && residenceBlock(unit.unitNumber)===focusedBlock).map(unit => <button key={unit.id} className={`${unit.status.toLowerCase()} ${selectedUnitId===unit.id?"active":""}`} onClick={() => selectUnit(unit.id)} aria-label={`${unitRef(unit.unitNumber)} · ${statusLabel(unit.status)}`} aria-pressed={selectedUnitId===unit.id} style={palmUnitPricing(unit.unitNumber) ? { boxShadow: `inset 0 -3px 0 ${palmUnitPricing(unit.unitNumber)?.category.color}` } : undefined}>{unitRef(unit.unitNumber).split("-").at(-1)}</button>)}</div></div>}
    {isModel && visibleUnits.map((unit) => <button key={unit.id} ref={(element) => { if (element) unitMarkerRefs.current.set(unit.id, element); else unitMarkerRefs.current.delete(unit.id); requestRenderRef.current(); }} className={`model-unit-marker model-eye-marker ${unit.status.toLowerCase()} ${selectedUnitId === unit.id ? "selected" : ""}`} style={{ visibility: "hidden", ...(unit.status === "AVAILABLE" && palmUnitPricing(unit.unitNumber) ? { "--availability": palmUnitPricing(unit.unitNumber)?.category.color } as React.CSSProperties : {}) }} onClick={(event) => {
      // Keyboard activation keeps the focused unit. Expanded touch targets can
      // overlap: resolve a pointer click by proximity, never DOM stacking order.
      if (event.detail === 0 || !window.matchMedia("(max-width:800px)").matches) { selectUnit(unit.id); return; }
      const candidates = Array.from(unitMarkerRefs.current, ([id, marker]) => {
        const rect = marker.getBoundingClientRect();
        return { id, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, visible: marker.style.visibility === "visible" };
      });
      selectUnit(nearestMarker(candidates, event.clientX, event.clientY) ?? unit.id);
    }} aria-pressed={selectedUnitId === unit.id} title={`${unitRef(unit.unitNumber)} · ${statusLabel(unit.status)}`} aria-label={`${unitRef(unit.unitNumber)}: ${statusLabel(unit.status)}`}>{floorMap ? <><svg className="availability-eye" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>{modelLayer === "VILLAS" && <span className="model-villa-label">{unit.unitNumber}</span>}<span className="availability-label"><strong>{unitRef(unit.unitNumber)}</strong>{palmUnitPricing(unit.unitNumber) && <small>{palmUnitPricing(unit.unitNumber)?.category.label}</small>}<small>{statusLabel(unit.status)}</small></span></> : <><strong>{statusLabel(unit.status)}</strong><small>{unit.unitNumber}</small></>}</button>)}

    {isModel && floorMap && (ready || planMode) && showCategories && <div ref={categoryLegendRef} className={`model-category-legend vx-panel ${categoriesOpen ? "open" : ""}`} role="group">
      <button onClick={() => setCategoriesOpen((value) => !value)} aria-expanded={categoriesOpen}><span><strong>{fr ? "Catégories" : "Categories"}</strong><small>· {floorPricedUnits.length} {fr ? "appartements" : "apartments"}</small></span><i aria-hidden="true">{PALM_CATEGORIES.map((item) => <em key={item.id} style={{ background: item.color }}/>)}</i><b aria-hidden="true">{categoriesOpen ? "−" : "+"}</b></button>
      {categoriesOpen && <>
        <ul aria-label={fr ? "Catégories de prix du niveau" : "Floor price categories"}>{PALM_CATEGORIES.map((item) => <li key={item.id}><em style={{ background: item.color }}/><span><strong>{item.label}</strong><small>{formatMad(item.rate)}/m²</small></span><b>{floorPricedUnits.filter((unit) => palmUnitPricing(unit.unitNumber)?.category.id === item.id).length}</b></li>)}</ul>
        <p>{fr ? "Couleurs = catégories de prix" : "Colours = price categories"}</p>
        <div><small>{fr ? "Disponibilités" : "Availability"}</small><span>{["AVAILABLE", "RESERVED", "SOLD"].map((status) => <span key={status}><b>{floorUnits.filter((unit) => unit.status === status).length}</b> {statusLabel(status)}</span>)}</span></div>
      </>}
    </div>}
    {isModel && floorMap && (ready || planMode) && !showCategories && <div className="model-availability-legend vx-panel" aria-label={fr ? "Disponibilités du niveau" : "Floor availability"}>{["AVAILABLE", "RESERVED", "SOLD"].map((status) => <span key={status} className={status.toLowerCase()}><i/>{statusLabel(status)}<b>{floorUnits.filter((unit) => unit.status === status).length}</b></span>)}</div>}
    {floorMotion && !planMode && <div className="model-floor-notice model-floor-motion" role="status">{floorMotion}</div>}
    {floorLoading && !planMode && <div className="model-floor-notice" role="status">{fr ? "Préparation du niveau…" : "Preparing this floor…"}</div>}
    {floorError && !planMode && <div className="model-floor-notice" role="alert">{floorError}<button onClick={() => applyLayerVisibility(modelLayer)}>{fr ? "Réessayer" : "Retry"}</button></div>}
    {selectedUnit && modelLayer !== "ROOF" && <aside className="model-unit-card vx-card" aria-live="polite" aria-label={selectedUnit.unitNumber}><button onClick={() => selectUnit(null)} aria-label={fr ? "Fermer et revenir à la maquette" : "Close and return to model"}><ViewerIcon name="close"/></button><small>{fr ? "Votre sélection" : "Your selection"}</small><strong>{unitRef(selectedUnit.unitNumber)}</strong>{selectedPricing && <span className="model-unit-category vx-card-cat"><em style={{ background: selectedPricing.category.color }}/>{selectedPricing.category.label}</span>}<b className={selectedUnit.status.toLowerCase()}>{statusLabel(selectedUnit.status)}</b><dl className="model-unit-details vx-card-details"><div><dt>{fr ? "Surface" : "Area"}</dt><dd>{selectedUnit.surface > 0 ? <>{selectedUnit.surface.toLocaleString(fr ? "fr-FR" : "en-GB")} <small>m²</small></> : "—"}</dd></div><div><dt>{fr ? "Niveau" : "Floor"}</dt><dd>{selectedUnit.floor}</dd></div><div><dt>Type</dt><dd>{selectedUnit.type}{selectedPlanType ? ` · Type ${selectedPlan?.label || selectedPlanType}` : ""}</dd></div></dl>{selectedUnit.status === "AVAILABLE" && selectedUnit.price > 0 && <div className="model-unit-price vx-card-price"><small>{fr ? "Prix du bien" : "Property price"}</small><strong>{formatMad(selectedUnit.price)}</strong>{selectedPricing && <span>{formatMad(selectedPricing.pricePerM2)}/m² · {selectedUnit.surface} m²</span>}</div>}<div className="model-selection-actions vx-card-actions">
      <button onClick={() => selectUnit(null)}>{fr ? "Retour à la maquette" : "Return to model"}</button>
      {selectedHasPlan && !selectedUnit.floorPlan ? <button onClick={() => setUnitPlanOpen(true)}>{selectedPlanKind === "apartment" ? (fr ? "Voir le plan de l’appartement" : "View apartment floor plan") : selectedPlanKind === "villa" ? (fr ? "Voir les plans de la villa" : "View villa floor plans") : (fr ? "Voir le plan du duplex" : "View duplex floor plan")} <DirectionIcon direction="up-right"/></button> : selectedUnit.floorPlan ? <a href={selectedUnit.floorPlan} target="_blank" rel="noreferrer">{fr ? "Plan de ce bien" : "This unit’s floor plan"} <DirectionIcon direction="up-right"/></a> : hasArchitectPlan ? <button onClick={() => { if (modelLayer === "MEZZANINE") { modelLayerRef.current = "RDC"; setModelLayer("RDC"); } setPlanMode(true); setAutoRotate(false); }}>{fr ? "Situer sur le plan original" : "Locate on original plan"} <DirectionIcon direction="up-right"/></button> : <span>{fr ? "Plan non renseigné" : "Floor plan not added"}</span>}
      <section className="unit-tour-section" aria-label={fr ? "Visite privée à 360°" : "Unit 360° tour"}>
        <small>{fr ? "Découvrir l’intérieur" : "Explore the interior"}</small>
        <a href={`${backHref.split("?")[0]}/units/${encodeURIComponent(selectedUnit.unitNumber)}/360?lang=${lang}`}>{fr ? "Entrer dans le bien · 360°" : "Step inside · 360°"} <DirectionIcon direction="up-right"/></a>
      </section>
      {tourHref ? <Link href={tourHref} prefetch={false}>360° · {fr ? "Visite du projet" : "Project tour"} <DirectionIcon direction="up-right"/></Link> : <span>{fr ? "Visite 360° non renseignée" : "360° tour not added"}</span>}

      <HomeActions project={projectSlug} projectName={projectName} home={selectedUnit} fr={fr}/>
    </div></aside>}

    {unitPlanOpen && selectedUnit && selectedPlanType && selectedHasPlan && <UnitPlanDialog key={selectedUnit.id} unitNumber={selectedUnit.unitNumber} typeNumber={selectedPlanType} kind={selectedPlanKind} planSrc={selectedPlan?.planSrc ?? undefined} schematic={selectedPlan?.schematic} planLabel={selectedPlan?.label} fr={fr} onClose={() => setUnitPlanOpen(false)}/>}
    {!ready && isModel && !error && !planMode && <div className="model-loading" role="status"><small>{projectName}</small><span>{progress}<em>%</em></span><i role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={fr ? "Chargement" : "Loading"}><b style={{ width: `${progress}%` }} /></i><small>{progress >= 90 ? (fr ? "Préparation de la scène" : "Preparing the scene") : (fr ? "Chargement de la maquette" : "Loading architectural model")}</small></div>}
    {error && !planMode && <div className="model-error"><strong>{fr ? "Maquette indisponible" : "Model unavailable"}</strong><span>{error}</span><button onClick={()=>setRetry(value=>value+1)}>{fr ? "Réessayer la 3D" : "Retry 3D"} <DirectionIcon direction="refresh"/></button>{hasPlanView&&<button onClick={()=>changePresentation(true)}>{fr ? "Continuer sur le plan 2D" : "Continue with the 2D plan"} <DirectionIcon direction="up-right"/></button>}</div>}

    <div className="model-viewer-info vx-info"><small>{planMode ? (fr ? "Repérage sur plan" : "Architectural plan") : (fr ? "Maquette interactive" : "Interactive model")}</small><h1>{floorMap ? floorLabel(modelLayer) : projectName}</h1><p>{planMode ? (fr ? "Glissez et zoomez · Sélectionnez un numéro" : "Pan and zoom · Select a unit number") : hasArchitectPlan && modelLayer !== "ROOF" ? (fr ? "Repérage 3D indicatif · Cliquez sur un œil · Vérifiez sur le plan original" : "Indicative 3D locations · Select an eye · Verify on original plan") : projectSlug === "miraya" && modelLayer !== "ROOF" ? (modelLayer === "VILLAS" ? (fr ? "Maquette des villas · Sélectionnez un œil" : "Villa model · Select an eye") : (focusedBlock ? (fr ? "Sélectionnez votre appartement · Plan et visite 360°" : "Select your apartment · Floor plan and 360° tour") : (fr ? "Choisissez un bloc pour découvrir ses appartements" : "Choose a block to explore its apartments"))) : (fr ? "Glissez pour pivoter · Pincez pour zoomer" : "Drag to rotate · Pinch to zoom")}</p></div>
    <div className="model-viewer-status"><i/><span>{fr ? "MODÈLE ACTIF" : "MODEL ACTIVE"}</span><small>WEBGL · LIVE</small></div>
    <div className="model-viewer-tools vx-tools">
      <button onClick={() => zoom(0.82)} aria-label={fr ? "Zoom avant" : "Zoom in"} title={fr ? "Zoom avant" : "Zoom in"}><ViewerIcon name="plus"/></button><button onClick={() => zoom(1.2)} aria-label={fr ? "Zoom arrière" : "Zoom out"} title={fr ? "Zoom arrière" : "Zoom out"}><ViewerIcon name="minus"/></button>
      {!planMode && <button className={autoRotate ? "active" : ""} onClick={() => setAutoRotate((value) => !value)} aria-pressed={autoRotate} aria-label={fr ? "Rotation automatique" : "Auto rotate"} title={fr ? "Rotation automatique" : "Auto rotate"}><ViewerIcon name="rotate"/></button>}
      <button onClick={reset} aria-label={fr ? "Recentrer la vue" : "Reset view"} title={fr ? "Recentrer la vue" : "Reset view"}><ViewerIcon name="home"/></button>
    </div>
    {isModel && <div className="model-layer-switch vx-levels" aria-label={fr ? "Niveau de la maquette" : "Model layer"}><button className={modelLayer === "ROOF" ? "active" : ""} disabled={!ready && !hasPlanView} aria-pressed={modelLayer === "ROOF"} onClick={() => selectLayer("ROOF")}>{fr ? "Ensemble" : "Overview"}</button>{floorLevels.map((floor) => <button key={floor} className={modelLayer === floor ? "active" : ""} disabled={!ready && !hasPlanView} aria-pressed={modelLayer === floor} onPointerEnter={() => floorPrefetchRef.current(floor)} onFocus={() => floorPrefetchRef.current(floor)} onPointerDown={() => floorPrefetchRef.current(floor)} onClick={() => selectLayer(floor)} title={floorLabel(floor)}>{floor === "MEZZANINE" ? "Mezz." : floor}<small>{units.filter((unit) => belongsToFloor(unit, floor)).length}</small></button>)}</div>}
  </div>;
}
