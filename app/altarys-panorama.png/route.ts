// Preserve legacy image links while using the existing optimized asset.
export function GET() {
  return new Response(null, {status:308, headers:{location:"/altarys-panorama.webp"}});
}
