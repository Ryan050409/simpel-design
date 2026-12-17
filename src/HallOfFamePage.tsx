import { useEffect, useState } from "react";
import type { Team, ClubHistory } from "./types.ts";
import { translations, type Language } from "./translations.ts";
import { getClubHistory } from "./api.ts";
import { trophyTypes, type TrophyType } from "./clubHistory.ts";
import teamLogos from "./teamLogos.ts";
import { Link } from "react-router-dom";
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

type HallOfFamePageProps = {
  team: string;
  teams: Team[];
  language: Language;
};

function HallOfFamePage({
  team,
  teams,
  language,
}: HallOfFamePageProps) {
  const t = translations[language];

  const [selectedTeamId, setSelectedTeamId] =
    useState<number | null>(null);

  const selectedTeam =
    teams.find((item) => item.id === selectedTeamId) ??
    teams.find((item) => item.name === team) ??
    teams[0];

  const teamId = selectedTeam?.id;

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

  const trophies = (clubHistory?.trophies ?? []).filter(
    (trophy) =>
      trophyTypes.some((type) => type === trophy.trophyType),
  );

  const trophyLabels: Record<TrophyType, string> = {
    leagueTitle: t.trophyLeagueTitle,
    knvbCup: t.trophyKnvbCup,
    dutchSuperCup: t.trophyDutchSuperCup,
    firstDivision: t.trophyFirstDivision,
    europeanCup: t.trophyEuropeanCup,
    cupWinnersCup: t.trophyCupWinnersCup,
    uefaCup: t.trophyUefaCup,
    conferenceLeague: t.trophyConferenceLeague,
    uefaSuperCup: t.trophyUefaSuperCup,
    intercontinentalCup: t.trophyIntercontinentalCup,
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
        label: trophyLabels[type],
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

  return (
    <main className="dashboard hall-of-fame-page">
      <section className="dashboard-panel hall-of-fame-panel">
        <header className="hall-of-fame-heading">
          <Link to="/mijn-club" className="hall-of-fame-back"> 
          <span aria-hidden="true">←</span>
          {t.myClub} 
          </Link>
          <h1>{t.hallOfFame}</h1>
          <p>{t.clubTrophies}</p>
        </header>

        <label className="hall-of-fame-selector">
          <span>{t.teamLabel}</span>

          <select
            value={teamId ?? ""}
            disabled={teams.length === 0}
            onChange={(event) =>
              setSelectedTeamId(Number(event.target.value))
            }
          >
            {teams.length === 0 && (
              <option value="">{t.clubNotFound}</option>
            )}

            {teams.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        {selectedTeam && (
          <div className="hall-of-fame-club">
            <div className="hall-of-fame-identity">
              {teamLogos[selectedTeam.name] && (
                <img
                  src={teamLogos[selectedTeam.name]}
                  alt=""
                  width={48}
                  height={48}
                />
              )}

              <h2>{selectedTeam.name}</h2>
            </div>

            {clubHistory && (
              <div className="hall-of-fame-total">
                <strong>{trophies.length}</strong>
                <span>{t.clubTrophies}</span>
              </div>
            )}
          </div>
        )}

        {teamId === undefined ? (
          <p role="status">{t.clubNotFound}</p>
        ) : clubHistory === undefined ? (
          <p role="status">{t.loading}</p>
        ) : clubHistory === null ? (
          <p role="alert">{t.error}</p>
        ) : trophySections.length === 0 ? (
          <p className="dashboard-empty-note">
            {t.clubNoTrophies}
          </p>
        ) : (
          <div key={teamId} className="hall-of-fame-content">
            {trophySections.map((section) => (
              <section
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
                        <span
                          className="club-trophy-icon"
                          aria-hidden="true"
                        >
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

                        <span className="club-trophy-info">
                          <strong className="club-trophy-count">
                            {group.count}
                          </strong>

                          <span className="my-club-trophy-name">
                            {group.label}
                          </span>

                          <span className="club-trophy-latest">
                            {t.clubTrophyLastWon}: {group.years[0]}
                          </span>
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
              </section>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default HallOfFamePage;