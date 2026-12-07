import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Match, Player, Team } from "./types";
import { translations, type Language } from "./translations";
import teamLogos from "./teamLogos";
import { MatchCenter } from "./MatchesPage";
import { PlayerDetails } from "./PlayersPage";

type ClubTab = "overview" | "matches" | "squad" | "statistics";
type ClubDetailPageProps = {
  teams: Team[];
  matches: Match[];
  playerList: Player[];
  favoriteTeam: string;
  onSetFavorite: (teamName: string) => void;
  language: Language;
};

const localeByLanguage: Record<Language, string> = {
  nl: "nl-NL",
  en: "en-GB",
  de: "de-DE",
  fr: "fr-FR",
  sp: "es-ES",
  pt: "pt-PT",
};

function hasValidScore(match: Match): match is Match & {
  homeGoals: number;
  awayGoals: number;
} {
  return (
    match.homeGoals !== null &&
    match.awayGoals !== null &&
    Number.isInteger(match.homeGoals) &&
    Number.isInteger(match.awayGoals) &&
    match.homeGoals >= 0 &&
    match.awayGoals >= 0
  );
}

function getMatchTimestamp(match: Match): number {
  const timestamp = Date.parse(match.date);

  return Number.isFinite(timestamp) ? timestamp : Number.POSITIVE_INFINITY;
}

function sortMatchesByDate(a: Match, b: Match): number {
  const dateA = getMatchTimestamp(a);
  const dateB = getMatchTimestamp(b);

  if (dateA !== dateB) {
    return dateA < dateB ? -1 : 1;
  }

  return a.matchday - b.matchday || a.id - b.id;
}

