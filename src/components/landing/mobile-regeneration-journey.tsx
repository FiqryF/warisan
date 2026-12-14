"use client";

import { useState } from "react";
import { DiscoveryIcon } from "@/components/shared/discovery-ui";

type Stage = readonly [title: string, description: string, icon: string];

export function MobileRegenerationJourney({
  stages,
}: Readonly<{ stages: readonly Stage[] }>) {
  const [selected, setSelected] = useState(3);
  const [title, description] = stages[selected];

  return (
    <div className="stitch-mobile-journey md:hidden">
      <div className="stitch-mobile-journey-steps">
        {stages.map(([label, , icon], index) => (
          <button
            key={label}
            type="button"
            aria-pressed={index === selected}
            aria-controls="regeneration-stage"
            className="ui-focus"
            onClick={() => setSelected(index)}
          >
            <DiscoveryIcon name={icon} className="stitch-journey-icon" />
            <span>{label}</span>
          </button>
        ))}
      </div>
      <div
        id="regeneration-stage"
        className="stitch-mobile-journey-detail"
        aria-live="polite"
      >
        <div className="stitch-mono">
          <p>
            0{selected + 1} — {title}
          </p>
          <p>
            Tahap {selected + 1} dari {stages.length}
          </p>
        </div>
        <p>{description}</p>
      </div>
    </div>
  );
}
