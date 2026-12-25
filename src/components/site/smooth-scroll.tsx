"use client";

import Lenis from "lenis";
import { useEffect } from "react";

/** Eased wheel scrolling for the public pages. Skipped for people who ask for less motion. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.12, anchors: { offset: -88 }, autoRaf: true });
    return () => lenis.destroy();
  }, []);
  return null;
}
