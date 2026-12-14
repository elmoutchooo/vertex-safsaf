"use client";

import { useEffect, useState } from "react";

export function HeroDayNightToggle({ dayLabel, nightLabel }: { dayLabel: string; nightLabel: string }) {
  const [night, setNight] = useState(false);

  useEffect(() => {
    const enabled = document.documentElement.dataset.theme === "night";
    setNight(enabled);
    document.querySelector<HTMLElement>("[data-altarys-hero]")?.classList.toggle("is-night", enabled);
  }, []);

  function select(value: boolean) {
    setNight(value);
    document.documentElement.dataset.theme = value ? "night" : "day";
    document.documentElement.style.colorScheme = value ? "dark" : "light";
    localStorage.setItem("altarys-theme", value ? "night" : "day");
    document.querySelector<HTMLElement>("[data-altarys-hero]")?.classList.toggle("is-night", value);
  }

  return <div className="alt-era-time" aria-label="Visual atmosphere" role="group">
    <button type="button" aria-pressed={!night} className={!night ? "active" : ""} onClick={() => select(false)}>{dayLabel}</button>
    <i/>
    <button type="button" aria-pressed={night} className={night ? "active" : ""} onClick={() => select(true)}>{nightLabel}</button>
  </div>;
}
