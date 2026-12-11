import { Header } from "@/components/Brand";
import { useEffect } from "react";
import { Link } from "wouter";

// Hosting answers this path with HTTP 404 while still serving the app.
const NOT_FOUND_PATH = "/404";

// Render for unknown routes. The redirect is a full-page navigation so the 404 status is sent.
export default function NotFound() {
  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);
    if (window.location.pathname.replace(/\/$/, "") !== NOT_FOUND_PATH) {
      window.location.replace(NOT_FOUND_PATH);
    }
    return () => robots.remove();
  }, []);

  return (
    <div className="contour-margin min-h-screen bg-glacier text-slate">
      <Header tone="ink" />
      <main className="mx-auto flex min-h-screen max-w-[1180px] flex-col justify-center px-5 md:px-10">
        <h1 className="display text-[56px] md:text-[96px]">Off the trail.</h1>
        <p className="mt-4 max-w-[36ch] text-slate/80 md:text-[20px]">This page does not exist. The prints are back at the start.</p>
        <div className="mt-8">
          <Link href="/" className="btn btn-ink">
            Back to the prints
          </Link>
        </div>
      </main>
    </div>
  );
}
