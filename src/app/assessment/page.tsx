"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";

const BASE_TALLY_URL =
  "https://tally.so/embed/KppG7M?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1";

export default function AssessmentPage() {
  const router = useRouter();
  const [tallyUrl, setTallyUrl] = useState<string | null>(null);
  const [userName, setUserName] = useState("");
  const [iframeHeight, setIframeHeight] = useState<number>(680);
  const redirectedRef = useRef(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const name = localStorage.getItem("lead_name") || "";
      const email = localStorage.getItem("lead_email") || "";
      const phone = localStorage.getItem("lead_phone") || "";

      if (name) {
        setUserName(name.split(" ")[0]);
      }

      const params = new URLSearchParams();
      if (name) params.set("name", name);
      if (email) params.set("email", email);
      if (phone) params.set("phone", phone);

      const query = params.toString();
      setTallyUrl(query ? `${BASE_TALLY_URL}&${query}` : BASE_TALLY_URL);
    }

    const goToCalendly = () => {
      if (redirectedRef.current) return;
      redirectedRef.current = true;
      router.push("/book-slot");
    };

    const handleMessage = (event: MessageEvent) => {
      try {
        const payload =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;

        if (payload?.event === "Tally.FormSubmitted") {
          goToCalendly();
          return;
        }

        // Ignore Tally.FormRedirect (which points to an inactive Systeme.io URL in Tally settings)
        // and only route to our internal Calendly step (/book-slot).
        if (payload?.event === "Tally.FormRedirect") {
          goToCalendly();
          return;
        }

        if (
          payload?.event === "Tally.FormHeightChanged" &&
          typeof payload?.payload?.height === "number"
        ) {
          setIframeHeight(Math.max(580, payload.payload.height + 40));
        }
      } catch {
        if (typeof event.data === "string") {
          if (
            event.data.includes("Tally.FormSubmitted") ||
            event.data.includes("Tally.FormRedirect")
          ) {
            goToCalendly();
          }
        }
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [router]);

  return (
    <main className="min-h-screen w-full flex flex-col bg-[#FBFBFA]">
      {/* Minimal Top Progress Bar */}
      <header className="bg-[#1F5F5B] text-white px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-sm shrink-0 sticky top-0 z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-white overflow-hidden shrink-0">
            <Image
              src="/images/WellnessWithAbhijit Logo_15Dec24.jpg.jpeg"
              alt="Wellness With Abhijit"
              width={32}
              height={32}
              className="w-full h-full object-contain"
            />
          </div>
          <span className="font-bold text-sm sm:text-base tracking-tight">
            {userName
              ? `${userName}, complete your quick intake`
              : "Quick Pre-Consultation Intake"}
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#D6E5E0] text-xs font-black uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 text-[#E8704A]" />
          <span>Step 2 of 3</span>
        </div>
      </header>

      {/* Full-Page Tally Container with Comfortable Left & Right Margins */}
      <div className="flex-1 w-full px-4 sm:px-8 md:px-14 lg:px-20 py-6 sm:py-10 flex flex-col">
        <div className="mx-auto w-full max-w-4xl flex-1 bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-lg shadow-slate-900/5 px-4 sm:px-8 md:px-12 py-6 sm:py-8">
          {tallyUrl && (
            <iframe
              src={tallyUrl}
              loading="eager"
              width="100%"
              height={iframeHeight}
              frameBorder="0"
              marginHeight={0}
              marginWidth={0}
              sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
              title="Pre-Consultation Assessment"
              className="w-full min-h-[75vh] border-0"
              style={{ height: `${iframeHeight}px` }}
            />
          )}
        </div>
      </div>
    </main>
  );
}
