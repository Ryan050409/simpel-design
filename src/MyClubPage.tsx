import { useEffect, useState } from "react";
import type { Team, ClubHistory } from "./types.ts";
import { translations, type Language } from "./translations.ts";
import { Link } from "react-router-dom";
import teamLogos from "./teamLogos.ts";
import { getClubHistory } from "./api";
import { trophyTypes, type TrophyType } from "./clubHistory.ts";
import leagueTitleImage from "./assets/leagueTitle.png";
import knvbCupImage from "./assets/knvbCup.png";
import dutchSuperCupImage from "./assets/dutchSuperCup.svg";
import europeanCupImage from "./assets/europeanCup.svg";
import cupWinnersCupImage from "./assets/cupWinnersCup.svg";
import uefaCupImage from "./assets/uefaCup.png";
import uefaSuperCupImage from "./assets/uefaSuperCup.png";
import intercontinentalCupImage from "./assets/intercontinentalCup.png";
import conferenceLeagueImage from "./assets/conferenceLeague.svg";
import clubWorldCupImage from "./assets/clubWorldCup.png";

const trophyImages: Partial<Record<TrophyType, string>> = {
  leagueTitle: leagueTitleImage,
  knvbCup: knvbCupImage,
  dutchSuperCup: dutchSuperCupImage,
  europeanCup: europeanCupImage,
  cupWinnersCup: cupWinnersCupImage,
  uefaCup: uefaCupImage,
  uefaSuperCup: uefaSuperCupImage,
  intercontinentalCup: intercontinentalCupImage,
  conferenceLeague: conferenceLeagueImage,
  clubWorldCup: clubWorldCupImage,
};

const nationalTrophyTypes: TrophyType[] = [
  "leagueTitle",
  "knvbCup",
  "dutchSuperCup",
  "firstDivision",
];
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

  const trophyGroups = trophyTypes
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
  const trophySections = [
    {
      id: "national",
      title: t.clubNationalTrophies,
      groups: trophyGroups.filter((group) =>
        nationalTrophyTypes.includes(group.type),
      ),
    },
    {
      id: "international",
      title: t.clubInternationalTrophies,
      groups: trophyGroups.filter(
        (group) => !nationalTrophyTypes.includes(group.type),
      ),
    },
  ].filter((section) => section.groups.length > 0);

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
          {/* Prijzenkast */}

          <section
            className="dashboard-panel my-club-trophies"
            aria-labelledby="club-trophies-heading"
          >
            <div className="dashboard-section-heading">
              <h2 id="club-trophies-heading">{t.clubTrophies}</h2>

              <span className="dashboard-section-count">{trophies.length}</span>
            </div>

            {trophySections.length > 0 ? (
              trophySections.map((section) => (
                <div
                  className={`club-trophy-section club-trophy-section--${section.id}`}
                  key={section.id}
                >
                  <h3>{section.title}</h3>

                  <div className="club-trophies-grid">
                    {section.groups.map((group) => (
                      <details
                        className={`my-club-trophy my-club-trophy--${group.type}`}
                        key={group.type}
                      >
                        <summary>
                          <span className="club-trophy-icon" aria-hidden="true">
                            {trophyImages[group.type] ? (
                              <img
                                src={trophyImages[group.type]}
                                alt=""
                                width={76}
                                height={76}
                              />
                            ) : (
                              <svg
                                viewBox="0 0 24 24"
                                width="48"
                                height="48"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.5"
                              >
                                <path d="M12 2 21 6v6c0 5-9 10-9 10S3 17 3 12V6Z" />
                                <path d="m8 12 3 3 5-6" />
                              </svg>
                            )}
                          </span>

                          <div className="club-trophy-info">
                            <strong className="club-trophy-count">
                              {group.count}
                            </strong>

                            <span className="my-club-trophy-name">
                              {group.label}
                            </span>

                            <span className="club-trophy-latest">
                              {t.clubTrophyLastWon}: {group.years[0]}
                            </span>
                          </div>
                        </summary>

                        <div className="my-club-trophy-years">
                          {group.years.map((year) => (
                            <span key={year}>{year}</span>
                          ))}
                        </div>
                      </details>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <p className="dashboard-empty-note">{t.clubNoTrophies}</p>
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
