import { Suspense } from "react";
import { NotFoundContent } from "@/components/NotFoundContent";
export default function NotFound() { return <Suspense fallback={<main className="site-error">ALTARYS GROUP · 404</main>}><NotFoundContent/></Suspense>; }
