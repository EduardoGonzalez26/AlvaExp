import type {HomeContent, Locale} from "@/content/types";
import {getVisibleTeamMembers} from "@/content/team";
import {Container} from "@/components/ui/Container";
import {Emphasis} from "@/components/ui/Emphasis";
import {Section} from "@/components/ui/Section";
import {TeamGrid} from "@/components/ui/TeamGrid";
import {TextLink} from "@/components/ui/TextLink";

type Props = {
  content: HomeContent["team"];
  locale: Locale;
};

/**
 * "Meet the people behind Alva". Which members show is decided by the
 * `visible` field in the team content, edited from the admin panel.
 */
export function Team({content, locale}: Props) {
  const members = getVisibleTeamMembers();

  return (
    <Section wave>
      <Container>
        <h2 className="mb-heading max-w-[20ch] text-display-2 text-balance">
          <Emphasis text={content.heading} />
        </h2>

        <TeamGrid locale={locale} members={members} variant="summary" />

        <div className="mt-[clamp(2.5rem,5vw,4rem)] border-t border-alva-stone pt-[clamp(1.5rem,3vw,2rem)]">
          <TextLink href={content.link.href}>{content.link.label}</TextLink>
        </div>
      </Container>
    </Section>
  );
}
