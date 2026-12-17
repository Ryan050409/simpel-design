import { useMemo, useRef, useState } from "react";
import { translations, type Language } from "./translations";
import type { Player, PlayerPosition, Team } from "./types";
import teamLogos from "./teamLogos";
import { getLocale } from "./matchUtils";
import { PlayerDetails } from "./PlayersPage";
type PlayersRankingPageProps = {
  playerList: Player[];
  teams: Team[];
  language: Language;
};

type RankingCategory = "general" | "attack" | "defense" | "keepers";
type RankingTranslationKey = keyof typeof translations.nl;
type RankingStatistic =
  | Exclude<
      keyof Player,
      "id" | "firstname" | "lastname" | "team" | "position" | "number"
    >
  | "goalsAndAssists";

type RankingOption = {
  key: RankingStatistic;
  labelKey: RankingTranslationKey;
  suffixKey?: RankingTranslationKey;
};

const PAGE_SIZE = 25;

const positionGroups: {
  id: string;
  labelKey: RankingTranslationKey;
  positions: PlayerPosition[];
}[] = [
  {
    id: "goalkeeper",
    labelKey: "clubSquadGoalkeepers",
    positions: ["GK"],
  },
  {
    id: "defender",
    labelKey: "clubSquadDefenders",
    positions: ["CB", "LB", "RB", "LWB", "RWB"],
  },
  {
    id: "midfielder",
    labelKey: "clubSquadMidfielders",
    positions: ["CDM", "CM", "CAM", "LM", "RM"],
  },
  {
    id: "attacker",
    labelKey: "clubSquadAttackers",
    positions: ["LW", "RW", "CF", "ST"],
  },
];
const categories: { id: RankingCategory; labelKey: RankingTranslationKey }[] = [
  { id: "general", labelKey: "rankingCategoryGeneral" },
  { id: "attack", labelKey: "playerAttackingSection" },
  { id: "defense", labelKey: "playerDefendingSection" },
  { id: "keepers", labelKey: "playerGoalkeeperSection" },
];
const rankingOptions: Record<RankingCategory, RankingOption[]> = {
  general: [
    { key: "matches", labelKey: "matchesStat" },
    {
      key: "minutesPlayed",
      labelKey: "minutesStat",
      suffixKey: "rankingMinutesSuffix",
    },
  ],
  attack: [
    { key: "goals", labelKey: "goalsStat" },
    { key: "assists", labelKey: "assistsStat" },
    { key: "goalsAndAssists", labelKey: "rankingGoalsAndAssists" },
  ],
  defense: [
    { key: "tackles", labelKey: "tacklesStat" },
    { key: "interceptions", labelKey: "interceptionsStat" },
    { key: "blocks", labelKey: "blocksStat" },
    { key: "clearances", labelKey: "clearancesStat" },
    { key: "duelsWon", labelKey: "duelsWonStat" },
    { key: "fouls", labelKey: "foulsStat" },
  ],
  keepers: [
    { key: "saves", labelKey: "savesStat" },
    { key: "cleanSheets", labelKey: "cleanSheetsStat" },
    { key: "oneVSOneSaves", labelKey: "oneVsOneSavesStat" },
    { key: "penaltySaves", labelKey: "penaltySavesStat" },
    { key: "goalsConceded", labelKey: "goalsConcededStat" },
  ],
};

function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

