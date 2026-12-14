export type PanoramaView = {yaw:number; pitch:number; fov:number};

// Inverse of the camera used by both panorama renderers; positive pitch looks up.
export function projectPanoramaPoint(point:{yaw:number;pitch:number}, view:PanoramaView, aspect:number, balanced:boolean) {
  const radians=Math.PI/180;
  const longitude=(point.yaw-view.yaw)*radians, latitude=point.pitch*radians, pitch=view.pitch*radians;
  const x=Math.sin(longitude)*Math.cos(latitude);
  const y=Math.sin(latitude), z=Math.cos(longitude)*Math.cos(latitude);
  const cameraY=y*Math.cos(pitch)-z*Math.sin(pitch);
  const cameraZ=y*Math.sin(pitch)+z*Math.cos(pitch);
  const safeAspect=Math.max(.01,aspect);
  const tan=Math.tan(view.fov*radians/2)/(balanced?Math.max(1,safeAspect):1);
  const nx=x/(cameraZ*tan*safeAspect), ny=cameraY/(cameraZ*tan);
  return {left:50+nx*50,top:50-ny*50,visible:cameraZ>0 && Math.abs(nx)<=1 && Math.abs(ny)<=1};
}

export function boundedPanoramaSize(width:number,height:number,maxEdge:number) {
  const scale=Math.min(1,maxEdge/Math.max(width,height));
  return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}
