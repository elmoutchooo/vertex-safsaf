"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const AIChatWidget = dynamic(() => import("./AIChatWidget").then((module) => module.AIChatWidget), { ssr: false });

export function DeferredAIChatWidget() {
  const [ready, setReady] = useState(false);
  const pathname = usePathname();
  const viewer = /\/(model|360)(?:\/|$)/.test(pathname) || pathname.startsWith("/admin");

  useEffect(() => {
    if (viewer) return;
    const browser = window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (browser.requestIdleCallback) {
      const id = browser.requestIdleCallback(() => setReady(true), { timeout: 1400 });
      return () => browser.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setReady(true), 800);
    return () => window.clearTimeout(id);
  }, [viewer]);

  return ready && !viewer ? <AIChatWidget /> : null;
}
