"use client";

import { GrainGradient } from "@paper-design/shaders-react";
import { useEffect, useState } from "react";

/** The animated orange grain behind the auth hero (WebGL). Holds still for reduced-motion users. */
export function GrainPanel() {
  const [speed, setSpeed] = useState(1);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSpeed(query.matches ? 0 : 1);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return (
    <GrainGradient
      speed={speed}
      scale={1}
      rotation={0}
      offsetX={0}
      offsetY={0}
      softness={0.5}
      intensity={0.5}
      noise={0.25}
      shape="corners"
      frame={2854.5}
      colors={["#FFFFFF", "#FC7819", "#FC7819", "#FFFFFF"]}
      colorBack="#00000000"
      className="absolute inset-0 bg-black"
    />
  );
}
