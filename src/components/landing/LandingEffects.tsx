"use client";

import { useEffect } from "react";

/** Adds the reveal behaviour: elements with data-rv fade up once when they enter the viewport. Without JS or with reduced motion everything is simply visible. */
export function LandingEffects() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.querySelector(".wl");
    root?.classList.add("wl-js");
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    document.querySelectorAll("[data-rv]").forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      root?.classList.remove("wl-js");
    };
  }, []);
  return null;
}
