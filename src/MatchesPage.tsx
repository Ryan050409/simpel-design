import { useEffect, useRef, useState } from "react";
import type { Match, TeamLineup } from "./types.ts";
import { translations, type Language } from "./translations.ts";
import teamLogos from "./teamLogos";
import {
  hasValidScore,
  isUpcomingMatch,
  getLocale,
  formatMatchDate,
} from "./matchUtils";
type MatchesPageProps = {
  matches: Match[];
  team: string;
  language: Language;
};

function formatCount(template: string, count: number, language: Language) {
  return template.replace(
    "{count}",
    new Intl.NumberFormat(getLocale(language)).format(count),
  );
}

function parseLineup(json: string | null): TeamLineup | null {
  if (!json) return null;

  try {
    const lineup = JSON.parse(json) as TeamLineup | null;

    if (!lineup || typeof lineup !== "object") {
      return null;
    }

    if (lineup.formation != null && typeof lineup.formation !== "string") {
      return null;
    }

    const playerLists = [
      lineup.starting_xi,
      lineup.substitutes_used,
      lineup.unused_substitutes,
    ];

    for (const players of playerLists) {
      if (players == null) continue;

      if (
        !Array.isArray(players) ||
        players.some(
          (player) =>
            !player ||
            typeof player.name !== "string" ||
            (player.position != null && typeof player.position !== "string"),
        )
      ) {
        return null;
      }
    }

    return lineup;
  } catch {
    return null;
  }
}
const lineupPositionLabels = {
  goalkeeper: "GK",
  "left back": "LB",
  "right back": "RB",
  "center defender": "CB",
  "center left defender": "LCB",
  "center right defender": "RCB",
  "left wing back": "LWB",
  "right wing back": "RWB",
  "defensive midfielder": "CDM",
  "center defensive midfielder": "CDM",
  "left defensive midfielder": "LDM",
  "right defensive midfielder": "RDM",
  "left midfielder": "LM",
  "right midfielder": "RM",
  "center midfielder": "CM",
  "center left midfielder": "LCM",
  "center right midfielder": "RCM",
  "attacking midfielder": "CAM",
  "center attacking midfielder": "CAM",
  "left attacking midfielder": "LAM",
  "right attacking midfielder": "RAM",
  "left winger": "LW",
  "right winger": "RW",
  "left forward": "LF",
  "right forward": "RF",
  "center forward": "CF",
  forward: "CF",
  striker: "ST",
} as const;

function getLineupPosition(
  position: string | null | undefined,
  language: Language,
) {
  const t = translations[language];
  const name = position?.trim() ?? "";
  const key = name.toLowerCase();

  if (!Object.hasOwn(lineupPositionLabels, key)) {
    const fallback = name || t.matchUnknownPosition;

    return {
      short: fallback,
      full: fallback,
    };
  }

  const short =
    lineupPositionLabels[key as keyof typeof lineupPositionLabels];

  return {
    short,
    full:
      short === "GK"
        ? t.goalkeeperPosition
        : t[`position${short}` as const],
  };
}
function getFormationRows(formation: string) {
  const rows = formation.split("-").map(Number);

  if (
    rows.some((row) => !Number.isInteger(row) || row < 1) ||
    rows.reduce((total, row) => total + row, 0) !== 10
  ) {
    return null;
  }
  return [1, ...rows];
}

