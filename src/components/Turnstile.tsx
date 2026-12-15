"use client";

import { useEffect, useRef } from "react";
import { setCaptchaToken } from "@/lib/captcha";

type TurnstileApi = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void; remove: (id?: string) => void };
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** Cloudflare Turnstile widget. Renders nothing when no site key is configured. */
export function Turnstile() {
  const ref = useRef<HTMLDivElement>(null);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (!siteKey || !ref.current) return;
    const el = ref.current;
    let widget: string | undefined;
    let cancelled = false;
    const mount = () => {
      if (cancelled || !window.turnstile) return;
      widget = window.turnstile.render(el, {
        sitekey: siteKey,
        callback: (t: string) => setCaptchaToken(t, () => window.turnstile?.reset(widget)),
        "expired-callback": () => setCaptchaToken(undefined),
        "error-callback": () => setCaptchaToken(undefined),
      });
      setCaptchaToken(undefined, () => window.turnstile?.reset(widget));
    };
    if (window.turnstile) mount();
    else {
      let s = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
      if (!s) {
        s = document.createElement("script");
        s.src = SRC;
        s.async = true;
        document.head.appendChild(s);
      }
      s.addEventListener("load", mount);
    }
    return () => {
      cancelled = true;
      if (widget) window.turnstile?.remove(widget);
      setCaptchaToken(undefined);
    };
  }, [siteKey]);

  if (!siteKey) return null;
  return <div ref={ref} style={{ minHeight: 65 }} />;
}
