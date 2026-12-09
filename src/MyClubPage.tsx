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

function MyClubPage({
  team,
  language,
  teams,
}: MyClubPageProps) {
  const t = translations[language];

  const teamId = teams.find(
    (item) => item.name === team,
  )?.id;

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
    historyResult?.teamId === teamId
      ? historyResult?.data
      : undefined;

  const clubProfile = clubHistory?.profile;
  const trophies = clubHistory?.trophies ?? [];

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

  const trophyLabels: Record<string, string> = {
    leagueTitle: t.trophyLeagueTitle,
    knvbCup: t.trophyKnvbCup,
    dutchSuperCup: t.trophyDutchSuperCup,
    europeanCup: t.trophyEuropeanCup,
    uefaCup: t.trophyUefaCup,
    intercontinentalCup: t.trophyIntercontinentalCup,
    cupWinnersCup: t.trophyCupWinnersCup,
uefaSuperCup: t.trophyUefaSuperCup,
firstDivision: t.trophyFirstDivision,
conferenceLeague: t.trophyConferenceLeague,
clubWorldCup: t.trophyClubWorldCup,
  };

  const categories = [
    ...new Set([
      ...trophyTypes,
      ...trophies.map((trophy) => trophy.trophyType),
    ]),
  ];

  const trophyGroups = categories
    .map((type) => {
      const years = trophies
        .filter((trophy) => trophy.trophyType === type)
        .map((trophy) => trophy.year)
        .sort((a, b) => b - a);

      return {
        type,
        label: trophyLabels[type] ?? type,
        count: years.length,
        years,
      };
    })
    .filter((group) => group.count > 0);

  const websiteUrl = clubProfile?.websiteUrl;

  const hasWebsite =
    websiteUrl && /^https?:\/\//i.test(websiteUrl);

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
            <span className="dashboard-eyebrow">
              {t.myClub}
            </span>

            <h1>{team}</h1>

            {clubProfile?.nickname && (
              <p>{clubProfile.nickname}</p>
            )}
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
          {/* Prijzenkast */}

          <section
            className="dashboard-panel my-club-trophies"
            aria-labelledby="club-trophies-heading"
          >
            <div className="dashboard-section-heading">
              <h2 id="club-trophies-heading">
                {t.clubTrophies}
              </h2>

              <span className="dashboard-section-count">
                {trophies.length}
              </span>
            </div>

            {trophyGroups.length > 0 ? (
              <div className="club-trophies-grid">
                {trophyGroups.map((group) => (
                  <details
                    className="my-club-trophy"
                    key={group.type}
                  >
                    <summary>
                      <span
                        className="club-trophy-icon"
                        aria-hidden="true"
                      >
                        🏆
                      </span>

                      <strong className="club-trophy-count">
                        {group.count}
                      </strong>

                      <span className="my-club-trophy-name">
                        {group.label}
                      </span>
                    </summary>

                    <div className="my-club-trophy-years">
                      {group.years.map((year) => (
                        <span key={year}>{year}</span>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            ) : (
              <p className="dashboard-empty-note">
                {t.clubNoTrophies}
              </p>
            )}
          </section>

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
              <span className="dashboard-eyebrow">
                {t.clubStadium}
              </span>

              <h2 id="club-stadium-heading">
                {clubProfile?.stadium || "—"}
              </h2>

              <dl className="my-club-stadium-facts">
                <div>
                  <dt>{t.clubStadiumCapacity}</dt>
                  <dd>
                    {clubProfile?.stadiumCapacity != null
                      ? numberFormatter.format(
                          clubProfile.stadiumCapacity,
                        )
                      : "—"}
                  </dd>
                </div>

                <div>
                  <dt>{t.clubStadiumOpenedYear}</dt>
                  <dd>
                    {clubProfile?.stadiumOpenedYear ?? "—"}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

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
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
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