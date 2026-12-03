import type {Metadata} from "next";
import {getSiteContent} from "@/content";
import {getTeamContact} from "@/content/team";
import {resolveLocale} from "@/lib/locale";
import {buildPageMetadata} from "@/lib/seo";
import {Container} from "@/components/ui/Container";
import {Emphasis} from "@/components/ui/Emphasis";
import {LocalizedText} from "@/components/ui/LocalizedText";
import {Prose} from "@/components/ui/Prose";
import {Section} from "@/components/ui/Section";
import {TextLink} from "@/components/ui/TextLink";

type Props = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);

  // Provisional draft: keep it noindex and out of the sitemap until legal
  // review.
  return buildPageMetadata({
    locale,
    href: "/privacy-notice",
    meta: getSiteContent(locale).privacyNotice.meta,
    noindex: true
  });
}

/**
 * Provisional privacy notice. The copy lives in the site content (ES/EN) and
 * is edited from /admin; the draft banner makes clear it was written with AI
 * and still needs legal review. The contact email comes from team.json, so it
 * matches the footer.
 */
export default async function PrivacyNoticePage({params}: Props) {
  const locale = resolveLocale((await params).locale);
  const content = getSiteContent(locale).privacyNotice;
  const {email} = getTeamContact(locale);

  return (
    <>
      <Section className="min-h-[44vh]" index={false} wave>
        <Container>
          <p className="font-mono text-eyebrow text-alva-green uppercase">
            {content.hero.eyebrow}
          </p>
          <h1 className="mt-5 max-w-[22ch] text-display-2 text-balance">
            <Emphasis text={content.hero.title} />
          </h1>
          <p className="mt-6 max-w-[60ch] text-lead text-pretty">
            <LocalizedText locale={locale} text={content.hero.lead} />
          </p>

          <div
            className="mt-10 max-w-[68ch] rounded-lg border border-alva-blue/25 bg-alva-stone/50 p-5 md:p-6"
            role="note"
          >
            <p className="font-mono text-eyebrow text-alva-green uppercase">
              {content.draft.label}
            </p>
            <p className="mt-2 text-ui-sm text-pretty">
              <LocalizedText locale={locale} text={content.draft.text} />
            </p>
          </div>

          <p className="mt-6 font-mono text-eyebrow text-alva-blue/70 uppercase">
            {content.updated}
          </p>
        </Container>
      </Section>

      <Section bordered index={false}>
        <Container>
          <div className="grid max-w-[68ch] gap-12">
            {content.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-title">{section.heading}</h2>
                <Prose className="mt-5" locale={locale} paragraphs={section.paragraphs} />
              </section>
            ))}
          </div>

          <div className="mt-14 max-w-[68ch] rounded-lg border border-alva-blue/25 p-5 md:p-6">
            <h2 className="text-title">{content.contact.heading}</h2>
            <p className="mt-3 text-body">
              <LocalizedText locale={locale} text={content.contact.text} />
            </p>
            {email ? (
              <a
                className="mt-3 inline-flex min-h-11 items-center text-ui text-alva-blue underline decoration-alva-blue/40 underline-offset-4 transition-colors duration-150 hover:text-alva-green hover:decoration-alva-green focus-visible:text-alva-green"
                href={`mailto:${email}`}
              >
                <span className="sr-only">{content.contact.emailLabel}: </span>
                {email}
              </a>
            ) : null}
          </div>

          <div className="mt-14 max-w-[68ch] border-t border-alva-stone pt-10">
            <TextLink href="/cookie-policy">{content.links.cookieLabel}</TextLink>
          </div>
        </Container>
      </Section>
    </>
  );
}
