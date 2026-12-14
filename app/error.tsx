"use client";
import { DirectionIcon } from "@/components/Icons";


import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <main className="site-error"><div><span>ALTARYS GROUP</span><h1>Une interruption<br/><em>momentanée.</em></h1><p>La page n’a pas pu se charger. Vos données sont conservées; vous pouvez réessayer sans risque.</p><div><button onClick={reset}>Réessayer <i><DirectionIcon direction="refresh"/></i></button><a href="/">Retour à l’accueil <i><DirectionIcon direction="up-right"/></i></a></div></div></main>;
}
