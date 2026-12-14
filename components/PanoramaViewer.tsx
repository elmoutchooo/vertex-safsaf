"use client";

import { SoftwarePanorama } from "./SoftwarePanorama";
import { BackLink } from "./BackLink";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { langHref, type Lang } from "@/lib/i18n";
import { ControlIcon, ArrowRightIcon } from "./Icons";
import { panoramaAssets, panoramaCandidates } from "@/lib/viewer-assets";
import { boundedPanoramaSize, projectPanoramaPoint } from "@/lib/panorama-view";

type Hotspot = { id: number; label: string; yaw: number; pitch: number; targetSceneId: number | null; kind: string };
type Scene = { id: number; name: string; panoramaUrl: string; initialYaw: number; initialPitch: number; initialFov: number; hotspots: Hotspot[] };
type TourData = { project: { name: string; slug: string }; tour: { name: string }; scenes: Scene[] };
type View = { yaw: number; pitch: number; fov: number };
type GyroView = { yaw: number; pitch: number };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const angleDelta = (target: number, current: number) => ((target - current + 540) % 360) - 180;

function readGyroView(event: DeviceOrientationEvent): GyroView | null {
  if (event.alpha == null || event.beta == null) return null;
  const legacyOrientation = typeof window.orientation === "number" ? window.orientation : 0;
  const orientation = window.screen.orientation?.angle ?? legacyOrientation;
  const gamma = event.gamma ?? 0;

  if (orientation === 90 || orientation === -270) {
    return { yaw: event.alpha + 90, pitch: -gamma };
  }
  if (orientation === 270 || orientation === -90) {
    return { yaw: event.alpha - 90, pitch: gamma };
  }
  if (Math.abs(orientation) === 180) {
    return { yaw: event.alpha + 180, pitch: 90 - event.beta };
  }
  return { yaw: event.alpha, pitch: event.beta - 90 };
}