function calculateClubStats(matches: Match[], clubName: string) {
  let wins = 0;
  let draws = 0;
  let losses = 0;
  let goalsFor = 0;
  let goalsAgainst = 0;
  let played = 0;
  let cleanSheets = 0;
  let failedToScore = 0;

  for (const match of matches) {
    const isHome = match.home === clubName;
    const isAway = match.away === clubName;

    if ((!isHome && !isAway) || !hasValidScore(match)) {
      continue;
    }

    const scored = isHome ? match.homeGoals : match.awayGoals;
    const conceded = isHome ? match.awayGoals : match.homeGoals;

    played++;
    goalsFor += scored;
    goalsAgainst += conceded;

    if (conceded === 0) {
      cleanSheets++;
    }

    if (scored === 0) {
      failedToScore++;
    }

    if (scored > conceded) {
      wins++;
    } else if (scored === conceded) {
      draws++;
    } else {
      losses++;
    }
  }

  const points = wins * 3 + draws;

  return {
    played,
    wins,
    draws,
    losses,
    goalsFor,
    goalsAgainst,
    goalDifference: goalsFor - goalsAgainst,
    points,
    cleanSheets,
    failedToScore,
    winRate: played > 0 ? wins / played : null,
    pointsPerMatch: played > 0 ? points / played : null,
    goalsForPerMatch: played > 0 ? goalsFor / played : null,
    goalsAgainstPerMatch: played > 0 ? goalsAgainst / played : null,
  };
}
function ClubResultChart({
  stats,
  language,
}: {
  stats: ReturnType<typeof calculateClubStats>;
  language: Language;
}) {
  const t = translations[language];

  if (stats.played === 0) {
    return null;
  }

  const results = [
    {
      id: "win",
      label: t.wins,
      value: stats.wins,
    },
    {
      id: "draw",
      label: t.drawResult,
      value: stats.draws,
    },
    {
      id: "loss",
      label: t.losses,
      value: stats.losses,
    },
  ];

  return (
    <div className="club-result-chart">
      <div className="club-performance-bar" aria-hidden="true">
        {results.map((result) => (
          <span
            key={result.id}
            className={`is-${result.id}`}
            style={{ flexGrow: result.value }}
          />
        ))}
      </div>
      <ul className="club-result-legend">
        {results.map((result) => (
          <li key={result.id}>
            <span
              className={`club-result-dot is-${result.id}`}
              aria-hidden="true"
            />

            <span>{result.label}</span>

            <strong>
              {new Intl.NumberFormat(localeByLanguage[language]).format(
                result.value,
              )}
            </strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
function getLeaguePosition(
  teams: Team[],
  matches: Match[],
  clubname: string,
): number | null {
  const knownTeams = new Set(teams.map((team) => team.name));

  const validMatches = matches.filter(
    (match) =>
      hasValidScore(match) &&
      match.home !== match.away &&
      knownTeams.has(match.home) &&
      knownTeams.has(match.away),
  );

  const standings = Array.from(knownTeams)
    .map((name) => ({
      name,
      ...calculateClubStats(validMatches, name),
    }))
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.goalDifference - a.goalDifference ||
        b.goalsFor - a.goalsFor ||
        a.name.localeCompare(b.name),
    );

  const index = standings.findIndex((standing) => standing.name === clubname);

  if (index === -1 || standings[index].played === 0) {
    return null;
  }
  return index + 1;
}

function getClubLeaders(players: Player[], statistics: "goals" | "assists") {
  let highestValue: number | null = null;
  let leaders: Player[] = [];

  for (const player of players) {
    const value = player[statistics];

    if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
      continue;
    }

    if (highestValue === null || value > highestValue) {
      highestValue = value;
      leaders = value > 0 ? [player] : [];
    } else if (value === highestValue && value > 0) {
      leaders.push(player);
    }
  }
  return {
    value: highestValue,
    players: leaders,
  };
}
function isUpcomingMatch(match: Match, now: Date): boolean {
  const timestamp = getMatchTimestamp(match);

  if (
    !Number.isFinite(timestamp) ||
    match.homeGoals !== null ||
    match.awayGoals !== null
  ) {
    return false;
  }

  const matchDate = new Date(timestamp);
  const today = new Date(now);

  today.setHours(0, 0, 0, 0);

  const hasKickoffTime =
    matchDate.getHours() !== 0 || matchDate.getMinutes() !== 0;

  return timestamp >= (hasKickoffTime ? now.getTime() : today.getTime());
}
function getSquadPositionGroup(position: Player["position"]) {
  switch (position) {
    case "GK":
      return "goalkeeper";

    case "CB":
    case "LB":
    case "RB":
    case "LWB":
    case "RWB":
      return "defender";

    case "CDM":
    case "CM":
    case "CAM":
    case "LM":
    case "RM":
      return "midfielder";

    case "LW":
    case "RW":
    case "CF":
    case "ST":
      return "attacker";

    default:
      return "other";
  }
}
function ClubDetailPage({
  teams,
  matches,
  playerList,
  favoriteTeam,
  onSetFavorite,
  language,
}: ClubDetailPageProps) {
  const t = translations[language];

  const [activeTab, setActiveTab] = useState<ClubTab>("overview");
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [clubMatchFilter, setClubMatchFilter] = useState<
    "all" | "played" | "upcoming"
  >("all");

  const { clubId } = useParams<{ clubId: string }>();

  const club = teams.find((item) => String(item.id) === clubId);

  if (!club) {
    return (
      <main className="club-detail-page">
        <h1>{t.clubNotFound}</h1>
        <p>{t.clubUnavailable}</p>

        <Link to="/competitie/clubs">← {t.backToClubs}</Link>
      </main>
    );
  }

  const clubMatches = matches
    .filter((match) => match.home === club.name || match.away === club.name)
    .sort(sortMatchesByDate);

  const knownTeams = new Set(teams.map((team) => team.name));

  const competitionMatches = clubMatches.filter(
    (match) =>
      match.home !== match.away &&
      knownTeams.has(match.home) &&
      knownTeams.has(match.away),
  );

  const stats = calculateClubStats(competitionMatches, club.name);
  const homeStats = calculateClubStats(
    competitionMatches.filter((match) => match.home === club.name),
    club.name,
  );

  const awayStats = calculateClubStats(
    competitionMatches.filter((match) => match.away === club.name),
    club.name,
  );
  const leaguePosition = getLeaguePosition(teams, matches, club.name);

  const recentForm = competitionMatches
    .filter(hasValidScore)
    .filter((match) => Number.isFinite(getMatchTimestamp(match)))
    .slice(-5)
    .reverse()
    .map((match) => {
      const isHome = match.home === club.name;

      const scored = isHome ? match.homeGoals : match.awayGoals;

      const conceded = isHome ? match.awayGoals : match.homeGoals;

      const result =
        scored > conceded ? "win" : scored === conceded ? "draw" : "loss";

      return {
        id: match.id,
        opponent: isHome ? match.away : match.home,
        scored,
        conceded,
        result,
      };
    });

  const now = new Date();

  const nextMatch = competitionMatches.find((match) =>
    isUpcomingMatch(match, now),
  );

  const playedMatches = clubMatches.filter(hasValidScore).sort((a, b) => {
    const dateA = getMatchTimestamp(a);
    const dateB = getMatchTimestamp(b);

    if (dateA === dateB) {
      return b.matchday - a.matchday || b.id - a.id;
    }

    if (!Number.isFinite(dateA)) return 1;
    if (!Number.isFinite(dateB)) return -1;

    return dateB - dateA;
  });

  const upcomingMatches = clubMatches.filter((match) =>
    isUpcomingMatch(match, now),
  );

  const unknownMatches = clubMatches.filter(
    (match) => !hasValidScore(match) && !isUpcomingMatch(match, now),
  );

  const matchFilters = [
    { id: "all", label: t.allMatches },
    { id: "played", label: t.matchResults },
    { id: "upcoming", label: t.upcomingMatches },
  ] as const;

  const matchGroups = [
    {
      id: "upcoming",
      label: t.upcomingMatches,
      matches: upcomingMatches,
    },
    {
      id: "played",
      label: t.matchResults,
      matches: playedMatches,
    },
    {
      id: "unknown",
      label: t.noResult,
      matches: unknownMatches,
    },
  ];

  const visibleMatchGroups = matchGroups.filter(
    (group) =>
      group.matches.length > 0 &&
      (clubMatchFilter === "all" || clubMatchFilter === group.id),
  );

  const isFavorite = favoriteTeam === club.name;
  const clubLogo = teamLogos[club.name];
  const tabs: { id: ClubTab; label: string }[] = [
    { id: "overview", label: t.clubOverview },
    { id: "matches", label: t.matches },
    { id: "squad", label: t.clubSquad },
    { id: "statistics", label: t.stats },
  ];

  const clubPlayers = playerList
    .filter((player) => player.team === club.name)
    .sort(
      (a, b) =>
        a.number - b.number ||
        a.lastname.localeCompare(b.lastname, localeByLanguage[language]),
    );
  const squadGroups = [
    {
      id: "goalkeeper",
      label: t.clubSquadGoalkeepers,
    },
    {
      id: "defender",
      label: t.clubSquadDefenders,
    },
    {
      id: "midfielder",
      label: t.clubSquadMidfielders,
    },
    {
      id: "attacker",
      label: t.clubSquadAttackers,
    },
    {
      id: "other",
      label: t.clubSquadOther,
    },
  ]
    .map((group) => ({
      ...group,
      players: clubPlayers.filter(
        (player) => getSquadPositionGroup(player.position) === group.id,
      ),
    }))
    .filter((group) => group.players.length > 0);
  const clubHighlights = [
    {
      id: "goals",
      label: t.topScorer,
      unit: t.goals,
      ...getClubLeaders(clubPlayers, "goals"),
    },
    {
      id: "assists",
      label: t.mostAssists,
      unit: t.assists,
      ...getClubLeaders(clubPlayers, "assists"),
    },
  ];
  const matchStatistics = [
    { label: t.played, value: stats.played },
    { label: t.wins, value: stats.wins },
    { label: t.drawResult, value: stats.draws },
    { label: t.losses, value: stats.losses },
  ];

  const numberFormatter = new Intl.NumberFormat(localeByLanguage[language], {
    maximumFractionDigits: 2,
  });

  const percentageFormatter = new Intl.NumberFormat(
    localeByLanguage[language],
    {
      style: "percent",
      maximumFractionDigits: 1,
    },
  );

  const formatStat = (value: number | null, percentage = false) => {
    if (value === null) {
      return "—";
    }

    return (percentage ? percentageFormatter : numberFormatter).format(value);
  };

  const performanceStatistics = [
    {
      label: t.played,
      value: formatStat(stats.played),
    },
    {
      label: t.points,
      value: formatStat(stats.points),
    },
    {
      label: t.winPercentage,
      value: formatStat(stats.winRate, true),
    },
    {
      label: t.clubPointsPerMatch,
      value: formatStat(stats.pointsPerMatch),
    },
  ];

  const goalStatistics = [
    {
      label: t.goalsFor,
      value: formatStat(stats.goalsFor),
    },
    {
      label: t.goalsAgainst,
      value: formatStat(stats.goalsAgainst),
    },
    {
      label: t.clubGoalsForPerMatch,
      value: formatStat(stats.goalsForPerMatch),
    },
    {
      label: t.clubGoalsAgainstPerMatch,
      value: formatStat(stats.goalsAgainstPerMatch),
    },
    {
      label: t.cleanSheets,
      value: formatStat(stats.cleanSheets),
    },
    {
      label: t.clubFailedToScore,
      value: formatStat(stats.failedToScore),
    },
  ];

  const venueStatistics = [
    {
      id: "home",
      label: t.homeLabel,
      stats: homeStats,
    },
    {
      id: "away",
      label: t.awayLabel,
      stats: awayStats,
    },
  ];

  return (
    <main className="club-detail-page">
      <Link className="club-detail-back" to="/competitie/clubs">
        ← {t.backToClubs}
      </Link>
      <header className="club-detail-header">
        <div className="club-detail-logo" aria-hidden="true">
          {clubLogo ? (
            <img src={clubLogo} alt="" />
          ) : (
            club.name.slice(0, 3).toUpperCase()
          )}
        </div>

        <div className="club-detail-title">
          <p className="club-detail-eyebrow">{t.clubProfile}</p>

          <h1>{club.name}</h1>

          <p>{t.clubDetailDescription}</p>
        </div>

        <button
          type="button"
          className={`club-detail-favorite ${isFavorite ? "is-favorite" : ""}`}
          aria-pressed={isFavorite}
          onClick={() => onSetFavorite(club.name)}
        >
          {isFavorite ? `★ ${t.favoriteClub}` : `☆ ${t.makeFavoriteClub}`}
        </button>
      </header>
      <div className="club-detail-tabs" role="group" aria-label={t.clubProfile}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`club-detail-tab ${
              activeTab === tab.id ? "is-active" : ""
            }`}
            aria-pressed={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {activeTab === "overview" && (
        <div className="club-overview">
          <section className="club-detail-section">
            <div className="club-overview-summary">
              <Link to="/stand" className="club-summary-card club-summary-link">
                <span>{t.positionLabel}</span>

                <strong>
                  {leaguePosition !== null ? `#${leaguePosition}` : "—"}
                </strong>

                <small>{t.standings} →</small>
              </Link>

              <article className="club-summary-card">
                <span>{t.points}</span>
                <strong>{stats.points}</strong>
              </article>

              <article className="club-summary-card">
                <span>{t.goalDifference}</span>

                <strong>
                  {stats.goalDifference > 0 ? "+" : ""}
                  {stats.goalDifference}
                </strong>
              </article>
            </div>
          </section>

          <div className="club-overview-grid">
            {/* Recente vorm */}

            <section className="club-overview-card">
              <h2>{t.clubRecentForm}</h2>

              {recentForm.length === 0 ? (
                <p className="club-detail-empty">{t.clubNoRecentForm}</p>
              ) : (
                <ul className="club-form-list">
                  {recentForm.map((match) => {
                    const resultLabel =
                      match.result === "win"
                        ? t.resultWon
                        : match.result === "draw"
                          ? t.resultDraw
                          : t.resultLost;

                    return (
                      <li className="club-form-item" key={match.id}>
                        <div className={`club-form-result is-${match.result}`}>
                          <span>{resultLabel}</span>

                          <strong>
                            {match.scored} - {match.conceded}
                          </strong>
                        </div>

                        {teamLogos[match.opponent] && (
                          <img
                            src={teamLogos[match.opponent]}
                            alt=""
                            loading="lazy"
                          />
                        )}

                        <span className="club-form-opponent">
                          {match.opponent}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Volgende wedstrijd */}

            <section className="club-overview-card">
              <h2>{t.clubNextMatch}</h2>

              {nextMatch ? (
                <div className="club-next-match">
                  <span className="club-next-match-meta">
                    {t.matchdayLabel} {nextMatch.matchday}
                  </span>

                  <div className="club-next-match-teams">
                    <div className="club-next-match-team">
                      {teamLogos[nextMatch.home] && (
                        <img src={teamLogos[nextMatch.home]} alt="" />
                      )}

                      <strong>{nextMatch.home}</strong>
                    </div>

                    <span className="club-next-match-versus">
                      {t.versusLabel}
                    </span>

                    <div className="club-next-match-team">
                      {teamLogos[nextMatch.away] && (
                        <img src={teamLogos[nextMatch.away]} alt="" />
                      )}

                      <strong>{nextMatch.away}</strong>
                    </div>
                  </div>

                  <time
                    className="club-next-match-meta"
                    dateTime={nextMatch.date}
                  >
                    {new Intl.DateTimeFormat(localeByLanguage[language], {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      ...(new Date(nextMatch.date).getHours() !== 0 ||
                      new Date(nextMatch.date).getMinutes() !== 0
                        ? {
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        : {}),
                    }).format(new Date(nextMatch.date))}
                  </time>
                </div>
              ) : (
                <p className="club-detail-empty">{t.clubNoNextMatch}</p>
              )}
            </section>
          </div>

          {/* Uitblinkers */}

          <section className="club-detail-section">
            <h2>{t.highlights}</h2>

            <div className="club-highlights-grid">
              {clubHighlights.map((highlight) => (
                <article className="club-highlight-card" key={highlight.id}>
                  <span className="club-highlight-label">
                    {highlight.label}
                  </span>

                  <strong className="club-highlight-value">
                    {highlight.value ?? "—"}
                  </strong>

                  <span className="club-highlight-unit">{highlight.unit}</span>

                  {highlight.players.length > 0 && (
                    <ul className="club-highlight-players">
                      {highlight.players.map((player) => (
                        <li key={player.id}>
                          {player.firstname} {player.lastname}
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </section>

          {/* Seizoensprestaties */}

          <section className="club-detail-section">
            <h2>{t.clubMatchStatistics}</h2>

            {stats.played > 0 && (
              <div className="club-performance-bar" aria-hidden="true">
                <span className="is-win" style={{ flexGrow: stats.wins }} />

                <span className="is-draw" style={{ flexGrow: stats.draws }} />

                <span className="is-loss" style={{ flexGrow: stats.losses }} />
              </div>
            )}

            <div className="club-stats-grid club-season-grid">
              {matchStatistics.map((stat) => (
                <article className="club-stat-card" key={stat.label}>
                  <span>{stat.label}</span>
                  <strong>{stat.value}</strong>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
      {activeTab === "matches" && (
        <section className="club-detail-section">
          <h2>
            {t.matchesForClub} {club.name}
          </h2>

          <div
            className="club-match-filters"
            role="group"
            aria-label={t.matchesFilterTitle}
          >
            {matchFilters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={`club-match-filter ${
                  clubMatchFilter === filter.id ? "is-active" : ""
                }`}
                aria-pressed={clubMatchFilter === filter.id}
                onClick={() => setClubMatchFilter(filter.id)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {visibleMatchGroups.length === 0 ? (
            <p className="club-detail-empty">{t.noMatchesFound}</p>
          ) : (
            visibleMatchGroups.map((group) => (
              <section className="club-match-group" key={group.id}>
                <h3>
                  {group.label}
                  <span>{group.matches.length}</span>
                </h3>

                <div className="club-matches-list">
                  {group.matches.map((match) => {
                    const hasScore = hasValidScore(match);
                    const isHome = match.home === club.name;

                    const hasValidDate = Number.isFinite(
                      getMatchTimestamp(match),
                    );

                    const result = hasScore
                      ? match.homeGoals === match.awayGoals
                        ? "draw"
                        : (
                              isHome
                                ? match.homeGoals > match.awayGoals
                                : match.awayGoals > match.homeGoals
                            )
                          ? "win"
                          : "loss"
                      : null;

                    const resultLabel =
                      result === "win"
                        ? t.resultWon
                        : result === "draw"
                          ? t.resultDraw
                          : result === "loss"
                            ? t.resultLost
                            : group.label;

                    return (
                      <article className="club-match-row" key={match.id}>
                        <div className="club-match-meta">
                          <span>
                            {match.matchday > 0
                              ? `${t.matchdayLabel} ${match.matchday}`
                              : "—"}
                          </span>

                          <span>{isHome ? t.homeMatch : t.awayMatch}</span>
                        </div>

                        <div className="club-match-teams">
                          <div className="club-match-team">
                            {teamLogos[match.home] && (
                              <img
                                src={teamLogos[match.home]}
                                alt=""
                                loading="lazy"
                              />
                            )}

                            <span>{match.home}</span>
                          </div>

                          <strong
                            className={`club-match-score ${
                              result ? `is-${result}` : ""
                            }`}
                          >
                            {hasScore
                              ? `${match.homeGoals} - ${match.awayGoals}`
                              : group.id === "upcoming"
                                ? t.versusLabel
                                : "—"}
                          </strong>

                          <div className="club-match-team">
                            {teamLogos[match.away] && (
                              <img
                                src={teamLogos[match.away]}
                                alt=""
                                loading="lazy"
                              />
                            )}

                            <span>{match.away}</span>
                          </div>
                        </div>

                        <div className="club-match-meta">
                          {hasValidDate ? (
                            <time dateTime={match.date}>
                              {new Intl.DateTimeFormat(
                                localeByLanguage[language],
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                  ...(new Date(match.date).getHours() !== 0 ||
                                  new Date(match.date).getMinutes() !== 0
                                    ? {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      }
                                    : {}),
                                },
                              ).format(new Date(match.date))}
                            </time>
                          ) : (
                            <span className="club-match-date">
                              {t.unknownDate}
                            </span>
                          )}

                          <span
                            className={`club-match-result ${
                              result ? `is-${result}` : ""
                            }`}
                          >
                            {resultLabel}
                          </span>
                        </div>

                        <button
                          type="button"
                          className="club-match-open"
                          onClick={() => setSelectedMatch(match)}
                          aria-haspopup="dialog"
                          aria-label={`${t.viewMatchDetails}: ${match.home} - ${match.away}`}
                        >
                          {t.viewMatchDetails} →
                        </button>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </section>
      )}
      {activeTab === "squad" && (
        <section className="club-detail-section">
          <h2>
            {t.clubSquad} ({clubPlayers.length})
          </h2>

          {clubPlayers.length === 0 ? (
            <p className="club-detail-empty">{t.noPlayersForTeam}</p>
          ) : (
            <div className="club-squad-groups">
              {squadGroups.map((group) => (
                <section
                  className={`club-squad-group position-${group.id}`}
                  key={group.id}
                >
                  <div className="club-squad-heading">
                    <h3>{group.label}</h3>
                    <span>{group.players.length}</span>
                  </div>

                  <ul className="club-squad-list">
                    {group.players.map((player) => (
                      <li key={player.id}>
                        <button
                          type="button"
                          className="club-squad-row"
                          aria-haspopup="dialog"
                          onClick={() => setSelectedPlayer(player)}
                        >
                          <span className="club-squad-number">
                            {player.number}
                          </span>
                          <span className="club-squad-identity">
                            <strong className="club-squad-name">
                              {player.firstname} {player.lastname}
                            </strong>
                            <span className="club-squad-position">
                              {player.position || "-"}
                            </span>
                          </span>
                          <span className="club-squad-stats">
                            <span className="club-squad-stat">
                              <strong>{player.matches ?? "—"}</strong>
                              <small>{t.matchesStat}</small>
                            </span>
                            <span className="club-squad-stat">
                              <strong>{player.goals ?? "—"}</strong>
                              <small>{t.goalsStat}</small>
                            </span>

                            <span className="club-squad-stat">
                              <strong>{player.assists ?? "—"}</strong>
                              <small>{t.assistsStat}</small>
                            </span>
                          </span>

                          <span className="club-squad-arrow" aria-hidden="true">
                            {" "}
                            ›
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === "statistics" && (
        <div className="club-statistics">
          <section className="club-detail-section">
            <h2>{t.clubMatchStatistics}</h2>

            {stats.played === 0 ? (
              <p className="club-detail-empty">{t.clubNoValidResults}</p>
            ) : (
              <>
                <div className="club-stats-grid club-statistics-summary">
                  {performanceStatistics.map((stat) => (
                    <article className="club-stat-card" key={stat.label}>
                      <span>{stat.label}</span>
                      <strong>{stat.value}</strong>
                    </article>
                  ))}
                </div>

                <ClubResultChart stats={stats} language={language} />
              </>
            )}
          </section>

          {stats.played > 0 && (
            <>
              <section className="club-detail-section">
                <h2>{t.clubGoalStatistics}</h2>

                <div className="club-stats-grid">
                  {goalStatistics.map((stat) => (
                    <article className="club-stat-card" key={stat.label}>
                      <span>{stat.label}</span>
                      <strong>{stat.value}</strong>
                    </article>
                  ))}
                </div>
              </section>

              <section className="club-detail-section">
                <h2>{t.clubHomeAwayPerformance}</h2>

                <div className="club-statistics-venue-grid">
                  {venueStatistics.map((venue) => {
                    const statistics = venue.stats;

                    const rows = [
                      {
                        label: t.played,
                        value: formatStat(statistics.played),
                      },
                      {
                        label: t.points,
                        value: formatStat(statistics.points),
                      },
                      {
                        label: t.winPercentage,
                        value: formatStat(statistics.winRate, true),
                      },
                      {
                        label: t.clubPointsPerMatch,
                        value: formatStat(statistics.pointsPerMatch),
                      },
                      {
                        label: t.goalsFor,
                        value: formatStat(statistics.goalsFor),
                      },
                      {
                        label: t.goalsAgainst,
                        value: formatStat(statistics.goalsAgainst),
                      },
                      {
                        label: t.cleanSheets,
                        value: formatStat(statistics.cleanSheets),
                      },
                    ];

                    return (
                      <article
                        className="club-statistics-venue-card"
                        key={venue.id}
                      >
                        <h3>{venue.label}</h3>

                        {statistics.played === 0 ? (
                          <p className="club-detail-empty">
                            {t.clubNoValidResults}
                          </p>
                        ) : (
                          <>
                            <ClubResultChart
                              stats={statistics}
                              language={language}
                            />

                            <dl className="club-statistics-breakdown">
                              {rows.map((row) => (
                                <div key={row.label}>
                                  <dt>{row.label}</dt>
                                  <dd>{row.value}</dd>
                                </div>
                              ))}
                            </dl>
                          </>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      )}
      {selectedMatch && (
        <MatchCenter
          key={selectedMatch.id}
          selectedMatch={selectedMatch}
          matches={matches}
          language={language}
          onClose={() => setSelectedMatch(null)}
        />
      )}
      {selectedPlayer && (
        <PlayerDetails
          key={selectedPlayer.id}
          selectedPlayer={selectedPlayer}
          language={language}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </main>
  );
}

export default ClubDetailPage;
