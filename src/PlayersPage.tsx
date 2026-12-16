import { useState, useEffect, useRef } from "react";
import type { Player, Team, PlayerPosition } from "./types.ts";
import { translations, type Language } from "./translations.ts";
import teamLogos from "./teamLogos.ts";
import {
  ArrowUp,
  CalendarDays,
  Clock,
  Goal,
  Target,
  Footprints,
  Shield,
  ShieldCheck,
  Swords,
  ArrowLeftRight,
  ArrowUpRight,
  Handshake,
  Flag,
  Hand,
  CircleDot,
} from "lucide-react";
import { getLocale } from "./matchUtils.ts";
type PlayersPageProps = {
  playerList: Player[];
  teams: Team[];
  language: Language;
};

function getPositionGroup(position: PlayerPosition) {
  if (position === "GK") return "goalkeeper";

  if (["CB", "LB", "RB", "LWB", "RWB"].includes(position)) {
    return "defender";
  }

  if (["CDM", "CM", "CAM", "LM", "RM"].includes(position)) {
    return "midfielder";
  }

  return "attacker";
}
const playerPositionCoordinates: Record<
  PlayerPosition,
  { x: number; y: number }
> = {
  GK: { x: 54, y: 130 },

  CB: { x: 54, y: 113 },
  LB: { x: 22, y: 113 },
  RB: { x: 86, y: 113 },
  LWB: { x: 22, y: 94 },
  RWB: { x: 86, y: 94 },

  CDM: { x: 54, y: 94 },
  CM: { x: 54, y: 75 },
  CAM: { x: 54, y: 56 },
  LM: { x: 22, y: 75 },
  RM: { x: 86, y: 75 },

  LW: { x: 22, y: 35 },
  RW: { x: 86, y: 35 },
  CF: { x: 54, y: 45 },
  ST: { x: 54, y: 29 },
};
function PlayersPage({ playerList, teams, language }: PlayersPageProps) {
  const t = translations[language];
  const positionGroups = [
    { id: "goalkeeper", label: t.clubSquadGoalkeepers },
    { id: "defender", label: t.clubSquadDefenders },
    { id: "midfielder", label: t.clubSquadMidfielders },
    { id: "attacker", label: t.clubSquadAttackers },
  ] as const;
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPositions, setSelectedPositions] = useState<PlayerPosition[]>(
    [],
  );
  const [sortOrder, setSortOrder] = useState("name");
  function togglePositions(positions: PlayerPosition[]) {
    setSelectedPositions((current) =>
      positions.every((position) => current.includes(position))
        ? current.filter((position) => !positions.includes(position))
        : [...new Set([...current, ...positions])],
    );
  }
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [teamSearchTerm, setTeamSearchTerm] = useState("");

  const scrollToTeam = (teamId: string) => {
    document.getElementById(`team-${teamId}`)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 300);
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const filteredPlayers = playerList
    .filter((player) => {
      const fullName = `${player.firstname} ${player.lastname}`.toLowerCase();

      const matchesSearch = fullName.includes(searchTerm.toLowerCase().trim());

      const matchesPosition =
        selectedPositions.length === 0 ||
        selectedPositions.includes(player.position);

      const matchesTeam =
        selectedTeams.length === 0 || selectedTeams.includes(player.team);

      return matchesSearch && matchesPosition && matchesTeam;
    })
    .slice()
    .sort((a, b) => {
      switch (sortOrder) {
        case "goals":
          return (b.goals ?? -1) - (a.goals ?? -1);

        case "assists":
          return (b.assists ?? -1) - (a.assists ?? -1);

        case "matches":
          return (b.matches ?? -1) - (a.matches ?? -1);

        case "name":
        default:
          return `${a.firstname} ${a.lastname}`.localeCompare(
            `${b.firstname} ${b.lastname}`,
          );
      }
    });

  const statLabels = {
    goals: t.goalsStat,
    assists: t.assistsStat,
    tackles: t.tacklesStat,
    interceptions: t.interceptionsStat,
    saves: t.savesStat,
    oneVsOne: t.oneVsOneSavesStat,
    matches: t.matchesStat,
    minutes: t.minutesStat,
  };

  return (
    <div className="players-page">
      <div className="players-page-header">
        <div>
          <h1>👥 {t.players}</h1>
          <p>{t.playersDescriptionPage}</p>
        </div>
      </div>

      <div className="players-overview">
        <div className="players-overview-card overview-blue">
          <span>👥 {t.players}</span>
          <strong>{playerList.length}</strong>
        </div>

        <div className="players-overview-card overview-green">
          <span>🛡️{t.clubsLabel}</span>
          <strong>{teams.length}</strong>
        </div>

        <div className="players-overview-card overview-orange">
          <span>📋 {t.playersPositionsLabel}</span>
          <strong>
            {new Set(playerList.map((player) => player.position)).size}
          </strong>
        </div>
      </div>

      <div className="players-filter-panel">
        <div className="players-filter-heading">
          <div className="players-view-switch">
            <button
              type="button"
              className={viewMode === "cards" ? "active" : ""}
              aria-pressed={viewMode === "cards"}
              onClick={() => setViewMode("cards")}
            >
              ▦ {t.playersCardsView}
            </button>

            <button
              type="button"
              className={viewMode === "list" ? "active" : ""}
              aria-pressed={viewMode === "list"}
              onClick={() => setViewMode("list")}
            >
              ☰ {t.playersListView}
            </button>
          </div>

          <div className="players-filter-results" aria-live="polite">
            <strong>{filteredPlayers.length}</strong>{" "}
            {t.resultsCount.toLowerCase()}
          </div>
        </div>

        <button
          type="button"
          className="players-filter-toggle"
          aria-expanded={showFilters}
          aria-controls="players-extra-filters"
          onClick={() => setShowFilters((current) => !current)}
        >
          {t.playersFilterTitle}
        </button>

        <div
          id="players-extra-filters"
          className={`player-filters ${showFilters ? "filters-open" : ""}`}
        >
          <div className="player-search">
            <label htmlFor="player-search-input">{t.searchPlayerLabel}</label>

            <input
              id="player-search-input"
              type="search"
              placeholder={t.searchPlayerPlaceholderPage}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className="player-filter">
            <span id="players-position-label">{t.filterByPosition}</span>

            <details
              className="team-multiselect"
              onKeyDown={(event) => {
                if (event.key === "Escape" && event.currentTarget.open) {
                  event.preventDefault();
                  event.currentTarget.open = false;
                  event.currentTarget.querySelector("summary")?.focus();
                }
              }}
            >
              <summary aria-labelledby="players-position-label players-position-selection">
                <span id="players-position-selection">
                  {selectedPositions.length === 0
                    ? t.allPositions
                    : selectedPositions.length === 1
                      ? selectedPositions[0]
                      : `${t.playersPositionsLabel}: ${selectedPositions.length}`}
                </span>
              </summary>

              <div className="team-multiselect-options">
                {positionGroups.map((group) => {
                  const positions = (
                    Object.keys(playerPositionCoordinates) as PlayerPosition[]
                  ).filter(
                    (position) => getPositionGroup(position) === group.id,
                  );

                  const allSelected = positions.every((position) =>
                    selectedPositions.includes(position),
                  );

                  const someSelected = positions.some((position) =>
                    selectedPositions.includes(position),
                  );

                  return (
                    <div
                      key={group.id}
                      className={`position-select-group position-${group.id}`}
                    >
                      <label>
                        <input
                          type="checkbox"
                          checked={allSelected}
                          ref={(input) => {
                            if (input) {
                              input.indeterminate =
                                someSelected && !allSelected;
                            }
                          }}
                          onChange={() => togglePositions(positions)}
                        />
                        {group.label}
                      </label>

                      <div className="position-select-chips">
                        {positions.map((position) => (
                          <label key={position}>
                            <input
                              type="checkbox"
                              checked={selectedPositions.includes(position)}
                              onChange={() => togglePositions([position])}
                            />
                            {position}
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}

                <button type="button" onClick={() => setSelectedPositions([])}>
                  {t.allPositions}
                </button>
              </div>
            </details>
          </div>

          <div className="player-filter">
            <label htmlFor="player-sort-order">{t.sortPlayersBy}</label>

            <select
              id="player-sort-order"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
            >
              <option value="name">{t.sortAlphabetically}</option>
              <option value="goals">{t.sortPlayerGoals}</option>
              <option value="assists">{t.sortPlayerAssists}</option>
              <option value="matches">{t.sortPlayerMatches}</option>
            </select>
          </div>

          <div className="player-filter player-team-filter">
            <span id="players-team-filter-label">{t.clubsLabel}</span>

            <details
              className="team-multiselect"
              onKeyDown={(event) => {
                if (event.key === "Escape" && event.currentTarget.open) {
                  event.preventDefault();
                  event.currentTarget.open = false;
                  event.currentTarget.querySelector("summary")?.focus();
                }
              }}
            >
              <summary aria-labelledby="players-team-filter-label players-team-selection">
                <span id="players-team-selection">
                  {selectedTeams.length === 0
                    ? t.compareAllTeams
                    : selectedTeams.length === 1
                      ? selectedTeams[0]
                      : t.selectedTeamsCount.replace(
                          "{count}",
                          String(selectedTeams.length),
                        )}
                </span>
              </summary>

              <div className="team-multiselect-options">
                <input
                  type="search"
                  aria-label={t.searchTeam}
                  placeholder={t.searchClubPlaceholder}
                  value={teamSearchTerm}
                  onChange={(event) => setTeamSearchTerm(event.target.value)}
                />

                {teams
                  .filter((team) =>
                    team.name
                      .toLowerCase()
                      .includes(teamSearchTerm.toLowerCase().trim()),
                  )
                  .sort((a, b) =>
                    a.name.localeCompare(b.name, getLocale(language)),
                  )
                  .map((team) => (
                    <label key={team.id}>
                      <input
                        type="checkbox"
                        checked={selectedTeams.includes(team.name)}
                        onChange={() =>
                          setSelectedTeams((current) =>
                            current.includes(team.name)
                              ? current.filter((name) => name !== team.name)
                              : [...current, team.name],
                          )
                        }
                      />
                      {team.name}
                    </label>
                  ))}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedTeams([]);
                    setTeamSearchTerm("");
                  }}
                >
                  {t.showAllTeams}
                </button>
              </div>
            </details>
          </div>
        </div>

        <div className="players-team-shortcuts">
          <h3>{t.clubsLabel}</h3>

          <nav className="players-team-navigation" aria-label={t.players}>
            {teams
              .slice()
              .sort((a, b) => a.name.localeCompare(b.name))
              .filter((team) =>
                filteredPlayers.some((player) => player.team === team.name),
              )
              .map((team) => (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => scrollToTeam(String(team.id))}
                >
                  {team.name}
                </button>
              ))}
          </nav>
        </div>
      </div>

      {showScrollTop && (
        <button
          type="button"
          onClick={scrollToTop}
          className={`scroll-top-button ${
            showScrollTop ? "visible" : "hidden"
          }`}
          aria-label="Terug naar boven"
          title="Terug naar boven"
          tabIndex={showScrollTop ? 0 : -1}
        >
          <ArrowUp aria-hidden="true" />
        </button>
      )}

      <div className="players-by-team">
        {filteredPlayers.length === 0 && (
          <p role="status">{t.noPlayersMatchSearch}</p>
        )}

        {teams
          .slice()
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((team) => {
            const teamPlayers = filteredPlayers.filter(
              (player) => player.team === team.name,
            );

            if (teamPlayers.length === 0) return null;

            return (
              <section
                className="players-team-section"
                id={`team-${team.id}`}
                key={team.id}
              >
                <div className="players-team-header">
                  <h2>{team.name}</h2>

                  <span>
                    {teamPlayers.length}{" "}
                    {teamPlayers.length === 1 ? t.player : t.playerCount}
                  </span>
                </div>
                {viewMode === "list" ? (
                  <div className="players-squad-groups">
                    {positionGroups.map((group) => {
                      const groupPlayers = teamPlayers.filter(
                        (player) =>
                          getPositionGroup(player.position) === group.id,
                      );

                      if (groupPlayers.length === 0) return null;

                      return (
                        <section
                          key={group.id}
                          className={`players-squad-group position-${group.id}`}
                        >
                          <div className="players-squad-group-heading">
                            <h3>{group.label}</h3>

                            <div
                              className="players-squad-column-labels"
                              aria-hidden="true"
                            >
                              <span>{t.matchesStat}</span>
                              <span>{t.minutesStat}</span>
                            </div>
                          </div>

                          <ul className="players-squad-list">
                            {groupPlayers.map((player) => (
                              <li key={player.id} className="player-squad-row">
                                <span className="player-squad-identity">
                                  <span className="player-squad-number">
                                    {player.number}
                                  </span>

                                  <span className="player-squad-name">
                                    <strong>
                                      {player.firstname} {player.lastname}
                                    </strong>

                                    <span className="player-list-position">
                                      {player.position}
                                    </span>
                                  </span>
                                </span>

                                <span className="player-squad-stats">
                                  <span>
                                    <small> {t.matchesStat}</small>
                                    <strong>{player.matches ?? "-"}</strong>
                                  </span>

                                  <span>
                                    <small>{t.minutesStat}</small>
                                    <strong>
                                      {player.minutesPlayed ?? "-"}
                                    </strong>
                                  </span>
                                </span>

                                <button
                                  type="button"
                                  className="player-squad-action"
                                  onClick={() => setSelectedPlayer(player)}
                                  aria-label={`${t.viewPlayerDetails} ${player.firstname} ${player.lastname}`}
                                >
                                  {t.playerDetails}
                                  <span aria-hidden="true">→</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </section>
                      );
                    })}
                  </div>
                ) : (
                  <div className="players players-cards">
                    {teamPlayers.map((player) => (
                      <div
                        className={`player-card player-card-v2 position-${getPositionGroup(player.position)}`}
                        key={player.id}
                      >
                        <div className="player-card-header">
                          <div className="player-card-top">
                            <span className="player-position">
                              {player.position}
                            </span>
                          </div>

                          <div className="player-card-identity">
                            <div className="player-fullname-row">
                              <h2 className="player-name-v2">
                                {player.firstname} {player.lastname}
                              </h2>

                              <span className="player-number player-number-v2">
                                #{player.number}
                              </span>
                            </div>

                            <div className="player-card-club">
                              {teamLogos[player.team] && (
                                <img
                                  className="player-card-logo-inline"
                                  src={teamLogos[player.team]}
                                  alt=""
                                  loading="lazy"
                                />
                              )}

                              <span>{player.team}</span>
                            </div>
                          </div>
                        </div>

                        <div className="player-stats">
                          {/* Aanvallers en middenvelders */}
                          {(
                            [
                              "LW",
                              "RW",
                              "CF",
                              "ST",
                              "CDM",
                              "CM",
                              "CAM",
                              "LM",
                              "RM",
                            ] as PlayerPosition[]
                          ).includes(player.position) && (
                            <>
                              <div className="player-stat">
                                <strong>{player.goals ?? "—"}</strong>
                                <span>{statLabels.goals}</span>
                              </div>

                              <div className="player-stat">
                                <strong>{player.assists ?? "—"}</strong>
                                <span>{statLabels.assists}</span>
                              </div>
                            </>
                          )}

                          {/* Verdedigers */}
                          {(
                            ["CB", "LB", "RB", "LWB", "RWB"] as PlayerPosition[]
                          ).includes(player.position) && (
                            <>
                              <div className="player-stat">
                                <strong>{player.tackles ?? "—"}</strong>
                                <span>{statLabels.tackles}</span>
                              </div>

                              <div className="player-stat">
                                <strong>{player.interceptions ?? "—"}</strong>
                                <span>{statLabels.interceptions}</span>
                              </div>
                            </>
                          )}

                          {/* Keepers */}
                          {player.position === "GK" && (
                            <>
                              <div className="player-stat">
                                <strong>{player.saves ?? "—"}</strong>
                                <span>{statLabels.saves}</span>
                              </div>

                              <div className="player-stat">
                                <strong>{player.oneVSOneSaves ?? "—"}</strong>
                                <span>{statLabels.oneVsOne}</span>
                              </div>
                            </>
                          )}

                          <div className="player-stat">
                            <strong>{player.matches ?? "—"}</strong>
                            <span>{statLabels.matches}</span>
                          </div>

                          <div className="player-stat">
                            <strong>{player.minutesPlayed ?? "—"}</strong>
                            <span>{statLabels.minutes}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="player-profile-link"
                          onClick={() => setSelectedPlayer(player)}
                          aria-label={`${t.viewPlayerDetails} ${player.firstname} ${player.lastname}`}
                        >
                          {t.playerDetails}
                          <span aria-hidden="true">→</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
      </div>

      {selectedPlayer && (
        <PlayerDetails
          key={selectedPlayer.id}
          selectedPlayer={selectedPlayer}
          language={language}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </div>
  );
}

type PlayerDetailsProps = {
  selectedPlayer: Player;
  language: Language;
  onClose: () => void;
};
export function PlayerDetails({
  selectedPlayer,
  language,
  onClose,
}: PlayerDetailsProps) {
  const t = translations[language];
  const positionGroup = getPositionGroup(selectedPlayer.position);
  const pitchPosition = playerPositionCoordinates[selectedPlayer.position];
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
  const positionLabels = {
    goalkeeper: t.goalkeeperPosition,
    defender: t.defenderPosition,
    midfielder: t.midfielderPosition,
    attacker: t.forwardPosition,
  };

  const sections = {
    attack: {
      title: t.playerAttackingSection,
      icon: Goal,
      stats: [
        {
          label: t.goalsStat,
          value: selectedPlayer.goals,
          icon: Target,
        },
        {
          label: t.assistsStat,
          value: selectedPlayer.assists,
          icon: Footprints,
        },
      ],
    },
    defense: {
      title: t.playerDefendingSection,
      icon: Shield,
      stats: [
        {
          label: t.tacklesStat,
          value: selectedPlayer.tackles,
          icon: Swords,
        },
        {
          label: t.interceptionsStat,
          value: selectedPlayer.interceptions,
          icon: ArrowLeftRight,
        },
        {
          label: t.blocksStat,
          value: selectedPlayer.blocks,
          icon: ShieldCheck,
        },
        {
          label: t.clearancesStat,
          value: selectedPlayer.clearances,
          icon: ArrowUpRight,
        },
        {
          label: t.duelsWonStat,
          value: selectedPlayer.duelsWon,
          icon: Handshake,
        },
        {
          label: t.foulsStat,
          value: selectedPlayer.fouls,
          icon: Flag,
        },
      ],
    },
    goalkeeping: {
      title: t.playerGoalkeeperSection,
      icon: Hand,
      stats: [
        {
          label: t.savesStat,
          value: selectedPlayer.saves,
          icon: Hand,
        },
        {
          label: t.oneVsOneSavesStat,
          value: selectedPlayer.oneVSOneSaves,
          icon: Shield,
        },
        {
          label: t.cleanSheetsStat,
          value: selectedPlayer.cleanSheets,
          icon: ShieldCheck,
        },
        {
          label: t.penaltySavesStat,
          value: selectedPlayer.penaltySaves,
          icon: Target,
        },
        {
          label: t.goalsConcededStat,
          value: selectedPlayer.goalsConceded,
          icon: CircleDot,
        },
      ],
    },
  };

  const sectionOrder: (keyof typeof sections)[] =
    positionGroup === "goalkeeper"
      ? ["goalkeeping", "defense", "attack"]
      : positionGroup === "defender" || selectedPlayer.position === "CDM"
        ? ["defense", "attack"]
        : ["attack", "defense"];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className={`modal player-details-modal position-${positionGroup}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="player-details-title"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            onClose();
          }

          if (event.key === "Tab") {
            event.preventDefault();
            closeButtonRef.current?.focus();
          }
        }}
      >
        <button
          ref={closeButtonRef}
          className="modal-close"
          type="button"
          aria-label={t.closePlayerDetails}
          onClick={onClose}
        >
          ×
        </button>

        <div className="player-details-header">
          <div className="player-profile-identity">
            <div className="player-details-shirt">
              <svg viewBox="0 0 90 90" aria-hidden="true">
                <path
                  d="M29 12 L13 19 L3 39 L19 48 L27 36 L27 78 L63 78 L63 36 L71 48 L87 39 L77 19 L61 12 Q45 27 29 12Z"
                  className="player-shirt-shape"
                />

                <text
                  x="45"
                  y="58"
                  textAnchor="middle"
                  className="player-shirt-number"
                >
                  {selectedPlayer.number}
                </text>
              </svg>

              <span className="player-details-shirt-label">
                {t.playerNumber}
              </span>
            </div>

            <div className="player-details-info">
              <div className="player-details-name-row">
                <h2 id="player-details-title">
                  {selectedPlayer.firstname} {selectedPlayer.lastname}
                </h2>
              </div>

              <div className="player-card-club player-details-team">
                {teamLogos[selectedPlayer.team] && (
                  <img src={teamLogos[selectedPlayer.team]} alt="" />
                )}

                <span>{selectedPlayer.team}</span>
              </div>

              <span className="player-details-position">
                {selectedPlayer.position} · {positionLabels[positionGroup]}
              </span>
            </div>

            <dl className="player-profile-summary">
              <div className="player-profile-summary-row">
                <dt>
                  <CalendarDays size={18} aria-hidden="true" />
                  {t.matchesStat}
                </dt>

                <dd>{selectedPlayer.matches ?? "—"}</dd>
              </div>

              <div className="player-profile-summary-row">
                <dt>
                  <Clock size={18} aria-hidden="true" />
                  {t.minutesStat}
                </dt>

                <dd>{selectedPlayer.minutesPlayed ?? "—"}</dd>
              </div>
            </dl>
          </div>

          {pitchPosition && (
            <div
              className="lineup-pitch player-profile-pitch"
              role="img"
              aria-label={`${t.positionLabel}: ${selectedPlayer.position}`}
            >
              <div className="pitch-line pitch-center-line" />
              <div className="pitch-center-circle" />
              <div className="pitch-center-dot" />

              <div className="pitch-penalty-area pitch-penalty-top" />
              <div className="pitch-penalty-area pitch-penalty-bottom" />

              <div
                className="player-profile-pitch-marker"
                style={{
                  left: `${(pitchPosition.x / 108) * 100}%`,
                  top: `${(pitchPosition.y / 150) * 100}%`,
                }}
              >
                <span className="lineup-player-number">
                  {selectedPlayer.position}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="player-performance-report">
          {sectionOrder.map((sectionId) => {
            const section = sections[sectionId];
            const SectionIcon = section.icon;

            return (
              <section className="player-performance-section" key={sectionId}>
                <h3 className="player-performance-heading">
                  <SectionIcon size={19} aria-hidden="true" />
                  {section.title}
                </h3>

                <dl className="player-performance-stats">
                  {section.stats.map((stat) => {
                    const StatIcon = stat.icon;

                    return (
                      <div className="player-performance-row" key={stat.label}>
                        <dt>
                          <StatIcon size={16} aria-hidden="true" />
                          <span>{stat.label}</span>
                        </dt>

                        <dd>{stat.value ?? "—"}</dd>
                      </div>
                    );
                  })}
                </dl>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default PlayersPage;
