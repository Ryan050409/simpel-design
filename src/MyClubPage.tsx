import { useEffect, useState } from "react";
import type { Team, ClubHistory } from "./types.ts";
import { translations, type Language } from "./translations.ts";
import { Link } from "react-router-dom";
import teamLogos from "./teamLogos.ts";
import { getClubHistory } from "./api";
import { trophyTypes } from "./clubHistory.ts";

type MyClubPageProps = {
  team: string;
  language: Language;
  teams: Team[];
};

function MyClubPage({ team, language, teams }: MyClubPageProps) {
  const t = translations[language];

  const teamId = teams.find((item) => item.name === team)?.id;

  const [historyResult, setHistoryResult] = useState<{
    teamId: number;
    data: ClubHistory | null;
  } | null>(null);

  useEffect(() => {
    if (teamId === undefined) return;

    let cancelled = false;

    async function loadHistory(id: number) {
      try {
        const data = await getClubHistory(id);

        if (!cancelled) {
          setHistoryResult({ teamId: id, data });
        }
      } catch {
        if (!cancelled) {
          setHistoryResult({ teamId: id, data: null });
        }
      }
    }

    void loadHistory(teamId);

    return () => {
      cancelled = true;
    };
  }, [teamId]);

  const clubHistory =
    historyResult?.teamId === teamId ? historyResult?.data : undefined;

  const clubProfile = clubHistory?.profile;
  const clubTranslation = clubProfile?.translations?.find(
    (item) => item.language === language,
  );

  const historyText = clubTranslation?.history?.trim();
  const cultureText = clubTranslation?.culture?.trim();
  const trophies = (clubHistory?.trophies ?? []).filter((trophy) =>
    trophyTypes.some((type) => type === trophy.trophyType),
  );

  const locale = language === "sp" ? "es" : language;

  const numberFormatter = new Intl.NumberFormat(locale);

  const foundedDate = clubProfile?.foundedDate
    ? new Date(clubProfile.foundedDate)
    : null;

  const formattedFoundedDate =
    foundedDate && !Number.isNaN(foundedDate.getTime())
      ? foundedDate.toLocaleDateString(locale, {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })
      : "—";
  const timeline: {
    id: string;
    year: number;
    title: string;
    description: string | null;
  }[] = [];

  if (foundedDate && !Number.isNaN(foundedDate.getTime())) {
    timeline.push({
      id: "founded",
      year: foundedDate.getUTCFullYear(),
      title: t.clubFoundedDate,
      description: formattedFoundedDate,
    });
  }

  if (clubProfile?.stadiumOpenedYear != null) {
    timeline.push({
      id: "stadium",
      year: clubProfile.stadiumOpenedYear,
      title: t.clubStadiumOpenedYear,
      description: clubProfile.stadium,
    });
  }

  for (const milestone of clubHistory?.milestones ?? []) {
    const translation = milestone.translations.find(
      (item) => item.language === language,
    );

    if (!translation) continue;

    timeline.push({
      id: `milestone-${milestone.id}`,
      year: milestone.year,
      title: translation.title,
      description: translation.description,
    });
  }

  timeline.sort((a, b) => a.year - b.year);
  const clubLegends = (clubHistory?.legends ?? []).flatMap((legend) => {
    const translation = legend.translations.find(
      (item) => item.language === language,
    );

    return translation ? [{ ...legend, translation }] : [];
  });
  const websiteUrl = clubProfile?.websiteUrl;

  const hasWebsite = websiteUrl && /^https?:\/\//i.test(websiteUrl);

  return (
    <main className="dashboard my-club-page">
      {/* Clubheader */}

      <header className="dashboard-hero my-club-hero">
        <div className="my-club-identity">
          <div className="my-club-logo">
            {teamLogos[team] ? (
              <img src={teamLogos[team]} alt="" />
            ) : (
              <span aria-hidden="true">⚽</span>
            )}
          </div>

          <div className="my-club-title">
            <span className="dashboard-eyebrow">{t.myClub}</span>

            <h1>{team}</h1>

            {clubProfile?.nickname && <p>{clubProfile.nickname}</p>}
          </div>
        </div>

        {clubHistory && (
          <dl className="my-club-facts">
            <div>
              <dt>{t.clubFoundedDate}</dt>
              <dd>{formattedFoundedDate}</dd>
            </div>

            <div>
              <dt>{t.clubHistoryCity}</dt>
              <dd>{clubProfile?.city || "—"}</dd>
            </div>

            <div>
              <dt>{t.clubColors}</dt>
              <dd>{clubProfile?.clubColors || "—"}</dd>
            </div>
          </dl>
        )}
      </header>

      {teamId === undefined ? (
        <p role="status">{t.clubNotFound}</p>
      ) : clubHistory === undefined ? (
        <p role="status">{t.loading}</p>
      ) : clubHistory === null ? (
        <p role="alert">{t.error}</p>
      ) : (
        <>
          {/* Stadion */}

          <section
            className="dashboard-panel my-club-stadium"
            aria-labelledby="club-stadium-heading"
          >
            {clubProfile?.stadiumImagePath && (
              <img
                className="club-stadium-image"
                src={clubProfile.stadiumImagePath}
                alt={clubProfile.stadium || t.clubStadium}
                loading="lazy"
              />
            )}

            <div className="my-club-stadium-content">
              <span className="dashboard-eyebrow">{t.clubStadium}</span>

              <h2 id="club-stadium-heading">{clubProfile?.stadium || "—"}</h2>

              <dl className="my-club-stadium-facts">
                <div>
                  <dt>{t.clubStadiumCapacity}</dt>
                  <dd>
                    {clubProfile?.stadiumCapacity != null
                      ? numberFormatter.format(clubProfile.stadiumCapacity)
                      : "—"}
                  </dd>
                </div>

                <div>
                  <dt>{t.clubStadiumOpenedYear}</dt>
                  <dd>{clubProfile?.stadiumOpenedYear ?? "—"}</dd>
                </div>
              </dl>
            </div>
          </section>
          {/* ClubGeschiedenis */}

          {historyText && (
            <section
              className="dashboard-panel my-club-information"
              aria-labelledby="club-history-heading"
            >
              <h2 id="club-history-heading">{t.clubHistory}</h2>

              <p>{historyText}</p>
            </section>
          )}
          {/* Clubcultuur */}

          {cultureText && (
            <section
              className="dashboard-panel my-club-information"
              aria-labelledby="club-culture-heading"
            >
              <h2 id="club-culture-heading">{t.clubCulture}</h2>

              <p>{cultureText}</p>
            </section>
          )}
          {/* Historische tijdlijn */}

          {timeline.length > 0 && (
            <section
              className="dashboard-panel my-club-information my-club-timeline"
              aria-labelledby="club-timeline-heading"
            >
              <h2 id="club-timeline-heading">{t.clubTimeline}</h2>

              <ol className="my-club-timeline-list" role="list">
                {timeline.map((item) => (
                  <li className="my-club-timeline-entry" key={item.id}>
                    <span className="my-club-timeline-year">{item.year}</span>

                    <div className="my-club-timeline-content">
                      <h3>{item.title}</h3>

                      {item.description && <p>{item.description}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {/* Clublegendes */}

          {clubLegends.length > 0 && (
            <section
              className="dashboard-panel my-club-information"
              aria-labelledby="club-legends-heading"
            >
              <h2 id="club-legends-heading">{t.clubLegends}</h2>

              <div className="my-club-legends-grid">
                {clubLegends.map((legend) => (
                  <article className="my-club-legend-card" key={legend.id}>
                    <div className="my-club-legend-header">
                      <div className="my-club-legend-image">
                        <span aria-hidden="true">
                          {legend.name.charAt(0).toUpperCase()}
                        </span>

                        {legend.imagePath && (
                          <img
                          key={legend.imagePath}
                          src={legend.imagePath}
                            alt=""
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                          />
                        )}
                      </div>

                      <div className="my-club-legend-identity">
                        <h3> {legend.name}</h3>

                        {legend.translation.role && (
                          <span className="my-club-legend-role">
                            {legend.translation.role}
                          </span>
                        )}

                        {(legend.firstYear !== null ||
                          legend.lastYear !== null) && (
                          <span className="my-club-legend-period">
                            {legend.firstYear ?? "?"} - {legend.lastYear ?? "?"}
                          </span>
                        )}
                      </div>
                    </div>

                    <p>{legend.translation.description}</p>
                  </article>
                ))}
              </div>
            </section>
          )}
          {/* Hall of Fame */}

          <Link
            to="/hall-of-fame"
            className="dashboard-panel my-club-hall-of-fame"
          >
            <span className="my-club-hall-icon" aria-hidden="true">
              🏆
            </span>

            <div className="my-club-hall-content">
              <h2>Hall of Fame</h2>

              <p>
                {t.clubTrophies}: {numberFormatter.format(trophies.length)}
              </p>
            </div>

            <span className="my-club-hall-arrow" aria-hidden="true">
              →
            </span>
          </Link>
          {/* Verwijzingen */}

          <nav className="dashboard-panel my-club-links">
            <Link to={`/competitie/clubs/${teamId}`}>
              {t.clubMatchStatistics}
              <span aria-hidden="true">→</span>
            </Link>

            <Link to="/wedstrijden">
              {t.viewMatches}
              <span aria-hidden="true">→</span>
            </Link>

            {hasWebsite && (
              <a href={websiteUrl} target="_blank" rel="noopener noreferrer">
                {t.clubWebsite}
                <span aria-hidden="true">↗</span>
              </a>
            )}
          </nav>
        </>
      )}
    </main>
  );
}

export default MyClubPage;