function getFormationPositions(lineup: TeamLineup) {
  const rows = getFormationRows(lineup.formation ?? "");
  const players = lineup.starting_xi ?? [];

  if (!rows || players.length !== 11) return null;

  const position = (player: (typeof players)[number]) =>
    player.position?.toLowerCase() ?? "";

  const getDepth = (player: (typeof players)[number]) => {
    const name = position(player);

    if (/goalkeeper|\bgk\b/.test(name)) return 0;
    if (/wing[\s-]*back|\blwb\b|\brwb\b/.test(name)) return 20;
    if (/defender|back|\bcb\b|\blb\b|\brb\b/.test(name)) return 10;
    if (/defensive|holding|\bcdm\b/.test(name)) return 25;
    if (/attacking midfielder|\bcam\b/.test(name)) return 40;
    if (/midfield|\bcm\b|\blm\b|\brm\b/.test(name)) return 30;
    if (/wing|left forward|right forward|\blw\b|\brw\b/.test(name)) return 45;
    if (/forward|striker|\bcf\b|\bst\b/.test(name)) return 50;

    return -1;
  };

  if (
    players.some((player) => getDepth(player) === -1) ||
    players.filter((player) => getDepth(player) === 0).length !== 1
  ) {
    return null;
  }

  const sortedPlayers = [...players].sort((a, b) => getDepth(a) - getDepth(b));

  let offset = 0;

  const lines = rows.map((count) => {
    const line = sortedPlayers.slice(offset, offset + count);
    offset += count;
    return line;
  });
  const side = (player: (typeof players)[number]) => {
    const name = position(player);
    if (name.includes("left")) return name.includes("center") ? -1 : -2;

    if (name.includes("right")) return name.includes("center") ? 1 : 2;

    return 0;
  };

  const positions = new Map<
    string,
    { top: string; left: string; width: string }
  >();

  lines.forEach((line, rowIndex) => {
    line.sort((a, b) => side(a) - side(b));

    line.forEach((player, index) => {
      positions.set(player.player_id, {
        top: `${88 - (rowIndex / (lines.length - 1)) * 76}%`,
        left: `${((index + 0.5) / line.length) * 100}%`,
        width: `${Math.min(22, 90 / line.length)}%`,
      });
    });
  });

  return positions;
}
function getClubForm(matches: Match[], club: string, beforeDate: string) {
  const cutoff = new Date(beforeDate).getTime();

  return matches
    .filter((match) => {
      const isClubInMatch = match.home === club || match.away === club;
      const isPlayed = hasValidScore(match);
      const isBeforeSelectedMatch = new Date(match.date).getTime() < cutoff;

      return isClubInMatch && isPlayed && isBeforeSelectedMatch;
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5)
    .map((match) => {
      const isHome = match.home === club;
      const goalsFor = isHome ? match.homeGoals! : match.awayGoals!;
      const goalsAgainst = isHome ? match.awayGoals! : match.homeGoals!;

      let result: "W" | "G" | "V";

      if (goalsFor > goalsAgainst) {
        result = "W";
      } else if (goalsFor === goalsAgainst) {
        result = "G";
      } else {
        result = "V";
      }

      return {
        ...match,
        result,
        goalsFor,
        goalsAgainst,
      };
    });
}

function getHeadToHead(matches: Match[], selected: Match) {
  return matches
    .filter((match) => {
      const sameTeams =
        (match.home === selected.home && match.away === selected.away) ||
        (match.home === selected.away && match.away === selected.home);

      const isPlayed = hasValidScore(match);

      const isEarlier =
        new Date(match.date).getTime() < new Date(selected.date).getTime();

      return sameTeams && isPlayed && isEarlier;
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);
}

function MatchesPage({ matches, team, language }: MatchesPageProps) {
  const t = translations[language];

  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [selectedMatchDays, setSelectedMatchDays] = useState<number[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const availableTeams = Array.from(
    new Set(matches.flatMap((match) => [match.home, match.away])),
  ).sort((a, b) => a.localeCompare(b));

  const availableMatchDays = Array.from(
    new Set(matches.map((match) => match.matchday).filter((day) => day > 0)),
  ).sort((a, b) => a - b);

  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const [matchStatus, setMatchStatus] = useState<"all" | "upcoming" | "played">(
    "all",
  );

  const [venueFilter, setVenueFilter] = useState<"all" | "home" | "away">(
    "all",
  );

  function clearFilters() {
    setSelectedTeams([]);
    setSelectedMatchDays([]);
    setVenueFilter("all");
    setMatchStatus("all");
    setSortOrder("newest");
  }

  function changeMatchStatus(status: typeof matchStatus) {
    if (status === matchStatus) return;

    setMatchStatus(status);
    setSortOrder(status === "upcoming" ? "oldest" : "newest");
  }

  const now = new Date();
  const visibleMatches = matches.filter((match) => {
    const matchesTeam =
      selectedTeams.length === 0 ||
      selectedTeams.includes(match.home) ||
      selectedTeams.includes(match.away);

    const matchesMatchday =
      selectedMatchDays.length === 0 ||
      selectedMatchDays.includes(match.matchday);

    return matchesTeam && matchesMatchday;
  });

  const venueFilteredMatches = visibleMatches.filter((match) => {
    if (selectedTeams.length === 0 || venueFilter === "all") return true;

    if (venueFilter === "home") {
      return selectedTeams.includes(match.home);
    }

    if (venueFilter === "away") {
      return selectedTeams.includes(match.away);
    }

    return true;
  });

  const statusFilteredMatches = venueFilteredMatches.filter((match) => {
    const hasResult = hasValidScore(match);

    const isUpcoming = isUpcomingMatch(match, now);

    if (matchStatus === "upcoming") return isUpcoming;
    if (matchStatus === "played") return hasResult;

    return true;
  });

  const sortedMatches = [...statusFilteredMatches].sort((a, b) => {
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();

    return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
  });

  const playedCount = venueFilteredMatches.filter(hasValidScore).length;

  const upcomingCount = venueFilteredMatches.filter((match) =>
    isUpcomingMatch(match, now),
  ).length;

  return (
    <main className="matches-page">
      <header className="matches-page-header">
        <div>
          <h1>⚽ {t.matches}</h1>
          <p>
            {selectedTeams.length === 0
              ? t.allMatches
              : `${t.matchesDescription} ${selectedTeams.join(", ")}.`}
          </p>
        </div>

        <div className="matches-page-summary">
          <div className="matches-summary-item">
            <span>{t.played}</span>
            <strong>{playedCount}</strong>
          </div>

          <div className="matches-summary-item">
            <span>{t.upcomingMatches}</span>
            <strong>{upcomingCount}</strong>
          </div>
        </div>
      </header>

      <section className="matches-filter-panel">
        <div className="matches-filter-heading">
          <h2>{t.matchesFilterTitle}</h2>
          <button
            type="button"
            className="matches-clear-filters"
            onClick={clearFilters}
          >
            {t.auditLogClearFilters}
          </button>
          <button
            type="button"
            className="matches-filter-toggle"
            aria-expanded={showFilters}
            aria-controls="matches-extra-filters"
            onClick={() => setShowFilters((current) => !current)}
          >
            {t.matchesFilterTitle}
            <span aria-hidden="true">{showFilters ? "⌃" : "⌄"}</span>
          </button>
          <span>
            {sortedMatches.length}{" "}
            {sortedMatches.length === 1
              ? t.matchesCountSingular
              : t.matchesCountPlural}
          </span>
        </div>

        <div
          id="matches-extra-filters"
          className={`matches-page-actions ${showFilters ? "filters-open" : ""}`}
        >
          <div className="match-filter">
            <label>{t.showMatches}</label>

            <details className="team-multiselect">
              <summary>
                {selectedTeams.length === 0
                  ? t.allTeams
                  : formatCount(
                      t.selectedTeamsCount,
                      selectedTeams.length,
                      language,
                    )}
              </summary>

              <div className="team-multiselect-options">
                {availableTeams.map((teamName) => (
                  <label key={teamName}>
                    <input
                      type="checkbox"
                      checked={selectedTeams.includes(teamName)}
                      onChange={(event) => {
                        setSelectedTeams((current) =>
                          event.target.checked
                            ? [...current, teamName]
                            : current.filter((name) => name !== teamName),
                        );
                      }}
                    />
                    {teamName}
                  </label>
                ))}

                <button type="button" onClick={() => setSelectedTeams([])}>
                  {t.showAllTeams}
                </button>
              </div>
            </details>
          </div>

          <div className="match-filter">
            <label>{t.matchdayLabel}</label>

            <details className="team-multiselect">
              <summary>
                {selectedMatchDays.length === 0
                  ? t.allMatchdays
                  : formatCount(
                      t.selectedMatchdaysCount,
                      selectedMatchDays.length,
                      language,
                    )}
              </summary>

              <div className="team-multiselect-options">
                {availableMatchDays.map((matchday) => (
                  <label key={matchday}>
                    <input
                      type="checkbox"
                      checked={selectedMatchDays.includes(matchday)}
                      onChange={(event) => {
                        setSelectedMatchDays((current) =>
                          event.target.checked
                            ? [...current, matchday]
                            : current.filter((day) => day !== matchday),
                        );
                      }}
                    />
                    {t.matchdayLabel} {matchday}
                  </label>
                ))}

                <button type="button" onClick={() => setSelectedMatchDays([])}>
                  {t.showAllMatchdays}
                </button>
              </div>
            </details>
          </div>

          <div className="match-filter">
            <label htmlFor="match-venue-filter">{t.matchVenueFilter}</label>
            <select
              id="match-venue-filter"
              disabled={selectedTeams.length === 0}
              value={selectedTeams.length === 0 ? "all" : venueFilter}
              onChange={(event) =>
                setVenueFilter(event.target.value as "all" | "home" | "away")
              }
            >
              <option value="all">{t.allMatches}</option>
              <option value="home">{t.matchHome}</option>
              <option value="away">{t.matchAway}</option>
            </select>
          </div>

          <div className="match-filter">
            <label htmlFor="match-sort">{t.sortByDate}</label>
            <select
              id="match-sort"
              value={sortOrder}
              onChange={(event) =>
                setSortOrder(event.target.value as "newest" | "oldest")
              }
            >
              <option value="newest">{t.newestFirst}</option>
              <option value="oldest">{t.oldestFirst}</option>
            </select>
          </div>
        </div>

        <div className="matches-status-tabs" aria-label={t.matchStatusFilter}>
          <button
            type="button"
            className={matchStatus === "all" ? "active" : ""}
            aria-pressed={matchStatus === "all"}
            onClick={() => changeMatchStatus("all")}
          >
            {t.allMatchesStatus}
          </button>

          <button
            type="button"
            className={matchStatus === "upcoming" ? "active" : ""}
            aria-pressed={matchStatus === "upcoming"}
            onClick={() => changeMatchStatus("upcoming")}
          >
            {t.upcomingMatches}
          </button>

          <button
            type="button"
            className={matchStatus === "played" ? "active" : ""}
            aria-pressed={matchStatus === "played"}
            onClick={() => changeMatchStatus("played")}
          >
            {t.played}
          </button>
        </div>
      </section>

      <section className="matches-card-list" aria-label={t.matches}>
        {sortedMatches.length === 0 ? (
          <div className="matches-empty-state">
            <span>⚽</span>
            <h2>{t.noMatchesFound}</h2>
          </div>
        ) : (
          sortedMatches.map((match) => {
            const hasResult = hasValidScore(match);

            const isUpcoming = isUpcomingMatch(match, new Date());

            const homeIsFavorite = match.home === team;
            const awayIsFavorite = match.away === team;

            const homeIsWinner =
              hasResult && match.homeGoals! > match.awayGoals!;

            const awayIsWinner =
              hasResult && match.awayGoals! > match.homeGoals!;

            return (
              <article key={match.id} className="match-card">
                <div className="match-card-top">
                  <div className="match-card-meta">
                    <span className="match-card-date">
                      {formatMatchDate(match.date, language)}
                    </span>

                    <span className="match-card-matchday">
                      <span className="match-card-matchday-label">
                        {t.matchdayLabel}
                      </span>
                      <strong>{match.matchday}</strong>
                    </span>
                  </div>

                  <span
                    className={`match-card-status ${
                      hasResult
                        ? "status-played"
                        : isUpcoming
                          ? "status-upcoming"
                          : ""
                    }`}
                  >
                    {hasResult
                      ? t.played
                      : isUpcoming
                        ? t.upcomingMatches
                        : t.noResult}
                  </span>
                </div>

                <div className="match-card-content">
                  <div
                    className={`match-card-team ${
                      homeIsWinner ? "match-card-winner" : ""
                    }`}
                  >
                    {homeIsFavorite && (
                      <span
                        className="match-card-favorite"
                        title={t.favoriteTeamIndicator}
                        aria-label={t.favoriteTeamIndicator}
                      >
                        ★
                      </span>
                    )}

                    <img
                      src={teamLogos[match.home]}
                      alt={`${match.home} logo`}
                      className="match-card-team-logo"
                    />
                    <strong>{match.home}</strong>
                    <span className="match-card-team-role">{t.matchHome}</span>
                  </div>

                  <div className="match-card-score">
                    {hasResult ? (
                      <>
                        <span className={homeIsWinner ? "score-winner" : ""}>
                          {match.homeGoals}
                        </span>
                        <span className="score-divider">-</span>
                        <span className={awayIsWinner ? "score-winner" : ""}>
                          {match.awayGoals}
                        </span>
                      </>
                    ) : (
                      <span className="match-card-vs">
                        {isUpcoming ? t.versusLabel : "—"}
                      </span>
                    )}
                  </div>

                  <div
                    className={`match-card-team match-card-team-away ${
                      awayIsWinner ? "match-card-winner" : ""
                    }`}
                  >
                    {awayIsFavorite && (
                      <span
                        className="match-card-favorite"
                        title={t.favoriteTeamIndicator}
                        aria-label={t.favoriteTeamIndicator}
                      >
                        ★
                      </span>
                    )}

                    <img
                      src={teamLogos[match.away]}
                      alt={`${match.away} logo`}
                      className="match-card-team-logo"
                    />
                    <strong>{match.away}</strong>
                    <span className="match-card-team-role">{t.matchAway}</span>
                  </div>

                  <button
                    type="button"
                    className="match-details-button"
                    onClick={() => setSelectedMatch(match)}
                  >
                    {t.viewMatchDetails}
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>

      {selectedMatch && (
        <MatchCenter
          key={selectedMatch.id}
          selectedMatch={selectedMatch}
          matches={matches}
          language={language}
          onClose={() => setSelectedMatch(null)}
        />
      )}
    </main>
  );
}

type MatchCenterProps = {
  selectedMatch: Match;
  matches: Match[];
  language: Language;
  onClose: () => void;
};

export function MatchCenter({
  selectedMatch,
  matches,
  language,
  onClose,
}: MatchCenterProps) {
  const t = translations[language];
  const hasResult = hasValidScore(selectedMatch);

  const isUpcoming = isUpcomingMatch(selectedMatch, new Date());
  const [activeMatchTab, setActiveMatchTab] = useState<"overview" | "lineups">(
    "overview",
  );

  const [selectedLineupTeam, setSelectedLineupTeam] = useState<"home" | "away">(
    "home",
  );
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousElement = document.activeElement;

    closeButtonRef.current?.focus();

    return () => {
      if (
        previousElement instanceof HTMLElement &&
        previousElement.isConnected
      ) {
        previousElement.focus();
      }
    };
  }, []);
  return (
    <div className="match-modal-overlay" onClick={onClose}>
      <section
        className="match-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="match-modal-title"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            onClose();
            return;
          }

          if (event.key === "Tab") {
            const buttons =
              event.currentTarget.querySelectorAll<HTMLButtonElement>(
                "button:not(:disabled)",
              );

            const first = buttons[0];
            const last = buttons[buttons.length - 1];

            if (!first || !last) return;

            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && document.activeElement === last) { 
              event.preventDefault(); 
              first.focus();
            }
          }
        }}
      >
        <button
          ref={closeButtonRef}
          type="button"
          className="match-modal-close"
          onClick={onClose}
          aria-label={t.closeButton}
        >
          ×
        </button>

        <h2 id="match-modal-title">{t.matchCenter}</h2>

        <div className="match-modal-header">
          <div className="match-modal-topline">
            <span className="match-modal-competition">EREDIVISIE</span>

            <span
              className={`match-modal-status ${
                hasResult ? "played" : isUpcoming ? "upcoming" : ""
              }`}
            >
              {hasResult
                ? t.played
                : isUpcoming
                  ? t.upcomingMatches
                  : t.noResult}
            </span>
          </div>

          <div className="match-modal-score">
            <div className="match-modal-club">
              <img
                src={teamLogos[selectedMatch.home]}
                alt={`${selectedMatch.home} logo`}
                className="match-modal-team-logo"
              />
              <h3>{selectedMatch.home}</h3>
              <span>{t.homeLabel}</span>
            </div>

            <div className="match-modal-score-center">
              <div className="match-modal-score-value">
                {hasResult
                  ? `${selectedMatch.homeGoals} - ${selectedMatch.awayGoals}`
                  : isUpcoming
                    ? "VS"
                    : "—"}
              </div>

              <span className="match-modal-score-label">
                {hasResult
                  ? t.matchFinalScore
                  : isUpcoming
                    ? t.matchNotPlayed
                    : t.noResult}
              </span>
            </div>

            <div className="match-modal-club">
              <img
                src={teamLogos[selectedMatch.away]}
                alt={`${selectedMatch.away} logo`}
                className="match-modal-team-logo"
              />
              <h3>{selectedMatch.away}</h3>
              <span>{t.awayLabel}</span>
            </div>
          </div>

          <div className="match-modal-date">
            <span>{formatMatchDate(selectedMatch.date, language)}</span>
            <span>
              {t.matchdayLabel} {selectedMatch.matchday}
            </span>
          </div>
        </div>

        <nav className="match-modal-tabs" aria-label={t.matchSections}>
          <button
            type="button"
            className={activeMatchTab === "overview" ? "active" : ""}
            onClick={() => setActiveMatchTab("overview")}
          >
            {t.clubOverview}
          </button>

          <button
            type="button"
            className={activeMatchTab === "lineups" ? "active" : ""}
            onClick={() => setActiveMatchTab("lineups")}
          >
            {t.matchLineups}
          </button>
        </nav>

        <div className="match-modal-tab-content">
          {activeMatchTab === "overview" && (
            <>
              <div className="match-modal-section">
                <h3>{t.clubRecentForm}</h3>

                <div className="match-form-grid">
                  {[selectedMatch.home, selectedMatch.away].map((club) => {
                    const form = getClubForm(matches, club, selectedMatch.date);

                    return (
                      <div className="match-form-team" key={club}>
                        <h4>{club}</h4>

                        {form.length === 0 ? (
                          <p>{t.clubNoRecentForm}</p>
                        ) : (
                          <div className="match-form-results">
                            {form.map((item) => (
                              <div
                                className={`match-form-result result-${item.result.toLowerCase()}`}
                                key={item.id}
                                title={`${item.home} ${item.homeGoals} - ${item.awayGoals} ${item.away}`}
                              >
                                {item.result}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="match-modal-section">
                <h3>{t.matchHeadToHead}</h3>

                {(() => {
                  const previousMatches = getHeadToHead(matches, selectedMatch);

                  if (previousMatches.length === 0) {
                    return <p>{t.matchNoHeadToHead}</p>;
                  }

                  return (
                    <div className="match-head-to-head">
                      {previousMatches.map((previousMatch) => (
                        <div
                          className="match-head-to-head-row"
                          key={previousMatch.id}
                        >
                          <span>
                            {formatMatchDate(previousMatch.date, language)}
                          </span>

                          <strong>
                            {previousMatch.home} {previousMatch.homeGoals} -{" "}
                            {previousMatch.awayGoals} {previousMatch.away}
                          </strong>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </>
          )}

          {activeMatchTab === "lineups" &&
            (() => {
              const homeLineup = parseLineup(selectedMatch.homeLineup);
              const awayLineup = parseLineup(selectedMatch.awayLineup);

              const lineupTeam = !homeLineup
                ? "away"
                : !awayLineup
                  ? "home"
                  : selectedLineupTeam;

              const selectedLineup =
                lineupTeam === "home" ? homeLineup : awayLineup;
              const formationPositions = selectedLineup
                ? getFormationPositions(selectedLineup)
                : null;

              const selectedClub =
                lineupTeam === "home" ? selectedMatch.home : selectedMatch.away;

              if (!homeLineup && !awayLineup) {
                return (
                  <div className="match-modal-section">
                    <h3>{t.matchLineups}</h3>
                    <p>{t.matchLineupsUnavailable}</p>
                  </div>
                );
              }

              return (
                <div className="match-modal-section">
                  <h3>{t.matchLineups}</h3>
                  <div className="lineup-team-selector">
                    <button
                      type="button"
                      className={lineupTeam === "home" ? "active" : ""}
                      disabled={!homeLineup}
                      onClick={() => setSelectedLineupTeam("home")}
                    >
                      <img
                        src={teamLogos[selectedMatch.home]}
                        alt={selectedMatch.home}
                      />
                      <span>{selectedMatch.home}</span>
                    </button>

                    <button
                      type="button"
                      className={lineupTeam === "away" ? "active" : ""}
                      disabled={!awayLineup}
                      onClick={() => setSelectedLineupTeam("away")}
                    >
                      <img
                        src={teamLogos[selectedMatch.away]}
                        alt={selectedMatch.away}
                      />
                      <span>{selectedMatch.away}</span>
                    </button>
                  </div>
                  <div className="match-lineups">
                    {selectedLineup && (
                      <div className="match-lineup-team">
                        <h4>{selectedClub}</h4>
                        <p>
                          {t.matchFormation}: {selectedLineup.formation}
                        </p>

                        <h5>{t.matchStartingEleven}</h5>

                        <div
                          className={`lineup-pitch ${!formationPositions ? "lineup-pitch-list" : ""}`}
                        >
                          <div className="pitch-line pitch-center-line" />
                          <div className="pitch-center-circle" />
                          <div className="pitch-center-dot" />

                          <div className="pitch-penalty-area pitch-penalty-top" />
                          <div className="pitch-penalty-area pitch-penalty-bottom" />

                          {(selectedLineup.starting_xi ?? []).map((player) => (
                            <div
                              key={player.player_id}
                              className="lineup-player"
                              style={formationPositions?.get(player.player_id)}
                            >
                              <span className="lineup-player-number">
                                {player.jersey ?? "-"}
                              </span>

                              <span className="lineup-player-name">
                                {player.name}
                              </span>

                              <span
                               className="lineup-player-position"
                               title={getLineupPosition(player.position, language).full}
                               >
                               {getLineupPosition(player.position, language).short}
                               </span> 
                            </div>
                          ))}
                        </div>

                        <div className="lineup-substitutes">
                          <div className="lineup-substitute-section">
                            <h5>{t.matchUsedSubstitutes}</h5>

                            {(selectedLineup.substitutes_used ?? []).map(
                              (player) => {
                                const minute = player.minute_on; 
                                const subs = selectedLineup.substitutes_used ?? []; 

                                const incoming = subs.filter( 
                                  (sub) => sub.minute_on === minute,
                                );

                                const outgoing = [ 
                                  ...(selectedLineup.starting_xi ?? []),
                                  ...subs,
                                ].filter ((p) => p.minute_off === minute);

                                const replacedPlayer= 
                                minute != null && 
                                incoming.length === 1 && 
                                outgoing.length === 1 && 
                                outgoing[0]?.player_id !== player.player_id
                                ? outgoing[0]
                                : undefined;

                                return (
                                  <div
                                    className="lineup-substitute-player"
                                    key={player.player_id}
                                  >
                                    <span className="substitute-number">
                                      {player.jersey ?? "-"}
                                    </span>

                                    <div className="substitute-details">
                                      <span className="substitute-name">
                                        {player.name}
                                      </span>
                                      <span className="substitute-replaced">
                                        {replacedPlayer
                                          ? `${t.matchReplacedPlayer} ${replacedPlayer.name}`
                                          : t.matchReplacedPlayerUnknown}
                                      </span>
                                    </div>

                                    <span className="substitute-minute">
                                      {player.minute_on != null
                                        ? `${player.minute_on}'`
                                        : ""}
                                    </span>
                                  </div>
                                );
                              },
                            )}
                          </div>

                          <div className="lineup-substitute-section">
                            <h5>{t.matchUnusedSubstitutes}</h5>

                            {(selectedLineup.unused_substitutes ?? []).map(
                              (player) => (
                                <div
                                  className="lineup-substitute-player"
                                  key={player.player_id}
                                >
                                  <span className="substitute-number">
                                    {player.jersey ?? "-"}
                                  </span>
                                  <span className="substitute-name">
                                    {player.name}
                                  </span>
                                </div>
                              ),
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
        </div>
      </section>
    </div>
  );
}
export default MatchesPage;
