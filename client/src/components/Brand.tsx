import { brand } from "@shared/brand.config";
import { useEffect, useState } from "react";
import { Link } from "wouter";

export function Logo({ light = false, className = "" }: { light?: boolean; className?: string }) {
  const src = light ? brand.logo.wordmark.replace("logo.svg", "logo-light.svg") : brand.logo.wordmark;
  return <img src={src} alt={brand.name} className={`block h-auto ${className}`} draggable={false} />;
}

export function Mark({ light = false, className = "" }: { light?: boolean; className?: string }) {
  const src = light ? brand.logo.mark.replace("mark.svg", "mark-light.svg") : brand.logo.mark;
  return <img src={src} alt="" aria-hidden className={`block ${className}`} draggable={false} />;
}

/** True once the page has moved away from the very top. */
function useScrolled(px = 8) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const check = () => setOn(window.scrollY > px);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, [px]);
  return on;
}

/** Top bar over the scene (light) or on calm pages (ink). Once scrolled, a frosted band keeps content from running under it. */
export function Header({ tone = "light", right }: { tone?: "light" | "ink"; right?: React.ReactNode }) {
  const light = tone === "light";
  const scrolled = useScrolled();
  return (
    <header
      className="site-head fixed inset-x-0 top-0 z-30 flex items-center justify-between px-5 md:px-10"
      data-tone={tone}
      data-scrolled={scrolled ? "" : undefined}
      style={{ height: "calc(88px + env(safe-area-inset-top))", paddingTop: "env(safe-area-inset-top)" }}
    >
      <span className="head-bar" aria-hidden />
      <Link href="/" className="flex min-h-14 shrink-0 items-center" aria-label={`${brand.name}, home`}>
        <Logo light={light} className="hidden w-[248px] md:block" />
        <span className="flex items-center gap-2.5 md:hidden">
          <Mark light={light} className="h-9 w-9" />
          <span
            className="display whitespace-nowrap text-[18px] tracking-[0.12em]"
            style={{ color: light ? "var(--c-snow)" : "var(--c-slate)" }}
          >
            {brand.shortName.toUpperCase()}
          </span>
        </span>
      </Link>
      {right}
    </header>
  );
}
