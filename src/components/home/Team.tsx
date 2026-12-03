import type {HomeContent, Locale} from "@/content/types";
import {getVisibleTeamMembers} from "@/content/team";
import {ButtonLink} from "@/components/ui/ButtonLink";
import {Container} from "@/components/ui/Container";
import {Emphasis} from "@/components/ui/Emphasis";
import {Section} from "@/components/ui/Section";
import {TeamGrid} from "@/components/ui/TeamGrid";

type Props = {
  content: HomeContent["team"];
  locale: Locale;
};

/**
 * "Meet the people behind Alva". Which members show is decided by the
 * `visible` field in the team content, edited from the admin panel.
 *
 * Uses the same carousel as About (TeamGrid) with the short home summary.
 * The filing-cabinet version (./TeamCabinet) is kept, unused for now.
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

        <div className="mt-[clamp(1.5rem,3vw,2.5rem)] flex justify-center">
          <ButtonLink className="max-sm:w-full" href={content.link.href} size="large">
            {content.link.label}
          </ButtonLink>
        </div>
      </Container>
    </Section>
  );
}
