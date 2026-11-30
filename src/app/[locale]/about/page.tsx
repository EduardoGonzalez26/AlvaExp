import type {Metadata} from "next";
import {getTranslations} from "next-intl/server";
import {getSiteContent} from "@/content";
import {resolveLocale} from "@/lib/locale";
import {buildPageSchema} from "@/lib/schema";
import {buildPageMetadata, pageUrl} from "@/lib/seo";
import {JsonLd} from "@/components/seo/JsonLd";
import {AboutTeam} from "@/components/about/AboutTeam";
import {Partnership} from "@/components/about/Partnership";
import {TogetherDiagram} from "@/components/about/TogetherDiagram";
import {WhatWeBring} from "@/components/about/WhatWeBring";
import {ClosingStatement} from "@/components/ui/ClosingStatement";
import {CtaPanel} from "@/components/ui/CtaPanel";
import {PageHero} from "@/components/ui/PageHero";

type Props = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);

  return buildPageMetadata({
    locale,
    href: "/about",
    meta: getSiteContent(locale).about.meta
  });
}

/** About Alva. Sections follow the brief's order exactly. */
export default async function AboutPage({params}: Props) {
  const locale = resolveLocale((await params).locale);
  const content = getSiteContent(locale).about;
  const nav = await getTranslations({locale, namespace: "Nav"});

  return (
    <>
      <JsonLd
        data={buildPageSchema({
          locale,
          url: pageUrl(locale, "/about"),
          homeUrl: pageUrl(locale, "/"),
          name: content.meta.title,
          description: content.meta.description,
          breadcrumbName: nav("about")
        })}
      />
      <PageHero
        locale={locale}
        paragraphs={content.hero.paragraphs}
        signature={<TogetherDiagram {...content.hero.diagram} />}
        title={content.hero.title}
      />
      <WhatWeBring content={content.together} />
      <Partnership content={content.partnership} />
      <AboutTeam content={content.team} locale={locale} />
      <ClosingStatement
        body={content.working.body}
        bordered
        heading={content.working.heading}
      />
      <CtaPanel cta={content.working.cta} locale={locale} />
    </>
  );
}
