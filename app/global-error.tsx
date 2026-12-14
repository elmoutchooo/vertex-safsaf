"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang="fr"><body><main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:"32px",background:"#211813",color:"#fff",fontFamily:"Georgia,serif",textAlign:"center"}}><div><small style={{letterSpacing:".22em",color:"#d6b37f"}}>ALTARYS GROUP</small><h1 style={{fontSize:"clamp(44px,8vw,86px)",fontWeight:400,margin:"24px 0"}}>Page momentanément indisponible</h1><p style={{maxWidth:"520px",lineHeight:1.7,color:"rgba(255,255,255,.65)"}}>Une erreur temporaire est survenue. Réessayez dans quelques instants.</p><button onClick={reset} style={{marginTop:"22px",padding:"15px 22px",border:0,background:"#f4efe7",color:"#211813",cursor:"pointer"}}>Réessayer</button></div></main></body></html>;
}
