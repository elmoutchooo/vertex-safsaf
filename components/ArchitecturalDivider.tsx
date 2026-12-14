type DividerTone =
  | "paper-booking" | "booking-contact" | "location-booking" | "booking-footer"
  | "burgundy-paper" | "paper-signature" | "digital-collection" | "digital-paper" | "paper-contact"
  | "listing-explorer" | "explorer-footer" | "hero-ivory" | "gallery-model" | "ivory-model"
  | "model-facts" | "units-plans" | "plans-ivory" | "ivory-location" | "units-location"
  | "hero-burgundy" | "burgundy-light" | "light-dark" | "light-contact" | "dark-dark" | "dark-light" | "light-light";

export function ArchitecturalDivider({ variant = "waves", tone = "dark-light", compact = false }: { variant?: "waves" | "bubble"; tone?: DividerTone; compact?: boolean }) {
  return <div className={`architectural-divider divider-${tone}${compact ? " compact" : ""}`} aria-hidden="true">
    <svg viewBox="0 0 1000 100" preserveAspectRatio="none" focusable="false">
      <path className="divider-base" d={variant === "bubble" ? "M0 0H1000V18C720 18 620 86 370 86C200 86 80 48 0 48Z" : "M0 0H1000V32C700 96 350 96 0 32Z"}/>
    </svg>
  </div>;
}
