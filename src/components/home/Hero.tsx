import type {HomeContent, Locale} from "@/content/types";
import {BRAND_DESCRIPTOR} from "@/content/brand";
import {BrandShapes, Lattice} from "@/components/ui/Backdrop";
import {ButtonLink} from "@/components/ui/ButtonLink";
import {Container} from "@/components/ui/Container";
import {Emphasis} from "@/components/ui/Emphasis";
import {EnglishTerm} from "@/components/ui/EnglishTerm";
import {Prose} from "@/components/ui/Prose";
import {OverviewVideo} from "./OverviewVideo";

type Props = {
  content: HomeContent["hero"];
  locale: Locale;
};

/**
 * Cover-style hero (brand deck): solid blue with the hairline lattice and
 * the oversized A mark from the logo (ribbon included). The brand gradient
 * runs along the bottom edge, and the title closes in italics. On load the
 * strip and rules are drawn and the content enters in sequence (see
 * PageMotion).
 */
export function Hero({content, locale}: Props) {
  return (
    <section
      className="relative isolate flex min-h-[calc(100svh-var(--spacing-header))] flex-col overflow-x-clip bg-alva-blue pt-[clamp(2.5rem,6svh,5rem)] pb-[clamp(3rem,7svh,5.5rem)] text-alva-paper"
      data-m="hero"
      data-surface="dark"
    >
      <Lattice />
      <BrandShapes className="top-0 right-0" markId="hero" />

      <Container className="flex flex-1 flex-col">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-x-8">
          <div className="min-w-0 lg:col-span-6">
            <div
              className="mb-[clamp(1.5rem,2.5vw,2.25rem)]"
              data-m-i="lockup"
              data-m-pre=""
            >
              <p className="flex items-center gap-4 font-mono text-eyebrow text-alva-stone">
                <span
                  aria-hidden="true"
                  className="h-px w-10 shrink-0 bg-alva-stone"
                  data-m="rule"
                />
                <span>
                  <EnglishTerm locale={locale}>{BRAND_DESCRIPTOR}</EnglishTerm>
                </span>
              </p>
            </div>
            {/* The emphasized close ("América Latina.") always starts its
                own line and never wraps inside. */}
            <h1
              className="text-hero-title [&_em]:block [&_em]:whitespace-nowrap"
              data-m-i="title"
              data-m-pre=""
            >
              <Emphasis text={content.title} />
            </h1>
            <p
              className="mt-[clamp(1.75rem,3vw,2.5rem)] max-w-[26ch] text-hero-lead text-pretty text-alva-stone"
              data-m-i="lead"
              data-m-pre=""
            >
              {content.lead}
            </p>

            {/* Stacked full-width on mobile; from sm they sit side by side at
                content width and wrap if both labels do not fit. */}
            <div className="mt-[clamp(1.5rem,2.5vw,2rem)] flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap">
              <div className="min-w-0" data-m-i="cta" data-m-pre="">
                <ButtonLink
                  className="w-full sm:w-auto"
                  href={content.primaryCta.href}
                  size="default"
                  variant="inverse-accent"
                >
                  {content.primaryCta.label}
                </ButtonLink>
              </div>
              <div className="min-w-0" data-m-i="cta" data-m-pre="">
                <ButtonLink
                  className="w-full sm:w-auto"
                  href={content.secondaryCta.href}
                  size="default"
                  variant="outline-inverse"
                >
                  {content.secondaryCta.label}
                </ButtonLink>
              </div>
            </div>
          </div>

          {/* Same "cta" beat as the buttons: the video is the third action of
              the first screen and enters right after them. */}
          {/* lg:translate-y-8 nudges the video down visually without changing
              the row height or the left column's centering. */}
          <div className="min-w-0 lg:col-span-6 lg:translate-y-8" data-m-i="cta" data-m-pre="">
            <OverviewVideo video={content.video} />
          </div>
        </div>

        <div className="relative mt-[clamp(2.5rem,6svh,4.5rem)] pt-6 lg:pt-8">
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-px bg-alva-stone"
            data-m="rule"
          />
          <div className="max-w-[70ch] lg:max-w-none" data-m-i="text" data-m-pre="">
            <Prose
              className="lg:grid-cols-2 lg:gap-x-8"
              locale={locale}
              paragraphs={content.paragraphs}
            />
          </div>

          <p
            className="mt-8 border-t border-alva-stone pt-5 font-mono text-eyebrow"
            data-m-i="text"
            data-m-pre=""
          >
            <EnglishTerm locale={locale}>{content.formula}</EnglishTerm>
          </p>
        </div>
      </Container>

      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-2 bg-brand-gradient-x"
        data-m="strip"
        data-m-pre=""
      />
    </section>
  );
}
