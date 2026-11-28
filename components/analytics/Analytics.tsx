"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const GA_ID = process.env.NEXT_PUBLIC_GA4_ID;

type GtagWindow = Window & {
  gtag?: (...args: unknown[]) => void;
};

export function Analytics() {
  const pathname = usePathname();
  const [granted, setGranted] = useState(false);

  useEffect(() => {
    const sync = () => setGranted(window.localStorage.getItem("infeara-consent") === "granted");
    sync();
    window.addEventListener("infeara-consent-change", sync);
    return () => window.removeEventListener("infeara-consent-change", sync);
  }, []);

  useEffect(() => {
    if (!granted || !GA_ID || pathname.startsWith("/admin")) return;

    const existingScript = document.getElementById("ga4-script");
    const gtagWindow = window as GtagWindow;

    if (!existingScript) {
      const script = document.createElement("script");
      script.id = "ga4-script";
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
      document.head.appendChild(script);

      const inline = document.createElement("script");
      inline.id = "ga4-init";
      inline.textContent = [
        "window.dataLayer = window.dataLayer || [];",
        "function gtag(){dataLayer.push(arguments);}",
        "gtag('js', new Date());",
        // Page views are sent explicitly below on initial load and every App Router navigation.
        `gtag('config', '${GA_ID}', { anonymize_ip: true, send_page_view: false });`,
      ].join("");
      document.head.appendChild(inline);
    }

    // Consent is required before this effect runs. Explicit page views avoid missing client-side
    // route changes after the GA4 library has already been installed.
    gtagWindow.gtag?.("event", "page_view", {
      page_path: pathname,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [granted, pathname]);

  return null;
}
