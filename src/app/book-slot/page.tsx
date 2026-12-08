"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";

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
  const [widgetHeight, setWidgetHeight] = useState<number>(820);
  const [isLoadingCalendar, setIsLoadingCalendar] = useState(true);
  const [isConfirmingBooking, setIsConfirmingBooking] = useState(false);

  const initInlineCalendly = useCallback((targetUrl: string) => {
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
  }, []);

  useEffect(() => {
    router.prefetch("/thank-you");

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

    const handleMessage = (event: MessageEvent) => {
      try {
        const data =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;

        if (data?.event === "calendly.page_height" && data?.payload?.height) {
          setIsLoadingCalendar(false);
          const parsed = parseInt(String(data.payload.height), 10);
          if (!Number.isNaN(parsed) && parsed > 0) {
            setWidgetHeight(Math.max(820, parsed + 24));
          }
          return;
        }

        if (
          data?.event === "calendly.event_type_viewed" ||
          data?.event === "calendly.date_and_time_selected"
        ) {
          setIsLoadingCalendar(false);
        }

        if (
          data?.event === "calendly.event_scheduled" &&
          !redirectedRef.current
        ) {
          redirectedRef.current = true;
          setIsConfirmingBooking(true);
          router.push("/thank-you");
        }
      } catch {
        // Ignore non-JSON messages from unrelated scripts
      }
    };

    window.addEventListener("message", handleMessage);

    // Fallback safety: remove spinner if iframe is already visible
    const fallbackTimer = setTimeout(() => {
      if (widgetRef.current?.querySelector("iframe")) {
        setIsLoadingCalendar(false);
      }
    }, 3500);

    return () => {
      window.removeEventListener("message", handleMessage);
      clearTimeout(fallbackTimer);
    };
  }, [router]);

  // Initialize Calendly reliably on mount & client-side navigation
  useEffect(() => {
    if (!calendlyUrl) return;
    initInlineCalendly(calendlyUrl);
  }, [calendlyUrl, initInlineCalendly]);

  return (
    <main className="min-h-screen w-full flex flex-col bg-[#FBFBFA] relative">
      <link
        href="https://assets.calendly.com/assets/external/widget.css"
        rel="stylesheet"
      />
      <Script
        src="https://assets.calendly.com/assets/external/widget.js"
        strategy="afterInteractive"
        onLoad={() => {
          initInlineCalendly(calendlyUrlRef.current);
        }}
      />

      {/* Instant Redirect Overlay after Booking */}
      {isConfirmingBooking && (
        <div className="fixed inset-0 z-50 bg-white/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-[#1F5F5B] flex items-center justify-center mb-4">
            <Loader2 className="w-8 h-8 animate-spin text-[#1F5F5B]" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#0F172A]">
            Slot Confirmed!
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5 max-w-md">
            Redirecting you to your booking confirmation page...
          </p>
        </div>
      )}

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
          <span>Step 4 of 4</span>
        </div>
      </header>

      {/* Full-Screen Calendly Container with Comfortable Left & Right Margins */}
      <div className="flex-1 w-full px-4 sm:px-8 md:px-14 lg:px-20 py-4 sm:py-8 flex flex-col">
        <div
          className="relative mx-auto w-full max-w-6xl flex-1 bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-lg shadow-slate-900/5 overflow-hidden"
          style={{ minHeight: "calc(100vh - 110px)" }}
        >
          {isLoadingCalendar && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/95 z-10 pointer-events-none">
              <Loader2 className="w-8 h-8 animate-spin text-[#1F5F5B] mb-3" />
              <p className="text-sm font-bold text-[#0F172A]">
                Loading available consultation slots...
              </p>
              <p className="text-xs text-slate-500 mt-1">
                One moment while we fetch Coach Abhijit’s live calendar
              </p>
            </div>
          )}

          {calendlyUrl && (
            <div
              ref={widgetRef}
              className="calendly-inline-widget w-full"
              data-url={calendlyUrl}
              style={{
                minWidth: "320px",
                width: "100%",
                height: `${widgetHeight}px`,
              }}
            />
          )}
        </div>
      </div>
    </main>
  );
}
