import type {Metadata} from "next";
import {getSiteContent} from "@/content";
import {resolveLocale} from "@/lib/locale";
import {buildPageSchema} from "@/lib/schema";
import {buildPageMetadata, pageUrl} from "@/lib/seo";
import {JsonLd} from "@/components/seo/JsonLd";
import {Approach} from "@/components/home/Approach";
import {Hero} from "@/components/home/Hero";
import {Region} from "@/components/home/Region";
import {Relationships} from "@/components/home/Relationships";
import {SharedVision} from "@/components/home/SharedVision";
import {Team} from "@/components/home/Team";
import {WhyPartner} from "@/components/home/WhyPartner";
import {CtaPanel} from "@/components/ui/CtaPanel";
import {Bloom, type BloomFrom} from "@/components/motion/Bloom";

type Props = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);

  return buildPageMetadata({
    locale,
    href: "/",
    meta: getSiteContent(locale).home.meta
  });
}

/**
 * Home. Sections follow the brief's order exactly. At the main boundaries the
 * incoming section expands from a point over the previous one (see Bloom):
 * the expansion from the United States into Latin America.
 */
export default async function HomePage({params}: Props) {
  const locale = resolveLocale((await params).locale);
  const content = getSiteContent(locale).home;

  const sections = [
    <Hero content={content.hero} key="hero" locale={locale} />,
    <SharedVision content={content.sharedVision} key="shared-vision" />,
    <WhyPartner content={content.whyPartner} key="why-partner" />,
    <Region content={content.region} key="region" locale={locale} />,
    <Approach content={content.approach} key="approach" locale={locale} />,
    <Relationships content={content.relationships} key="relationships" />,
    <Team content={content.team} key="team" locale={locale} />,
    <CtaPanel
      body={content.finalCta.body}
      cta={content.finalCta.cta}
      heading={content.finalCta.heading}
      key="cta"
      locale={locale}
    />
  ];

  // Sections that bloom, with the surface they grow over (the bottom of the
  // previous section).
  const blooms: Record<string, BloomFrom> = {
    "shared-vision": "blue",
    region: "paper",
    approach: "green",
    cta: "paper"
  };

  return (
    <>
      <JsonLd
        data={buildPageSchema({
          locale,
          url: pageUrl(locale, "/"),
          homeUrl: pageUrl(locale, "/"),
          name: content.meta.title,
          description: content.meta.description,
          includeService: true
        })}
      />
      {sections.map((section) => {
        const from = blooms[String(section.key)];

        return from ? (
          <Bloom from={from} key={String(section.key)}>
            {section}
          </Bloom>
        ) : (
          section
        );
      })}
    </>
  );
}
