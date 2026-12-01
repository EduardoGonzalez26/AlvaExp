"use client";

import {useEffect, useRef, useState} from "react";
import {useTranslations} from "next-intl";
import {Link} from "@/i18n/navigation";
import {grantAnalyticsConsent, revokeAnalyticsConsent} from "@/lib/analytics";
import {
  CONSENT_OPEN_EVENT,
  readConsent,
  writeConsent,
  type ConsentDecision,
  type ConsentStorage
} from "@/lib/consent";
import {Container} from "@/components/ui/Container";

type Props = {
  measurementId: string | null;
  gtmId: string | null;
};

/** localStorage may be blocked (private mode, site data restrictions). */
function browserStorage(): ConsentStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Opt-in analytics notice. It loads only when the server has a valid GA4
 * measurement ID and/or a valid GTM container ID on an indexable site.
 * Nothing from Google is requested until the visitor accepts; the choice is
 * stored in localStorage and can be reopened from the footer settings button.
 * It is a non-modal region: it does not lock scrolling or take focus on first
 * load.
 */
export function AnalyticsConsent({measurementId, gtmId}: Props) {
  const t = useTranslations("Consent");
  const bannerRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [reopenCount, setReopenCount] = useState(0);

  // Read the saved decision after hydration: no banner flash and no Google
  // request on the server render.
  useEffect(() => {
    const stored = readConsent(browserStorage());

    if (stored === "granted") {
      grantAnalyticsConsent(measurementId, gtmId);
    }

    if (stored === null) {
      // Defer the state change out of the effect body (and past paint).
      const frame = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(frame);
    }
  }, [gtmId, measurementId]);

  // A settings button asks the mounted banner to show again.
  useEffect(() => {
    function open() {
      setVisible(true);
      setReopenCount((count) => count + 1);
    }

    window.addEventListener(CONSENT_OPEN_EVENT, open);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, open);
  }, []);

  // Reopening moves focus to the banner; the first load never does.
  useEffect(() => {
    if (!visible || reopenCount === 0) return;
    bannerRef.current?.focus({preventScroll: true});
  }, [reopenCount, visible]);

  function decide(decision: ConsentDecision) {
    writeConsent(browserStorage(), decision);

    if (decision === "granted") {
      grantAnalyticsConsent(measurementId, gtmId);
    } else {
      revokeAnalyticsConsent();
    }

    setVisible(false);
  }

  if (!visible) return null;

  return (
    <section
      aria-labelledby="alva-consent-title"
      className="fixed inset-x-0 bottom-0 z-70 border-t border-alva-stone bg-alva-paper text-alva-blue shadow-[0_-0.5rem_2rem_rgb(6_26_51_/_0.12)]"
      ref={bannerRef}
      role="region"
      tabIndex={-1}
    >
      <div aria-hidden="true" className="h-1 bg-brand-gradient-x" />
      <Container className="flex flex-col gap-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:flex-row lg:items-end lg:justify-between lg:gap-10">
        <div className="max-w-[62ch]">
          <h2 className="font-serif text-card-title" id="alva-consent-title">
            {t("title")}
          </h2>
          <p className="mt-2 text-ui-sm text-pretty">{t("description")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-alva-blue bg-alva-blue px-5 py-2 text-ui-sm font-medium text-alva-paper transition-colors duration-200 ease-(--ease-brand) hover:border-alva-green hover:bg-alva-green focus-visible:border-alva-green focus-visible:bg-alva-green"
            onClick={() => decide("granted")}
            type="button"
          >
            {t("accept")}
          </button>
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-alva-blue bg-transparent px-5 py-2 text-ui-sm font-medium text-alva-blue transition-colors duration-200 ease-(--ease-brand) hover:bg-alva-blue hover:text-alva-paper"
            onClick={() => decide("denied")}
            type="button"
          >
            {t("reject")}
          </button>
          <Link
            className="inline-flex min-h-11 items-center text-ui-sm underline decoration-1 underline-offset-4 transition-colors duration-200 hover:text-alva-green"
            href="/cookie-policy"
          >
            {t("policyLink")}
          </Link>
        </div>
      </Container>
    </section>
  );
}
