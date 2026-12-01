import type {Metadata} from "next";
import {getTranslations} from "next-intl/server";
import {getSiteContent} from "@/content";
import {isAnalyticsEnabled} from "@/lib/analytics";
import {resolveLocale} from "@/lib/locale";
import {buildPageMetadata} from "@/lib/seo";
import {ConsentSettingsButton} from "@/components/consent/ConsentSettingsButton";
import {buttonClasses} from "@/components/ui/ButtonLink";
import {Container} from "@/components/ui/Container";
import {Emphasis} from "@/components/ui/Emphasis";
import {Prose} from "@/components/ui/Prose";
import {Section} from "@/components/ui/Section";
import {TextLink} from "@/components/ui/TextLink";

type Props = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);

  // Legal page under review: keep it noindex and out of the sitemap.
  return buildPageMetadata({
    locale,
    href: "/cookie-policy",
    meta: getSiteContent(locale).cookiePolicy.meta,
    noindex: true
  });
}

/** Minimal cookie policy: what is stored, why, and how to change the choice. */
export default async function CookiePolicyPage({params}: Props) {
  const locale = resolveLocale((await params).locale);
  const content = getSiteContent(locale).cookiePolicy;
  const consent = await getTranslations({locale, namespace: "Consent"});
  const ui = await getTranslations({locale, namespace: "Ui"});
  const analyticsEnabled = isAnalyticsEnabled();
  const columns = content.cookies.columns;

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
            {content.hero.lead}
          </p>
        </Container>
      </Section>

      <Section bordered index={false}>
        <Container>
          <div className="max-w-[68ch]">
            <h2 className="text-title">{content.overview.heading}</h2>
            <Prose className="mt-5" paragraphs={content.overview.paragraphs} />
          </div>

          <h2 className="mt-14 text-title">{content.cookies.heading}</h2>
          {/* The table keeps its columns readable and scrolls on small screens. */}
          <div className="mt-5 max-w-5xl overflow-x-auto">
            <table className="w-full min-w-[46rem] border-collapse text-left">
              <caption className="mb-4 text-left font-mono text-eyebrow uppercase text-alva-green">
                {content.cookies.caption}
              </caption>
              <thead>
                <tr className="border-b border-alva-blue/30">
                  <th
                    className="py-3 pr-6 align-bottom font-mono text-caption uppercase"
                    scope="col"
                  >
                    {columns.name}
                  </th>
                  <th
                    className="py-3 pr-6 align-bottom font-mono text-caption uppercase"
                    scope="col"
                  >
                    {columns.purpose}
                  </th>
                  <th
                    className="py-3 pr-6 align-bottom font-mono text-caption uppercase"
                    scope="col"
                  >
                    {columns.provider}
                  </th>
                  <th
                    className="py-3 align-bottom font-mono text-caption uppercase"
                    scope="col"
                  >
                    {columns.duration}
                  </th>
                </tr>
              </thead>
              <tbody>
                {content.cookies.rows.map((row) => (
                  <tr className="border-b border-alva-stone align-top" key={row.name}>
                    <th
                      className="py-4 pr-6 text-left font-mono text-ui font-medium whitespace-nowrap"
                      scope="row"
                    >
                      {row.name}
                    </th>
                    <td className="py-4 pr-6 text-ui-sm">{row.purpose}</td>
                    <td className="py-4 pr-6 text-ui-sm">{row.provider}</td>
                    <td className="py-4 text-ui-sm whitespace-nowrap">{row.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-14 grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <h2 className="text-title">{content.preference.heading}</h2>
              <Prose className="mt-5" paragraphs={content.preference.paragraphs} />
              {analyticsEnabled ? (
                <div className="mt-6">
                  <ConsentSettingsButton
                    className={buttonClasses("secondary", "small", "rounded-full!")}
                  >
                    {consent("settings")}
                  </ConsentSettingsButton>
                </div>
              ) : null}
            </div>

            <div>
              <h2 className="text-title">{content.managing.heading}</h2>
              <Prose className="mt-5" paragraphs={content.managing.paragraphs} />
            </div>
          </div>

          <div className="mt-14 max-w-[68ch] border-t border-alva-stone pt-10">
            <h2 className="text-title">{content.links.heading}</h2>
            <ul className="mt-5 grid gap-2">
              <li>
                <TextLink href="/privacy-notice">
                  {content.links.privacyLabel}
                </TextLink>
              </li>
              <li>
                <a
                  className="group inline-flex min-h-11 items-center gap-3 text-ui text-alva-blue no-underline transition-colors duration-150 hover:text-alva-green focus-visible:text-alva-green"
                  href={content.links.optOutUrl}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <span className="bg-brand-gradient-x bg-[length:100%_1px] bg-bottom bg-no-repeat pb-1 transition-[background-size] duration-300 ease-(--ease-brand) group-hover:bg-[length:100%_2px]">
                    {content.links.optOutLabel}
                  </span>
                  <span className="sr-only"> {ui("opensInNewTab")}</span>
                </a>
              </li>
            </ul>
          </div>
        </Container>
      </Section>
    </>
  );
}
