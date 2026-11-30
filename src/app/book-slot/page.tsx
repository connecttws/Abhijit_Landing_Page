"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Calendar, Sparkles } from "lucide-react";

const DEFAULT_CALENDLY_URL =
  "https://calendly.com/wellnesswithabhijit-team/anxiety-breakdown-consultation-with-abhijit";

const CALENDLY_BASE_URL =
  process.env.NEXT_PUBLIC_CALENDLY_URL || DEFAULT_CALENDLY_URL;

declare global {
  interface Window {
    Calendly?: {
      initInlineWidget: (options: {
        url: string;
        parentElement: HTMLElement;
      }) => void;
      initBadgeWidget?: (options: {
        url: string;
        text: string;
        color: string;
        textColor: string;
        branding: boolean;
      }) => void;
      initPopupWidget?: (options: { url: string }) => void;
    };
  }
}

export default function BookSlotPage() {
  const router = useRouter();
  const widgetRef = useRef<HTMLDivElement>(null);
  const calendlyUrlRef = useRef<string>(CALENDLY_BASE_URL);
  const redirectedRef = useRef(false);
  const [calendlyUrl, setCalendlyUrl] = useState<string | null>(null);
  const [userName, setUserName] = useState("");

  const initCalendlyWidgets = useCallback((targetUrl: string) => {
    if (typeof window === "undefined" || !window.Calendly) return;

    if (
      widgetRef.current &&
      typeof window.Calendly.initInlineWidget === "function" &&
      !widgetRef.current.querySelector("iframe")
    ) {
      window.Calendly.initInlineWidget({
        url: targetUrl,
        parentElement: widgetRef.current,
      });
    }

    if (
      typeof window.Calendly.initBadgeWidget === "function" &&
      !document.querySelector(".calendly-badge-widget")
    ) {
      window.Calendly.initBadgeWidget({
        url: targetUrl,
        text: "Schedule time with me",
        color: "#0069ff",
        textColor: "#ffffff",
        branding: true,
      });
    }
  }, []);

  useEffect(() => {
    let resolvedUrl = CALENDLY_BASE_URL;

    if (typeof window !== "undefined") {
      const name = localStorage.getItem("lead_name") || "";
      const email = localStorage.getItem("lead_email") || "";
      if (name) setUserName(name.split(" ")[0]);

      const separator = CALENDLY_BASE_URL.includes("?") ? "&" : "?";
      const params = new URLSearchParams();
      if (name) params.set("name", name);
      if (email) params.set("email", email);
      const query = params.toString();
      if (query) {
        resolvedUrl = `${CALENDLY_BASE_URL}${separator}${query}`;
      }
    }

    calendlyUrlRef.current = resolvedUrl;
    setCalendlyUrl(resolvedUrl);

    // Calendly emits calendly.event_scheduled via postMessage upon slot booking
    const handleMessage = (event: MessageEvent) => {
      try {
        const data =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (
          data?.event === "calendly.event_scheduled" &&
          !redirectedRef.current
        ) {
          redirectedRef.current = true;
          router.push("/thank-you");
        }
      } catch {
        // Ignore non-JSON messages from unrelated scripts
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      // Clean up floating badge widget if user navigates away from /book-slot
      document.querySelector(".calendly-badge-widget")?.remove();
    };
  }, [router]);

  // Initialize Calendly reliably on mount & client-side navigation
  useEffect(() => {
    if (!calendlyUrl) return;
    initCalendlyWidgets(calendlyUrl);
  }, [calendlyUrl, initCalendlyWidgets]);

  return (
    <main className="min-h-screen w-full flex flex-col bg-[#FBFBFA]">
      <link
        href="https://assets.calendly.com/assets/external/widget.css"
        rel="stylesheet"
      />
      <Script
        src="https://assets.calendly.com/assets/external/widget.js"
        strategy="afterInteractive"
        onLoad={() => {
          initCalendlyWidgets(calendlyUrlRef.current);
        }}
      />

      {/* Top Progress Header */}
      <header className="bg-[#1F5F5B] text-white px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-sm shrink-0 sticky top-0 z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-white overflow-hidden shrink-0">
            <Image
              src="/images/WellnessWithAbhijit Logo_15Dec24.jpg.jpeg"
              alt="Wellness With Abhijit Logo"
              width={32}
              height={32}
              className="w-full h-full object-contain"
            />
          </div>
          <span className="font-bold text-sm sm:text-base tracking-tight">
            {userName
              ? `${userName}, choose your 1-on-1 call slot`
              : "Schedule Your 1-on-1 Call"}
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#D6E5E0] text-xs font-black uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 text-[#E8704A]" />
          <span>Step 3 of 3</span>
        </div>
      </header>

      {/* Main Booking Container */}
      <div className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-8 py-6 sm:py-10 flex flex-col items-center">
        <div className="text-center mb-6">
          <h1 className="text-2xl sm:text-4xl font-black text-[#0F172A] tracking-tight">
            Pick a Date &amp; Time with Coach Abhijit
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5 max-w-xl mx-auto">
            Select a convenient slot below for your private 1-on-1 Anxiety-Breakdown Consultation.
          </p>
        </div>

        <div className="w-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden min-h-[700px]">
          {calendlyUrl && (
            <div
              ref={widgetRef}
              className="calendly-inline-widget w-full"
              data-url={calendlyUrl}
              style={{ minWidth: "320px", height: "700px" }}
            />
          )}
        </div>

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => {
              if (
                typeof window !== "undefined" &&
                window.Calendly?.initPopupWidget
              ) {
                window.Calendly.initPopupWidget({
                  url: calendlyUrlRef.current,
                });
              } else {
                window.open(calendlyUrlRef.current, "_blank", "noopener,noreferrer");
              }
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#0069ff] hover:bg-[#0055d4] text-white px-6 py-3 text-sm font-bold shadow-md transition-colors cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            <span>Schedule time with me</span>
          </button>
        </div>
      </div>
    </main>
  );
}