export function PanoramaViewer({ data, lang = "en", balancedFov = false, illustrative = false, fullViewport = false, initialSceneId, onClose }: { data: TourData; lang?: Lang; balancedFov?: boolean; illustrative?: boolean; fullViewport?: boolean; initialSceneId?: number; onClose?:()=>void }) {
  const firstScene = data.scenes.find(item=>item.id===initialSceneId) || data.scenes[0];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const exteriorScenesRef = useRef<HTMLElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<View>({ yaw: firstScene.initialYaw, pitch: firstScene.initialPitch, fov: firstScene.initialFov });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistance = useRef<number | null>(null);
  const wheelFrame = useRef<number | null>(null);
  const wheelDelta = useRef(0);
  const gyroHandler = useRef<((event: DeviceOrientationEvent) => void) | null>(null);
  const gyroFrame = useRef<number | null>(null);
  const gyroTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gyroPermissionPending = useRef(false);
  const gyroBase = useRef<{ sensor: GyroView; view: View } | null>(null);
  const gyroTarget = useRef<GyroView | null>(null);
  const requestDraw = useRef<() => void>(() => undefined);

  const [sceneId, setSceneId] = useState(firstScene.id);
  const [loading, setLoading] = useState(true);
  const [fallback, setFallback] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [detailError,setDetailError]=useState(false);
  const [imageAttempt,setImageAttempt]=useState(0);
  const [view, setView] = useState(stateRef.current);
  const [viewportAspect, setViewportAspect] = useState(1);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const measure = () => setViewportAspect(canvas.clientWidth / Math.max(1, canvas.clientHeight));
    const observer = new ResizeObserver(measure);
    observer.observe(canvas); measure();
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const lost = (event: Event) => { event.preventDefault(); setFallback(true); setLoading(false); };
    const restored = () => setImageAttempt(attempt => attempt + 1);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
    };
  }, []);
  const [menu, setMenu] = useState(false);
  const [fullscreenAvailable,setFullscreenAvailable]=useState(false);
  useEffect(()=>setFullscreenAvailable(Boolean(document.fullscreenEnabled && shellRef.current?.requestFullscreen)),[]);
  const [gyroActive, setGyroActive] = useState(false);
  const [gyroNotice, setGyroNotice] = useState("");
  const scene = data.scenes.find((item) => item.id === sceneId) || firstScene;
  const fr = lang === "fr";
  const activeIndex = Math.max(0, data.scenes.findIndex((item) => item.id === scene.id));

  useEffect(() => {
    const nav=exteriorScenesRef.current;
    const active=nav?.querySelector<HTMLElement>('[aria-current=true]');
    if(nav&&active)nav.scrollTo({left:active.offsetLeft-nav.offsetLeft-(nav.clientWidth-active.clientWidth)/2,behavior:'auto'});
  }, [sceneId]);

  const update = useCallback((next: Partial<View>) => {
    const merged = { ...stateRef.current, ...next };
    merged.yaw = ((merged.yaw % 360) + 360) % 360;
    merged.pitch = clamp(merged.pitch, -85, 85);
    merged.fov = clamp(merged.fov, illustrative ? 75 : 30, illustrative ? 110 : 100);
    stateRef.current = merged;
    setView({ ...merged });
    requestDraw.current();
  }, [illustrative]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? window.innerHeight : 1;
      const normalized = clamp(event.deltaY * unit, -140, 140);
      wheelDelta.current = clamp(wheelDelta.current + normalized * (event.ctrlKey ? 0.11 : 0.06), -10, 10);
      if (wheelFrame.current !== null) return;
      wheelFrame.current = requestAnimationFrame(() => {
        update({ fov: stateRef.current.fov + wheelDelta.current });
        wheelDelta.current = 0;
        wheelFrame.current = null;
      });
    };
    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      canvas.removeEventListener("wheel", handleWheel);
      if (wheelFrame.current !== null) cancelAnimationFrame(wheelFrame.current);
      wheelFrame.current = null;
      wheelDelta.current = 0;
    };
  }, [update]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setLoading(true);
    setImageError(false);
    setDetailError(false);
    setFallback(false);

    const mobileGpu = window.matchMedia("(max-width: 900px), (pointer: coarse)").matches;
    const gl = (() => {
      try { return canvas.getContext("webgl", { antialias: !mobileGpu, alpha: false, powerPreference: "high-performance" }); }
      catch { return null; }
    })();
    if (!gl) {
      setFallback(true);
      setLoading(false);
      return;
    }

    const vertexSource = `attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
    const fragmentSource = `precision highp float;varying vec2 uv;uniform sampler2D img;uniform float yaw;uniform float pitch;uniform float fov;uniform float aspect;const float PI=3.14159265359;void main(){vec2 q=(uv-.5)*2.;q.x*=aspect;float z=1./tan(fov*.5);vec3 d=normalize(vec3(q.x,-q.y,z));float cp=cos(pitch),sp=sin(pitch);d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);float cy=cos(yaw),sy=sin(yaw);d=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);float lon=atan(d.x,d.z);float lat=asin(clamp(d.y,-1.,1.));vec2 e=vec2(.5+lon/(2.*PI),.5-lat/PI);gl_FragColor=texture2D(img,e);}`;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vertex = compile(gl.VERTEX_SHADER, vertexSource);
    const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
      if (program) gl.deleteProgram(program);
      setFallback(true);
      setLoading(false);
      return;
    }

    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      setFallback(true);
      setLoading(false);
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    // Uploaded panoramas are commonly non-power-of-two. REPEAT makes them invalid in WebGL 1.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let frame = 0;
    let upgradeTimer = 0;
    let disposed = false;
    let ready = false;
    const yawLocation = gl.getUniformLocation(program, "yaw");
    const pitchLocation = gl.getUniformLocation(program, "pitch");
    const fovLocation = gl.getUniformLocation(program, "fov");
    const aspectLocation = gl.getUniformLocation(program, "aspect");

    const draw = () => {
      frame = 0;
      if (disposed || document.hidden) return;
      if (gl.isContextLost()) return;
      const pixelBudget = mobileGpu ? 3_000_000 : 8_000_000;
      const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(pixelBudget / Math.max(1, canvas.clientWidth * canvas.clientHeight)));
      const width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.floor(canvas.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      if (ready) {
        gl.uniform1f(yawLocation, stateRef.current.yaw * Math.PI / 180);
        gl.uniform1f(pitchLocation, stateRef.current.pitch * Math.PI / 180);
        // Unit interiors use FOV on the longer viewport dimension to avoid
        // stretching furniture at the edges of wide desktop screens.
        const requestedFov = stateRef.current.fov * Math.PI / 180;
        const verticalFov = balancedFov
          ? 2 * Math.atan(Math.tan(requestedFov / 2) / Math.max(1, width / height))
          : requestedFov;
        gl.uniform1f(fovLocation, verticalFov);
        gl.uniform1f(aspectLocation, width / height);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    };
    const invalidate = () => { if (!disposed && !frame) frame = requestAnimationFrame(draw); };
    requestDraw.current = invalidate;
    const resizeObserver = new ResizeObserver(invalidate);
    resizeObserver.observe(canvas);
    document.addEventListener("visibilitychange", invalidate);

    const sources = panoramaAssets(scene.panoramaUrl);
    const images = new Set<HTMLImageElement>();
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const failGpu = () => {
      if (disposed) return;
      ready = false;
      setFallback(true);
      setLoading(false);
    };
    const upload = (loaded: HTMLImageElement) => {
      if (disposed) return false;
      try {
        if (gl.isContextLost() || !loaded.naturalWidth || !loaded.naturalHeight) throw new Error("Texture unavailable");
        const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
        let source: HTMLImageElement | HTMLCanvasElement = loaded;
        if (Math.max(loaded.naturalWidth, loaded.naturalHeight) > maxTexture) {
          const scaled = document.createElement("canvas");
          const size = boundedPanoramaSize(loaded.naturalWidth, loaded.naturalHeight, maxTexture);
          scaled.width = size.width; scaled.height = size.height;
          const context = scaled.getContext("2d");
          if (!context) throw new Error("Texture resize unavailable");
          context.imageSmoothingQuality = "high";
          context.drawImage(loaded, 0, 0, scaled.width, scaled.height);
          source = scaled;
        }
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw new Error("Texture upload failed");
        ready = true;
        setLoading(false);
        invalidate();
        return true;
      } catch { failGpu(); return false; }
    };
    // A missing preview must still try the full asset before the original upload.
    const loadCandidates = (urls: string[], loaded: (url: string) => void, failed: () => void) => {
      let index = 0;
      const next = () => {
        if (disposed) return;
        const url = urls[index++];
        if (!url) { failed(); return; }
        const img = new Image();
        images.add(img);
        img.crossOrigin = "anonymous";
        img.decoding = "async";
        let settled = false;
        const finish = () => {
          if (settled) return false;
          settled = true;
          clearTimeout(timer); timers.delete(timer);
          img.onload = img.onerror = null;
          images.delete(img);
          return !disposed;
        };
        const timer = setTimeout(() => { if (finish()) { img.src = ""; next(); } }, 30000);
        timers.add(timer);
        img.onload = () => { if (finish() && upload(img)) loaded(url); };
        img.onerror = () => { if (finish()) next(); };
        img.src = url;
      };
      next();
    };
    loadCandidates(panoramaCandidates(scene.panoramaUrl), url => {
      setDetailError(false);
      if (url === sources.preview && sources.full !== url) {
        upgradeTimer = window.setTimeout(() => {
          loadCandidates(panoramaCandidates(scene.panoramaUrl, false).filter(candidate => candidate !== url),
            () => setDetailError(false), () => setDetailError(true));
        }, 150);
      }
    }, () => { if (!disposed) { setImageError(true); setLoading(false); } });
    invalidate();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(upgradeTimer);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", invalidate);
      requestDraw.current = () => undefined;
      for (const timer of timers) clearTimeout(timer);
      for (const img of images) { img.onload = img.onerror = null; img.src = ""; }
      gl.deleteBuffer(buffer);
      gl.deleteTexture(texture);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      gl.deleteProgram(program);
    };
  }, [scene.panoramaUrl, balancedFov, illustrative, imageAttempt]);

  function switchScene(id: number) {
    const next = data.scenes.find((item) => item.id === id);
    if (!next) return;
    update({ yaw: next.initialYaw, pitch: next.initialPitch, fov: next.initialFov });
    gyroBase.current = null;
    gyroTarget.current = null;
    setSceneId(id);
    setMenu(false);
    canvasRef.current?.focus({preventScroll:true});
  }

  function resetView() {
    update({ yaw: scene.initialYaw, pitch: scene.initialPitch, fov: scene.initialFov });
    gyroBase.current = null;
    gyroTarget.current = null;
  }

  async function toggleFullscreen() {
    try {if (document.fullscreenElement) await document.exitFullscreen();
    else await shellRef.current?.requestFullscreen?.();} catch {setFullscreenAvailable(false);}
  }

  function pointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (gyroHandler.current) stopGyro();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  function pointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.current.size >= 2) {
      const points = [...pointers.current.values()];
      const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      if (pinchDistance.current !== null) update({ fov: stateRef.current.fov - (distance - pinchDistance.current) * 0.08 });
      pinchDistance.current = distance;
      return;
    }

    pinchDistance.current = null;
    update({
      yaw: stateRef.current.yaw - (event.clientX - previous.x) * 0.18,
      pitch: stateRef.current.pitch + (event.clientY - previous.y) * 0.18,
    });
  }

  function pointerEnd(event: React.PointerEvent<HTMLCanvasElement>) {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinchDistance.current = null;
  }

  function stopGyro() {
    if (gyroHandler.current) window.removeEventListener("deviceorientation", gyroHandler.current);
    gyroHandler.current = null;
    if(gyroTimeout.current!==null)clearTimeout(gyroTimeout.current);
    gyroTimeout.current=null;
    if (gyroFrame.current !== null) cancelAnimationFrame(gyroFrame.current);
    gyroFrame.current = null;
    gyroBase.current = null;
    gyroTarget.current = null;
    setGyroActive(false);
  }

  async function enableGyro() {
    if(gyroPermissionPending.current)return;
    gyroPermissionPending.current=true;
    try {
      if (gyroHandler.current) {
        stopGyro();
        return;
      }
      setGyroNotice("");
      if (typeof DeviceOrientationEvent === "undefined") {
        setGyroNotice(fr ? "Gyroscope indisponible sur cet appareil." : "Gyroscope unavailable on this device.");
        return;
      }
      const orientation = DeviceOrientationEvent as typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };
      if (orientation.requestPermission && await orientation.requestPermission() !== "granted") {
        setGyroNotice(fr ? "Autorisez les mouvements du téléphone pour activer le gyroscope." : "Allow phone motion access to enable the gyroscope.");
        return;
      }
      gyroBase.current = null;
      gyroTarget.current = null;
      gyroHandler.current = (event) => {
        const sensor = readGyroView(event);
        if (!sensor) return;
        if(gyroTimeout.current!==null){clearTimeout(gyroTimeout.current);gyroTimeout.current=null;}
        setGyroActive(true);
        if (!gyroBase.current) {
          gyroBase.current = { sensor, view: { ...stateRef.current } };
          gyroTarget.current = { yaw: stateRef.current.yaw, pitch: stateRef.current.pitch };
          return;
        }
        const base = gyroBase.current;
        gyroTarget.current = {
          yaw: base.view.yaw + angleDelta(sensor.yaw, base.sensor.yaw),
          pitch: clamp(base.view.pitch + sensor.pitch - base.sensor.pitch, -85, 85),
        };
      };
      window.addEventListener("deviceorientation", gyroHandler.current, { passive: true });
      gyroTimeout.current=setTimeout(()=>{
        if(!gyroBase.current){stopGyro();setGyroNotice(fr ? "Aucun mouvement détecté. Vérifiez les autorisations du navigateur et réessayez." : "No motion data received. Check browser permissions and try again.");}
      },5000);

      const animateGyro = () => {
        const target = gyroTarget.current;
        if (target) {
          const current = stateRef.current;
          const yawStep = angleDelta(target.yaw, current.yaw);
          const pitchStep = target.pitch - current.pitch;
          if (Math.abs(yawStep) > 0.02 || Math.abs(pitchStep) > 0.02) {
            update({ yaw: current.yaw + yawStep * 0.16, pitch: current.pitch + pitchStep * 0.16 });
          }
        }
        gyroFrame.current = requestAnimationFrame(animateGyro);
      };
      gyroFrame.current = requestAnimationFrame(animateGyro);
    } catch {
      setGyroNotice(fr ? "Impossible d’activer le gyroscope. Vérifiez l’autorisation des mouvements." : "Could not enable gyroscope. Check motion permission.");
      stopGyro();
    } finally { gyroPermissionPending.current=false; }
  }

  useEffect(() => {
    const recalibrate = () => {
      gyroBase.current = null;
      gyroTarget.current = null;
    };
    window.addEventListener("orientationchange", recalibrate, { passive: true });
    return () => {
      window.removeEventListener("orientationchange", recalibrate);
      if (gyroHandler.current) window.removeEventListener("deviceorientation", gyroHandler.current);
      if (gyroFrame.current !== null) cancelAnimationFrame(gyroFrame.current);
      if (gyroTimeout.current !== null) clearTimeout(gyroTimeout.current);
    };
  }, []);

  const surface = <>        <canvas
          ref={canvasRef}
          aria-label={fr ? "Visite panoramique interactive" : "Interactive panorama tour"}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerEnd}
          onPointerCancel={pointerEnd}
          onLostPointerCapture={pointerEnd}
          tabIndex={0}
          onKeyDown={(event) => {
            if (["+", "=", "-", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) event.preventDefault();
            if (event.key === "+" || event.key === "=") update({ fov: stateRef.current.fov - 10 });
            if (event.key === "-") update({ fov: stateRef.current.fov + 10 });
            if (event.key === "ArrowLeft") update({ yaw: stateRef.current.yaw - 5 });
            if (event.key === "ArrowRight") update({ yaw: stateRef.current.yaw + 5 });
            if (event.key === "ArrowUp") update({ pitch: stateRef.current.pitch + 4 });
            if (event.key === "ArrowDown") update({ pitch: stateRef.current.pitch - 4 });
          }}
        />

        {fallback && !imageError && <SoftwarePanorama key={`${scene.panoramaUrl}:${imageAttempt}`} url={panoramaAssets(scene.panoramaUrl).full} fallbackUrl={scene.panoramaUrl} previewUrl={panoramaAssets(scene.panoramaUrl).preview} onRetry={()=>setImageAttempt(n=>n+1)} view={view} balanced={balancedFov} fr={fr}/> }
        {gyroNotice && <div className="pano-gyro-notice" role="status" onClick={()=>setGyroNotice("")}>{gyroNotice}</div>}
        {loading && <div className="pano-loader"><i /><span>{fr ? "Préparation de l’espace" : "Preparing the space"}</span></div>}
        {imageError && <div className="pano-error pano-retry" role="alert"><p>{fr ? "Panorama indisponible" : "Panorama unavailable"}</p><button type="button" onClick={()=>setImageAttempt(n=>n+1)}>{fr?"Réessayer":"Retry"}</button></div>}
        {detailError&&!imageError&&<div className="pano-detail-notice" role="status"><span>{fr?"Aperçu affiché · la version détaillée n’a pas pu être chargée.":"Preview shown · the detailed image could not load."}</span><button type="button" onClick={()=>setImageAttempt(n=>n+1)}>{fr?"Réessayer":"Retry"}</button></div>}

        {!loading && !imageError && scene.hotspots.map((hotspot) => {
          const point = projectPanoramaPoint(hotspot, view, viewportAspect, balancedFov);
          if (!point.visible) return null;
          return <button key={hotspot.id} className="pano-hotspot" style={{left:`${point.left}%`,top:`${point.top}%`}} onClick={() => hotspot.targetSceneId && switchScene(hotspot.targetSceneId)}><i><ArrowRightIcon/></i><span>{hotspot.label}</span></button>;
        })}</>;
  if(illustrative)return <main className="exterior-reader" ref={shellRef}>
    <header className="er-header">
      <BackLink fallback={langHref(`/projects/${data.project.slug}`,lang)+'#promenade-360'} fr={fr} className="er-back" onBack={onClose}/>
      <div className="er-title"><span>{data.project.name} · 360°</span><h1 aria-live="polite">{scene.name}</h1></div>
      <div className="er-tools">
        <button onClick={()=>update({fov:view.fov+10})} aria-label={fr?'Zoom arrière':'Zoom out'} disabled={view.fov>=110}><ControlIcon name="minus"/></button>
        <button onClick={resetView} aria-label={fr?'Réinitialiser la vue':'Reset view'}><ControlIcon name="compass"/></button>
        <button onClick={()=>update({fov:view.fov-10})} aria-label={fr?'Zoom avant':'Zoom in'} disabled={view.fov<=75}><ControlIcon name="plus"/></button>
        <button className="pano-gyro-button" onClick={enableGyro} aria-pressed={gyroActive} aria-label={fr?'Activer ou désactiver le gyroscope':'Toggle gyroscope'}><ControlIcon name="gyro"/><small>{gyroActive ? "Gyro ON" : "Gyro"}</small></button>
        {fullscreenAvailable&&<button onClick={toggleFullscreen} aria-label={fr?'Plein écran':'Fullscreen'}><ControlIcon name="expand"/></button>}
      </div>
    </header>
    <div className="er-stage">{surface}</div>
    <footer className="er-footer">
      <div className="er-caption"><span>{fr?'Glissez pour explorer à 360°':'Drag to explore in 360°'}</span><div><button onClick={()=>switchScene(data.scenes[(activeIndex+data.scenes.length-1)%data.scenes.length].id)} aria-label={fr?'Espace précédent':'Previous space'}><ArrowRightIcon/></button><span>{String(activeIndex+1).padStart(2,'0')} / {String(data.scenes.length).padStart(2,'0')}</span><button onClick={()=>switchScene(data.scenes[(activeIndex+1)%data.scenes.length].id)} aria-label={fr?'Espace suivant':'Next space'}><ArrowRightIcon/></button></div></div>
      <nav ref={exteriorScenesRef} className="er-scenes" aria-label={fr?'Les espaces de Altarys Palm Resort':'Altarys Palm Resort spaces'}>{data.scenes.map(item=><button key={item.id} onClick={()=>switchScene(item.id)} aria-current={item.id===scene.id?'true':undefined}><img src={panoramaAssets(item.panoramaUrl).preview} alt="" loading="lazy"/><span>{item.name}</span></button>)}</nav>
      <p className="er-note">{fr?'Extérieurs · Reconstitution illustrative':'Outdoor spaces · Illustrative reconstruction'}</p>
    </footer>
  </main>;
  return <main className={`${illustrative?"pano-page pano-exterior":"pano-page pano-compact"}${fullViewport?" pano-viewport":""}`}>
    <section className="pano-showcase">
      <div className="pano-shell" ref={shellRef}>
        {surface}
        <BackLink fallback={langHref(`/projects/${data.project.slug}`, lang)} fr={fr} className="pano-lux-back" onBack={onClose}/>
        <div className="pano-info-card">
          <div className="pano-info-kicker"><i/><span>{data.project.name}</span></div>
          <p>{"360°"}<br/><small>{fr ? "Immersion" : "Immersion"}</small></p>
          <strong>{scene.name}</strong>{illustrative&&<small className="pano-illustration-note">{fr?"Extérieurs · Reconstitution illustrative":"Outdoors · Illustrative reconstruction"}</small>}
        </div>

        <div className="pano-head-controls">
          <button aria-label={fr ? "Réinitialiser la vue" : "Reset view"} onClick={resetView}><span><ControlIcon name="compass"/></span><small>{fr ? "Nord" : "North"}</small></button>
          <button className={`pano-gyro-button ${gyroActive ? "active" : ""}`} aria-pressed={gyroActive} aria-label={gyroActive ? (fr ? "Désactiver le gyroscope" : "Disable gyroscope") : (fr ? "Activer le gyroscope" : "Enable gyroscope")} onClick={enableGyro}><span><ControlIcon name="gyro"/></span><small>{gyroActive ? "Gyro ON" : "Gyro"}</small></button>
          {fullscreenAvailable&&<button aria-label={fr ? "Plein écran" : "Fullscreen"} onClick={toggleFullscreen}><span><ControlIcon name="expand"/></span><small>{fr ? "Écran" : "Full"}</small></button>}
        </div>

        <div className="pano-instruction">{fr ? (scene.hotspots.length ? "Glissez pour pivoter · Molette pour zoomer · Cliquez sur les balises pour naviguer" : "Glissez pour pivoter · Zoomez avec les commandes · Choisissez une pièce dans Espaces") : (scene.hotspots.length ? "Drag to rotate · Scroll to zoom · Select a hotspot to navigate" : "Drag to rotate · Use the zoom controls · Choose a room in Spaces")}</div>



        <div className="pano-zoom-rail">
          <small>ZOOM</small>
          <button aria-label={fr ? "Zoom avant" : "Zoom in"} onClick={() => update({ fov: stateRef.current.fov - 10 })}><span><ControlIcon name="plus"/></span><small>{fr ? "Avant" : "In"}</small></button>
          <i className="pano-zoom-meter"><b style={{height:`${((100-view.fov)/70)*100}%`}}/></i>
          <button aria-label={fr ? "Zoom arrière" : "Zoom out"} onClick={() => update({ fov: stateRef.current.fov + 10 })}><span><ControlIcon name="minus"/></span><small>{fr ? "Arrière" : "Out"}</small></button>
        </div>

        <aside className={`pano-scene-panel ${menu ? "open" : ""}`}>
          <button aria-expanded={menu} aria-label={menu?(fr?"Fermer les espaces":"Close spaces"):(fr?"Afficher les espaces":"Show spaces")} className="pano-scene-toggle" onClick={() => setMenu(!menu)}>{menu ? <ControlIcon name="close"/> : fr ? "Espaces" : "Spaces"}</button>
          <div className="pano-scene-content" inert={!menu} aria-hidden={!menu}>
          <div className="pano-scene-tabs"><span>{fr ? "Tous les espaces" : "All spaces"}</span>{data.scenes.slice(0,3).map((item) => <button key={item.id} className={item.id===scene.id?"active":""} aria-current={item.id===scene.id?"true":undefined} onClick={() => switchScene(item.id)}>{item.name}</button>)}</div>
          <div className="pano-progress"><i style={{width:`${((activeIndex+1)/data.scenes.length)*100}%`}}/></div>
          <div className="pano-scene-list">{data.scenes.map((item,index) => <button key={item.id} className={item.id===scene.id?"active":""} aria-current={item.id===scene.id?"true":undefined} onClick={() => switchScene(item.id)}><span>{illustrative?<img src={panoramaAssets(item.panoramaUrl).preview} alt="" loading="lazy"/>:String(index+1).padStart(2,"0")}</span><strong>{item.name}</strong><small>{item.hotspots.length ? `${item.hotspots.length} ${fr ? "points interactifs" : "interactive points"}` : fr ? "Explorer à 360°" : "Explore in 360°"}</small></button>)}</div>
          </div>
        </aside>
      </div>

      <footer className="pano-showcase-footer"><div><small>{fr ? "EXPÉRIENCE INTERACTIVE 360°" : "INTERACTIVE 360° EXPERIENCE"}</small><strong>{data.project.name}</strong></div>{fullscreenAvailable&&<button onClick={toggleFullscreen}><span><ControlIcon name="expand"/></span>{fr ? "Plein écran" : "Full screen"}</button>}</footer>
    </section>
  </main>;
}
