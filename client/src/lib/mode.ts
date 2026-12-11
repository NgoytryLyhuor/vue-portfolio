import { brand } from "@shared/brand.config";
import { useEffect, useState } from "react";

/** Why the 3D scene should not run (null = it can run). */
export function stillReason(): string | null {
  if (typeof window === "undefined") return "server";
  const q = new URLSearchParams(window.location.search);
  if (q.has("still")) return "still";
  if (!brand.scene.effect.enabled) return "off";
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return "reduced-motion";
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return "save-data";
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2");
    if (!gl) return "no-webgl2";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    return "no-webgl2";
  }
  return null;
}

export const MOBILE_MAX = 767;

export function useIsMobile() {
  const [m, setM] = useState(() => typeof window !== "undefined" && window.innerWidth <= MOBILE_MAX);
  useEffect(() => {
    const on = () => setM(window.innerWidth <= MOBILE_MAX);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return m;
}

export function queryFlag(name: string) {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).has(name);
}

export function queryNumber(name: string): number | null {
  if (typeof window === "undefined") return null;
  const v = new URLSearchParams(window.location.search).get(name);
  if (v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
