import { useEffect, useState } from "react";
import type { Player, Match, Team, ClubHistory } from "./types.ts";
import { translations, type Language } from "./translations.ts";
import { Link } from "react-router-dom";
import teamLogos from "./teamLogos.ts";
import { getClubHistory } from "./api";
import { trophyTypes } from "./clubHistory.ts";
function formatMatchDate(date: string, language: Language) {
  const locales: Record<Language, string> = {
    nl: "nl-NL",
    en: "en-GB",
    de: "de-DE",
    fr: "fr-FR",
    sp: "es-ES",
    pt: "pt-PT",
  };

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  const hasKickoffTime =
    parsedDate.getHours() !== 0 || parsedDate.getMinutes() !== 0;

  return new Intl.DateTimeFormat(locales[language], {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(hasKickoffTime && {
      hour: "2-digit",
      minute: "2-digit",
    }),
  }).format(parsedDate);
}
type MyClubPageProps = {
  matches: Match[];
  playerList: Player[];
  team: string;
  language: Language;
  teams: Team[];
};

function MyClubPage({
  matches,
  playerList,
  team,
  language,
  teams,
}: MyClubPageProps) {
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
  const foundedDate = clubProfile?.foundedDate 
  ? new Date(clubProfile.foundedDate) 
  : null; 

  const formattedFoundedDate = 
  foundedDate &&  !Number.isNaN(foundedDate.getTime())
  ? foundedDate.toLocaleDateString( 
    language === "sp" ? "es" : language, 
    { 
      day: "numeric", 
      month: "long", 
      year: "numeric", 
      timeZone: "UTC"
    },
  )
  : "-";
  const trophies = clubHistory?.trophies ?? [];

  const trophyLabels: Record<string, string> = {
    leagueTitle: t.trophyLeagueTitle,
    knvbCup: t.trophyKnvbCup,
    dutchSuperCup: t.trophyDutchSuperCup,
    europeanCup: t.trophyEuropeanCup,
    uefaCup: t.trophyUefaCup,
    intercontinentalCup: t.trophyIntercontinentalCup,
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
  // Alle wedstrijden van het favoriete team
  const teamMatches = matches.filter(
    (match) => match.home === team || match.away === team,
  );

  // Alleen wedstrijden met een volledige uitslag
  const playedMatches = teamMatches.filter(
    (match) =>
      typeof match.homeGoals === "number" &&
      typeof match.awayGoals === "number",
  );

  // Alleen wedstrijden zonder uitslag
  const now = new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const nextMatch = teamMatches
    .filter((match) => {
      const matchDate = new Date(match.date);

      const hasKickoffTime =
        matchDate.getHours() !== 0 || matchDate.getMinutes() !== 0;

      const cutoff = hasKickoffTime ? now : today;

      return (
        match.homeGoals === null &&
        match.awayGoals === null &&
        matchDate.getTime() >= cutoff.getTime()
      );
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];

  const getTeamGoals = (match: Match) =>
    match.home === team ? match.homeGoals : match.awayGoals;

  const getOpponentGoals = (match: Match) =>
    match.home === team ? match.awayGoals : match.homeGoals;

  const recentForm = [...playedMatches]
    .filter((match) => Number.isFinite(Date.parse(match.date)))
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, 5)
    .reverse()
    .map((match) => {
      const scored = getTeamGoals(match)!;
      const conceded = getOpponentGoals(match)!;

      return {
        id: match.id,
        result:
          scored > conceded
            ? ("win" as const)
            : scored === conceded
              ? ("draw" as const)
              : ("loss" as const),
      };
    });

  const formResults = {
    win: { symbol: "✓", label: t.resultWon },
    draw: { symbol: "=", label: t.resultDraw },
    loss: { symbol: "×", label: t.resultLost },
  } as const;
  const wins = playedMatches.filter(
    (match) => getTeamGoals(match)! > getOpponentGoals(match)!,
  ).length;

  const draws = playedMatches.filter(
    (match) => getTeamGoals(match) === getOpponentGoals(match),
  ).length;

  const losses = playedMatches.filter(
    (match) => getTeamGoals(match)! < getOpponentGoals(match)!,
  ).length;

  const points = wins * 3 + draws;

  const goalsFor = playedMatches.reduce(
    (total, match) => total + getTeamGoals(match)!,
    0,
  );

  const goalsAgainst = playedMatches.reduce(
    (total, match) => total + getOpponentGoals(match)!,
    0,
  );

  const goalDifference = goalsFor - goalsAgainst;

  const winPercentage =
    playedMatches.length > 0 ? (wins / playedMatches.length) * 100 : null;

  const averageGoals =
    playedMatches.length > 0 ? goalsFor / playedMatches.length : null;

  const numberFormatter = new Intl.NumberFormat(
    language === "sp" ? "es" : language,
    {
      maximumFractionDigits: 2,
    },
  );

  const teamPlayers = playerList.filter((player) => player.team === team);

  const scorers = teamPlayers.filter((player) => (player.goals ?? 0) > 0);
  const topGoals = Math.max(0, ...scorers.map((player) => player.goals ?? 0));
  const topScorers =
    topGoals > 0 ? scorers.filter((player) => player.goals === topGoals) : [];

  const assistLeaders = teamPlayers.filter(
    (player) => (player.assists ?? 0) > 0,
  );
  const topAssists = Math.max(
    0,
    ...assistLeaders.map((player) => player.assists ?? 0),
  );
  const topAssistPlayers =
    topAssists > 0
      ? assistLeaders.filter((player) => player.assists === topAssists)
      : [];

  const maxGoals = Math.max(goalsFor, goalsAgainst, 1);

  const statCards = [
    {
      label: t.points,
      value: points,
      icon: "🏆",
      detail: t.pointsPerWin,
      style: "points",
    },
    {
      label: t.matches,
      value: playedMatches.length,
      icon: "⚽",
      detail: t.played,
      style: "matches",
    },
    {
      label: t.goalDifference,
      value: `${goalDifference > 0 ? "+" : ""}${goalDifference}`,
      icon: "📊",
      detail: `${goalsFor} - ${goalsAgainst}`,
      style: "difference",
    },
    {
      label: t.winPercentage,
      value:
        winPercentage !== null
          ? `${numberFormatter.format(winPercentage)}%`
          : "—",
      icon: "🎯",
      detail: `${wins} / ${playedMatches.length}`,
      style: "percentage",
    },
    {
      label: t.wins,
      value: wins,
      icon: "✓",
      style: "wins",
    },
    {
      label: t.draw,
      value: draws,
      icon: "＝",
      style: "draws",
    },
    {
      label: t.lost,
      value: losses,
      icon: "↘",
      style: "losses",
    },
    {
      label: t.averageGoals,
      value: averageGoals !== null ? numberFormatter.format(averageGoals) : "—",
      icon: "🥅",
      style: "average",
    },
  ];

  const matchWord =
    playedMatches.length === 1
      ? t.dashboardMatchSingular
      : t.dashboardMatchPlural;
  const noMatchesMessage = `${t.noMatchesForTeam} ${team}. ${t.noMatchesAvailable}`;
  const teamDescription = `${t.teamPerformance} ${team}.`;

  return (
    <main className="dashboard">
      <header className="dashboard-hero">
        <div className="dashboard-hero-content">
          <span className="dashboard-eyebrow">{t.seasonOverview}</span>

          <h1>{t.myClub}</h1>

          <p>
            {t.dashboardTeamIntro} <strong>{team}</strong>
          </p>
        </div>

        <div className="dashboard-team-badge">
          <span className="dashboard-team-logo" aria-hidden="true">
            {teamLogos[team] ? <img src={teamLogos[team]} alt="" /> : "⚽"}
          </span>

          <div>
            <small>{t.selectedClub}</small>
            <strong>{team}</strong>
          </div>
        </div>
      </header>
      {teamId !== undefined && (
        <section
          className="dashboard-panel"
          aria-labelledby="club-profile-heading"
        >
          <div className="dashboard-section-heading">
            <h2 id="club-profile-heading">{t.clubProfile}</h2>
          </div>

          {clubHistory === undefined ? (
            <p role="status">{t.loading}</p>
          ) : clubHistory === null ? (
            <p role="alert">{t.error}</p>
          ) : (
            <dl className="club-profile-details">
  <dt>{t.clubFoundedDate}</dt>
  <dd>{formattedFoundedDate}</dd>

  <dt>{t.clubHistoryCity}</dt>
  <dd>{clubProfile?.city || "—"}</dd>

  <dt>{t.clubNickname}</dt>
  <dd>{clubProfile?.nickname || "—"}</dd>

  <dt>{t.clubColors}</dt>
  <dd>{clubProfile?.clubColors || "—"}</dd>

  <dt>{t.clubStadium}</dt>
  <dd>{clubProfile?.stadium || "—"}</dd>

  <dt>{t.clubStadiumCapacity}</dt>
  <dd>
    {clubProfile?.stadiumCapacity != null
      ? numberFormatter.format(clubProfile.stadiumCapacity)
      : "—"}
  </dd>

  <dt>{t.clubStadiumOpenedYear}</dt>
  <dd>{clubProfile?.stadiumOpenedYear ?? "—"}</dd>

  <dt>{t.clubWebsite}</dt>
<dd>
  {clubProfile?.websiteUrl &&
  /^https?:\/\//i.test(clubProfile.websiteUrl) ? (
    <a
      href={clubProfile.websiteUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      {clubProfile.websiteUrl}
    </a>
  ) : (
    "—"
  )}
</dd>
  {clubProfile?.stadiumImagePath && (
    <>
      <dt>{t.clubStadium}</dt>
      <dd>
        <img
          className="club-stadium-image"
          src={clubProfile.stadiumImagePath}
          alt={clubProfile.stadium || t.clubStadium}
          loading="lazy"
        />
      </dd>
    </>
  )}
</dl>
          )}
        </section>
      )}
      {clubHistory && (
        <section
          className="dashboard-panel"
          aria-labelledby="club-trophies-heading"
        >
          {" "}
          <div className="dashboard-section-heading">
            <h2 id="club-trophies-heading">{t.clubTrophies}</h2>
            <span className="dashboard-section-count">{trophies.length}</span>
          </div>
          {trophyGroups.length > 0 ? (
            <div className="club-trophies-grid">
              {trophyGroups.map((group) => (
                <article className="club-trophy-card" key={group.type}>
                  <span className="club-trophy-icon" aria-hidden="true">
                    🏆
                  </span>
                  <strong className="club-trophy-count">{group.count}</strong>

                  <h3>{group.label}</h3>

                  <p className="club-trophy-years">{group.years.join(" . ")}</p>
                </article>
              ))}
            </div>
          ) : (
            <p className="dashboard-empty-note">{t.clubNoTrophies}</p>
          )}
        </section>
      )}
      <section className="dashboard-section" aria-labelledby="overview-heading">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">{t.atAGlance}</span>
            <h2 id="overview-heading">{t.matchResults}</h2>
          </div>
          <span className="dashboard-section-count">
            {playedMatches.length} {matchWord}
          </span>
        </div>

        <div className="stats-grid dashboard-stats-grid">
          {statCards.map((stat) => (
            <article
              className={`stat-card dashboard-stat-card stat-${stat.style}`}
              key={stat.style}
            >
              <div className="dashboard-stat-top">
                <span className="dashboard-stat-icon" aria-hidden="true">
                  {stat.icon}
                </span>
                <span className="dashboard-stat-label">{stat.label}</span>
              </div>

              <p className="dashboard-stat-value">{stat.value}</p>
              {stat.detail && (
                <span className="dashboard-stat-detail">{stat.detail}</span>
              )}
            </article>
          ))}
        </div>

        {playedMatches.length === 0 && (
          <p className="dashboard-empty-note">{noMatchesMessage}</p>
        )}
      </section>

      <section
        className="dashboard-panel"
        aria-labelledby="upcoming-matches-heading"
      >
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">{t.upcomingMatches}</span>

            <h2 id="upcoming-matches-heading">{t.clubNextMatch}</h2>
          </div>
        </div>

        {nextMatch ? (
          <div className="dashboard-next-match">
            <div className="dashboard-next-match-teams">
              <div className="dashboard-next-match-team">
                {teamLogos[nextMatch.home] && (
                  <img src={teamLogos[nextMatch.home]} alt="" />
                )}

                <strong>{nextMatch.home}</strong>
              </div>

              <span className="dashboard-next-match-versus">VS</span>

              <div className="dashboard-next-match-team">
                {teamLogos[nextMatch.away] && (
                  <img src={teamLogos[nextMatch.away]} alt="" />
                )}

                <strong>{nextMatch.away}</strong>
              </div>
            </div>

            <div className="dashboard-next-match-meta">
              <strong>{formatMatchDate(nextMatch.date, language)}</strong>

              {(nextMatch.venue || nextMatch.city) && (
                <span>
                  {[nextMatch.venue, nextMatch.city]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
            </div>
          </div>
        ) : (
          <p className="dashboard-empty-note">{t.clubNoNextMatch}</p>
        )}

        <Link className="dashboard-section-link" to="/wedstrijden">
          {t.viewMatches} →
        </Link>
      </section>
      <section
        className="dashboard-panel"
        aria-labelledby="recent-form-heading"
      >
        <div className="dashboard-section-heading">
          <h2 id="recent-form-heading"></h2>
        </div>
        {recentForm.length > 0 ? (
          <>
            <div className="dashboard-form-grid">
              {recentForm.map((match) => {
                const result = formResults[match.result];

                return (
                  <span
                    key={match.id}
                    className={`dashboard-form-result is-${match.result}`}
                    role="img"
                    aria-label={result.label}
                    title={result.label}
                  >
                    {result.symbol}
                  </span>
                );
              })}
            </div>
            <div className="dashboard-form-legend">
              <span>✓ {t.resultWon}</span>
              <span>= {t.resultDraw}</span>
              <span>× {t.resultLost}</span>
            </div>
          </>
        ) : (
          <p className="dashboard-empty-note">{t.clubNoRecentForm}</p>
        )}

        <Link className="dashboard-section-link" to="/wedstrijden">
          {t.viewMatches}
        </Link>
      </section>
      <section
        className="dashboard-panel"
        aria-labelledby="team-analysis-heading"
      >
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">{t.performances}</span>
            <h2 id="team-analysis-heading">{t.teamAnalysis}</h2>
            <p>{teamDescription}</p>
          </div>
          <span className="dashboard-panel-icon" aria-hidden="true">
            ⚽
          </span>
        </div>

        <div className="team-stats-overview">
          <article className="team-stat-block goals-for">
            <span>{t.goalsFor}</span>
            <strong>{goalsFor}</strong>
            <small>{t.scored}</small>
          </article>

          <article className="team-stat-block goals-against">
            <span>{t.goalsAgainst}</span>
            <strong>{goalsAgainst}</strong>
            <small>{t.conceded}</small>
          </article>

          <article className="team-stat-block goal-difference">
            <span>{t.goalDifference.toUpperCase()}</span>
            <strong>
              {goalDifference > 0 ? "+" : ""}
              {goalDifference}
            </strong>
            <small>
              {goalDifference > 0
                ? t.positiveDifference
                : goalDifference < 0
                  ? t.negativeDifference
                  : t.neutralDifference}
            </small>
          </article>
        </div>

        <div className="goals-comparison">
          <div className="goals-comparison-heading">
            <h3>{t.compareGoals}</h3>
            <span>
              {playedMatches.length} {matchWord}
            </span>
          </div>

          <div className="goals-comparison-item">
            <div className="goals-comparison-label">
              <span>{t.scored}</span>
              <strong>{goalsFor}</strong>
            </div>
            <div
              className="goals-bar"
              role="img"
              aria-label={`${goalsFor} ${t.dashboardScoredGoalsAriaLabel}`}
            >
              <div
                className="goals-bar-for"
                style={{ width: `${(goalsFor / maxGoals) * 100}%` }}
              />
            </div>
          </div>

          <div className="goals-comparison-item">
            <div className="goals-comparison-label">
              <span>{t.conceded}</span>
              <strong>{goalsAgainst}</strong>
            </div>
            <div
              className="goals-bar"
              role="img"
              aria-label={`${goalsAgainst} ${t.dashboardConcededGoalsAriaLabel}`}
            >
              <div
                className="goals-bar-against"
                style={{ width: `${(goalsAgainst / maxGoals) * 100}%` }}
              />
            </div>
          </div>

          {playedMatches.length === 0 && (
            <p className="dashboard-empty-note">{t.noComparison}</p>
          )}
        </div>
      </section>

      <section className="dashboard-panel" aria-labelledby="players-heading">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">{t.highlights}</span>
            <h2 id="players-heading">{t.playersSpotlight}</h2>
            <p>{t.dashboardPlayersDescription}</p>
          </div>
          <span className="dashboard-panel-icon" aria-hidden="true">
            🏅
          </span>
        </div>

        {teamPlayers.length > 0 ? (
          <div className="dashboard-player-grid">
            <article className="dashboard-player-card player-scorer">
              <span className="dashboard-player-icon" aria-hidden="true">
                ⚽
              </span>
              <span className="dashboard-player-label">{t.topScorer}</span>
              {topScorers.length > 0 ? (
                <>
                  {topScorers.map((player) => (
                    <p key={player.id}>
                      <strong>
                        {player.firstname} {player.lastname}
                      </strong>
                    </p>
                  ))}
                  <p>
                    {topGoals} {topGoals === 1 ? t.goal : t.goals}
                    {topScorers.length > 1 ? t.shared : ""}
                  </p>
                </>
              ) : (
                <p>{t.noStandout}</p>
              )}
            </article>

            <article className="dashboard-player-card player-assists">
              <span className="dashboard-player-icon" aria-hidden="true">
                🎯
              </span>
              <span className="dashboard-player-label">{t.mostAssists}</span>
              {topAssistPlayers.length > 0 ? (
                <>
                  {topAssistPlayers.map((player) => (
                    <p key={player.id}>
                      <strong>
                        {player.firstname} {player.lastname}
                      </strong>
                    </p>
                  ))}
                  <p>
                    {topAssists} {topAssists === 1 ? t.assist : t.assists}
                    {topAssistPlayers.length > 1 ? t.shared : ""}
                  </p>
                </>
              ) : (
                <p>{t.noStandout}</p>
              )}
            </article>
          </div>
        ) : (
          <div className="dashboard-empty-state">
            <span aria-hidden="true">👥</span>
            <h3>{t.noPlayersAvailable}</h3>
            <p>
              {t.noRegisteredPlayers} {team}.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}

export default MyClubPage;
