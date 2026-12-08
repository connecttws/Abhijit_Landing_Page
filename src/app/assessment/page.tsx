"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";

const BASE_TALLY_URL =
  "https://tally.so/embed/KppG7M?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1";

const RAZORPAY_PAYMENT_URL = "https://rzp.io/rzp/Gdti5vIV";

export default function AssessmentPage() {
  const [tallyUrl, setTallyUrl] = useState<string | null>(null);
  const [userName, setUserName] = useState("");
  const [iframeHeight, setIframeHeight] = useState<number>(680);
  const [isIframeLoading, setIsIframeLoading] = useState(true);
  const [isRedirecting, setIsRedirecting] = useState(false);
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

    const goToPayment = () => {
      if (redirectedRef.current) return;
      redirectedRef.current = true;
      setIsRedirecting(true);
      window.location.href = RAZORPAY_PAYMENT_URL;
    };

    const handleMessage = (event: MessageEvent) => {
      try {
        const payload =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;

        if (
          payload?.event === "Tally.FormSubmitted" ||
          payload?.event === "Tally.FormRedirect"
        ) {
          goToPayment();
          return;
        }

        if (
          payload?.event === "Tally.FormLoaded" ||
          payload?.event === "Tally.FormPageView"
        ) {
          setIsIframeLoading(false);
        }

        if (
          payload?.event === "Tally.FormHeightChanged" &&
          typeof payload?.payload?.height === "number"
        ) {
          setIsIframeLoading(false);
          setIframeHeight(Math.max(580, payload.payload.height + 40));
        }
      } catch {
        if (typeof event.data === "string") {
          if (
            event.data.includes("Tally.FormSubmitted") ||
            event.data.includes("Tally.FormRedirect")
          ) {
            goToPayment();
          }
        }
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return (
    <main className="min-h-screen w-full flex flex-col bg-[#FBFBFA] relative">
      {/* Pre-connect to Razorpay payment page so redirect after Tally is instant */}
      <link rel="preconnect" href="https://rzp.io" />

      {/* Immediate Full-Screen Transition Overlay on Tally Submit */}
      {isRedirecting && (
        <div className="fixed inset-0 z-50 bg-white/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#1F5F5B]/10 text-[#1F5F5B] flex items-center justify-center mb-4">
            <Loader2 className="w-8 h-8 animate-spin text-[#E8704A]" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#0F172A]">
            Assessment Submitted!
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5 max-w-md mb-6">
            Redirecting you to complete your ₹99 consultation booking on Razorpay...
          </p>
          <a
            href={RAZORPAY_PAYMENT_URL}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#E8704A] hover:bg-[#D85E38] text-white px-6 py-3 text-sm font-black shadow-md transition-colors border-b-4 border-[#014D82]"
          >
            <span>Proceed to ₹99 Payment</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      )}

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
          <span>Step 2 of 4</span>
        </div>
      </header>

      {/* Full-Page Tally Container with Comfortable Left & Right Margins */}
      <div className="flex-1 w-full px-4 sm:px-8 md:px-14 lg:px-20 py-6 sm:py-10 flex flex-col">
        <div className="relative mx-auto w-full max-w-4xl flex-1 bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-lg shadow-slate-900/5 px-4 sm:px-8 md:px-12 py-6 sm:py-8">
          {isIframeLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 rounded-2xl sm:rounded-3xl z-10 pointer-events-none">
              <Loader2 className="w-7 h-7 animate-spin text-[#1F5F5B] mb-2.5" />
              <p className="text-xs sm:text-sm font-semibold text-slate-600">
                Loading assessment questions...
              </p>
            </div>
          )}

          {tallyUrl && (
            <iframe
              src={tallyUrl}
              loading="eager"
              width="100%"
              height={iframeHeight}
              frameBorder="0"
              marginHeight={0}
              marginWidth={0}
              onLoad={() => setIsIframeLoading(false)}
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