function buildRanking(
  playerList: Player[],
  statistic: RankingStatistic,
  category: RankingCategory,
  selectedTeams: string[],
  selectedPositions: PlayerPosition[],
  locale: string,
) {
  const collator = new Intl.Collator(locale, {
    sensitivity: "base",
  });
  let currentRank = 0;
  return playerList
    .filter(
      (player) =>
        (category !== "keepers" || player.position === "GK") &&
        (selectedTeams.length === 0 || selectedTeams.includes(player.team)) &&
        (selectedPositions.length === 0 ||
          selectedPositions.includes(player.position)),
    )
    .map((player) => {
      const rawValue =
        statistic === "goalsAndAssists"
          ? player.goals != null && player.assists != null
            ? player.goals + player.assists
            : null
          : player[statistic];

      const value =
        typeof rawValue === "number" && Number.isFinite(rawValue)
          ? rawValue
          : null;

      return { player, value };
    })
    .sort((a, b) => {
      if (a.value === null && b.value !== null) return 1;
      if (a.value !== null && b.value === null) return -1;

      if (a.value !== null && b.value !== null && a.value !== b.value) {
        return b.value - a.value;
      }

      return (
        collator.compare(a.player.lastname, b.player.lastname) ||
        collator.compare(a.player.firstname, b.player.firstname) ||
        a.player.id - b.player.id
      );
    })
    .map((entry, index, entries) => {
      if (index === 0 || entry.value !== entries[index - 1]?.value) {
        currentRank = index + 1;
      }

      return { ...entry, rank: currentRank };
    });
}
export default function PlayersRankingPage({
  playerList,
  teams,
  language,
}: PlayersRankingPageProps) {
  const t = translations[language];
  const locale = getLocale(language);
  const [category, setCategory] = useState<RankingCategory>("attack");
  const [overviewCategory, setOverviewCategory] = useState<
    RankingCategory | "all"
  >("all");

  const [showRankingDetail, setShowRankingDetail] = useState(false);
  const [statistic, setStatistic] = useState<RankingStatistic>("goals");
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null> (null);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [teamSearch, setTeamSearch] = useState("");
  const clubFilterRef = useRef<HTMLDetailsElement>(null);
  const [selectedPosition, setSelectedPosition] = useState<PlayerPosition[]>(
    [],
  );
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const paginationRef = useRef<HTMLHeadingElement>(null);

  const availableOptions = rankingOptions[category];
  const activeOption =
    availableOptions.find((option) => option.key === statistic) ??
    availableOptions[0];
  const activeStatistic = activeOption.key;
  const overViewRankings = useMemo(
    () =>
      categories.map((item) => ({
        ...item,
        statistics: rankingOptions[item.id].map((option) => ({
          ...option,
          leaders: buildRanking(playerList, option.key, item.id, [], [], locale)
            .filter(({ value }) => value !== null)
            .slice(0, 3),
        })),
      })),
    [playerList, locale],
  );

  const visibleOverviewCategories = overViewRankings.filter(
    (item) => overviewCategory === "all" || item.id === overviewCategory,
  );
  const rankedPlayers = useMemo(
    () =>
      buildRanking(
        playerList,
        activeStatistic,
        category,
        selectedTeams,
        selectedPosition,
        locale,
      ),
    [
      playerList,
      activeStatistic,
      category,
      selectedTeams,
      selectedPosition,
      locale,
    ],
  );
  const query = normalizeSearch(search);
  const filteredPlayers = useMemo(
    () =>
      rankedPlayers.filter(({ player }) =>
        normalizeSearch(
          `${player.firstname} ${player.lastname} ${player.team}`,
        ).includes(query),
      ),
    [rankedPlayers, query],
  );
  const pageCount = Math.max(1, Math.ceil(filteredPlayers.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visiblePlayers = filteredPlayers.slice(start, start + PAGE_SIZE);

  const visibleTeams = teams
    .filter((team) =>
      normalizeSearch(team.name).includes(normalizeSearch(teamSearch)),
    )
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  const numberFormat = new Intl.NumberFormat(locale);
  const formatValue = (value: number | null) =>
    value === null
      ? "—"
      : numberFormat.format(value) +
        (activeOption.suffixKey ? t[activeOption.suffixKey] : "");
  function openRanking(
    nextCategory: RankingCategory,
    nextStatistics: RankingStatistic,
  ) {
    setCategory(nextCategory);
    setStatistic(nextStatistics);
    setSelectedTeams([]);
    setSelectedPosition([]);
    setTeamSearch("");
    setShowFilters(false);
    setPage(1);
    setShowRankingDetail(true);
  }
  function togglePositions(positions: PlayerPosition[]) {
    setSelectedPosition((current) =>
      positions.every((position) => current.includes(position))
        ? current.filter((position) => !positions.includes(position))
        : [...new Set([...current, ...positions])],
    );
    setPage(1);
  }
  function toggleTeam(team: string) {
    setSelectedTeams((previous) =>
      previous.includes(team)
        ? previous.filter((name) => name !== team)
        : [...previous, team],
    );
    setPage(1);
  }

  function clearTeams() {
    setSelectedTeams([]);
    setTeamSearch("");
    setPage(1);
  }

  function closeClubFilter() {
    if (clubFilterRef.current) {
      clubFilterRef.current.open = false;
      clubFilterRef.current.querySelector("summary")?.focus();
    }
  }
  function goToPage(nextPage: number) {
    setPage(nextPage);

    requestAnimationFrame(() => {
      paginationRef.current?.focus({ preventScroll: true });
      paginationRef.current?.scrollIntoView({
        block: "end",
      });
    });
  }
  return (
    <main className="players-ranking-page">
      <header className="players-ranking-header">
        <h1>{t.playersRankingTitle}</h1>
        <p>{t.playersRankingDescription}</p>
      </header>
      {!showRankingDetail && (
        <section className="ranking-overview">
          <div className="ranking-categories">
            <button
              type="button"
              className={overviewCategory === "all" ? "active" : ""}
              aria-pressed={overviewCategory === "all"}
              onClick={() => setOverviewCategory("all")}
            >
              {t.rankingAllCategories}
            </button>

            {categories.map((item) => (
              <button
                key={item.id}
                type="button"
                className={overviewCategory === item.id ? "active" : ""}
                aria-pressed={overviewCategory === item.id}
                onClick={() => setOverviewCategory(item.id)}
              >
                {t[item.labelKey]}
              </button>
            ))}
          </div>

          {visibleOverviewCategories.map((group) => (
            <section key={group.id} className="ranking-overview-category">
              <h2>{t[group.labelKey]}</h2>

              <div className="ranking-overview-grid">
                {group.statistics.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    className="ranking-overview-card"
                    onClick={() => openRanking(group.id, option.key)}
                  >
                    <span className="ranking-overview-card-heading">
                      <strong>{t[option.labelKey]}</strong>
                      <span aria-hidden="true">›</span>
                    </span>

                    {option.leaders.length > 0 ? (
                      option.leaders.map(({ player, rank, value }) => (
                        <span
                          key={player.id}
                          className="ranking-overview-player"
                        >
                          <span className="ranking-overview-rank">{rank}</span>
                          {teamLogos[player.team] && (
                            <img
                              src={teamLogos[player.team]}
                              loading="lazy"
                              alt=""
                            />
                          )}

                          <span className="ranking-overview-player-info">
                            <strong>
                              {player.firstname} {player.lastname}
                            </strong>
                            <small>{player.team}</small>
                          </span>
                          <span className="ranking-overview-value">
                            {value === null ? "-" : numberFormat.format(value)}
                            {value !== null && option.suffixKey
                              ? t[option.suffixKey]
                              : ""}
                          </span>
                        </span>
                      ))
                    ) : (
                      <span className="ranking-overview-empty">
                        {t.noPlayersFoundMessage}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </section>
      )}
      {showRankingDetail && (
  <section className="ranking-panel">
    <div
      className="ranking-categories"
      role="group"
      aria-label={t.playersRankingTitle}
    >
      <button
        type="button"
        onClick={() => {
          setOverviewCategory("all");
          setShowRankingDetail(false);
        }}
      >
        ← {t.rankingAllCategories}
      </button>
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={category === item.id}
              className={category === item.id ? "active" : ""}
              onClick={() => {
                if (category === item.id) return;
                setCategory(item.id);
                setStatistic(rankingOptions[item.id][0].key);
                setSelectedPosition([]);
                setPage(1);
              }}
            >
              {t[item.labelKey]}
            </button>
          ))}
        </div>

        <div
          className="ranking-stat-options"
          role="group"
          aria-label={t.rankingStatisticLabel}
        >
          {availableOptions.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={activeStatistic === option.key}
              className={activeStatistic === option.key ? "active" : ""}
              onClick={() => {
                setStatistic(option.key);
                setPage(1);
              }}
            >
              {t[option.labelKey]}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="ranking-filter-toggle"
          aria-expanded={showFilters}
          aria-controls="ranking-extra-filters"
          onClick={() => setShowFilters((current) => !current)}
        >
          {t.playersFilterTitle}
          <span aria-hidden="true">{showFilters ? "⌃" : "⌄"}</span>
        </button>

        <div
          id="ranking-extra-filters"
          className={`ranking-filters ${showFilters ? "filters-open" : ""}`}
        >
          <div className="ranking-club-filter">
            <span id="ranking-club-label" className="ranking-filter-label">
              {t.rankingClubLabel}
            </span>
            <details
              ref={clubFilterRef}
              className="team-multiselect"
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.stopPropagation();
                  closeClubFilter();
                }
              }}
            >
              <summary aria-labelledby="ranking-club-label ranking-club-selection">
                <span id="ranking-club-selection">
                  {selectedTeams.length === 0
                    ? t.compareAllTeams
                    : selectedTeams.length === 1
                      ? selectedTeams[0]
                      : t.selectedTeamsCount.replace(
                          "{count}",
                          numberFormat.format(selectedTeams.length),
                        )}
                </span>
              </summary>
              <div className="team-multiselect-options ranking-team-options">
                <input
                  type="search"
                  aria-label={t.searchTeam}
                  placeholder={t.searchClubPlaceholder}
                  value={teamSearch}
                  onChange={(event) => setTeamSearch(event.target.value)}
                />
                <button
                  type="button"
                  className="ranking-clear-teams"
                  onClick={clearTeams}
                >
                  {t.showAllTeams}
                </button>
                <div className="ranking-club-options">
                  {visibleTeams.length > 0 ? (
                    visibleTeams.map((team) => (
                      <label key={team.id} className="ranking-club-option">
                        <input
                          type="checkbox"
                          checked={selectedTeams.includes(team.name)}
                          onChange={() => toggleTeam(team.name)}
                        />
                        {teamLogos[team.name] && (
                          <img src={teamLogos[team.name]} alt="" />
                        )}
                        <span>{team.name}</span>
                      </label>
                    ))
                  ) : (
                    <p className="ranking-no-clubs">{t.noTeamsFound}</p>
                  )}
                </div>
                <button
                  type="button"
                  className="ranking-close-clubs"
                  onClick={closeClubFilter}
                >
                  {t.close}
                </button>
              </div>
            </details>
          </div>
          {category !== "keepers" && (
            <div className="ranking-field">
              <span id="ranking-position-label">{t.filterByPosition}</span>

              <details className="team-multiselect">
                <summary aria-labelledby="ranking-position-label ranking-position-selection">
                  <span id="ranking-position-selection">
                    {selectedPosition.length === 0
                      ? t.allPositions
                      : selectedPosition.length === 1
                        ? selectedPosition[0]
                        : `${t.playersPositionsLabel}: ${selectedPosition.length}`}
                  </span>
                </summary>

                <div className="team-multiselect-options">
                  {positionGroups.map((group) => {
                    const allSelected = group.positions.every((position) =>
                      selectedPosition.includes(position),
                    );

                    const someSelected = group.positions.some((position) =>
                      selectedPosition.includes(position),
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
                            onChange={() => togglePositions(group.positions)}
                          />
                          {t[group.labelKey]}
                        </label>

                        <div className="position-select-chips">
                          {group.positions.map((position) => (
                            <label key={position}>
                              <input
                                type="checkbox"
                                checked={selectedPosition.includes(position)}
                                onChange={() => togglePositions([position])}
                              />
                              {position}
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPosition([]);
                      setPage(1);
                    }}
                  >
                    {t.allPositions}
                  </button>
                </div>
              </details>
            </div>
          )}
          <label className="ranking-field ranking-search">
            {t.searchPlayerLabel} / {t.searchTeam}
            <input
              type="search"
              value={search}
              placeholder={`${t.player} / ${t.rankingClubLabel}`}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </label>
          {selectedTeams.length > 0 && (
            <div className="ranking-selected-teams">
              {selectedTeams.map((team) => (
                <button
                  key={team}
                  type="button"
                  aria-label={`${t.deleteItem}: ${team}`}
                  onClick={() => toggleTeam(team)}
                >
                  {team}
                  <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <section
          className="ranking-table-section"
          aria-labelledby="ranking-heading"
        >
          <div className="ranking-table-heading">
            <h2 id="ranking-heading">
              {t[activeOption.labelKey]}
            </h2>
            <span aria-live="polite">
              {t.resultsCount}: {numberFormat.format(filteredPlayers.length)}
            </span>
          </div>
          <div className="ranking-table-wrapper">
            <table className="ranking-table" aria-labelledby="ranking-heading">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">{t.player}</th>
                  <th scope="col">{t.positionLabel}</th>
                  <th scope="col" aria-sort="descending">
                    {t[activeOption.labelKey]}
                  </th>
                </tr>
              </thead>
              <tbody>
                {visiblePlayers.length > 0 ? (
                  visiblePlayers.map(({ player, rank, value }) => (
                    <tr
                      key={player.id}
                      className={
                        rank === 1 && value !== null && value > 0
                          ? "ranking-first-row"
                          : undefined
                      }
                    >
                      <td className="ranking-place">
                        {value === null ? "-" : rank}
                      </td>
                      <th scope="row">
                        <button 
                        type="button"
                        className="ranking-player ranking-player-button"
                        onClick={() => setSelectedPlayer(player)} 
                        aria-label={`${t.viewPlayerDetails}: ${player.firstname} ${player.lastname}`}
                        >
                          {teamLogos [player.team] && ( 
                            <img 
                            src={teamLogos[player.team]}
                            alt=""
                            loading="lazy"
                            />
                          )}

                          <span className="ranking-player-text"> 
                            <span className="ranking-player-name"> 
                              {player.firstname} {player.lastname}
                              </span> 

                              <span className="ranking-player-team"> 
                                {player.team}</span>
                          </span>

                          <span className="ranking-player-arrow" aria-hidden="true"> 
                            ›
                          </span>
                          </button> 
                          </th>
                      <td className="ranking-position">{player.position}</td>
                      <td
                        className={`ranking-stat-value${value === null ? " ranking-stat-unknown" : ""}`}
                      >
                        {formatValue(value)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="ranking-empty" colSpan={4}>
                      {t.noPlayersFoundMessage}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {pageCount > 1 && (
            <div className="ranking-pagination" ref={paginationRef}>
              <span aria-live="polite">
                {numberFormat.format(start + 1)}–
                {numberFormat.format(start + visiblePlayers.length)} /{" "}
                {numberFormat.format(filteredPlayers.length)}
              </span>
              <div className="ranking-pagination-controls">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => goToPage(currentPage - 1)}
                >
                  {t.previous}
                </button>
                <span>
                  {numberFormat.format(currentPage)} /{" "}
                  {numberFormat.format(pageCount)}
                </span>
                <button
                  type="button"
                  disabled={currentPage === pageCount}
                  onClick={() => goToPage(currentPage + 1)}
                >
                  {t.next}
                </button>
              </div>
            </div>
          )}
        </section>
      </section>
      )}
      {selectedPlayer && ( 
        <PlayerDetails 
        selectedPlayer={selectedPlayer}
        language={language}
        onClose={() => setSelectedPlayer(null)}
        />
      )}
    </main>
  );
}
