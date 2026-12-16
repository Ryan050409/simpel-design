import { useMemo, useRef, useState } from "react";
import { translations, type Language } from "./translations";
import type { Player, PlayerPosition, Team } from "./types";
import teamLogos from "./teamLogos";
import {getLocale} from "./matchUtils";
type PlayersRankingPageProps = {
  playerList: Player[];
  teams: Team[];
  language: Language;
};

type RankingCategory = "general" | "attack" | "defense" | "keepers";
type RankingTranslationKey = keyof typeof translations.nl;
type RankingStatistic = Exclude<
  keyof Player,
  "id" | "firstname" | "lastname" | "team" | "position" | "number"
>;
type PositionFilter = "all" | "GK" | "DEF" | "MID" | "ATT";
type RankingOption = {
  key: RankingStatistic;
  labelKey: RankingTranslationKey;
  suffixKey?: RankingTranslationKey;
};

const PAGE_SIZE = 25;

const positionGroups: Record<
  Exclude<PositionFilter, "all">,
  PlayerPosition[]
> = {
  GK: ["GK"],
  DEF: ["CB", "LB", "RB", "LWB", "RWB"],
  MID: ["CDM", "CM", "CAM", "LM", "RM"],
  ATT: ["LW", "RW", "CF", "ST"],
};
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
  position: PositionFilter,
  locale: string,
) {
  const collator = new Intl.Collator(locale, { sensitivity: "base" });

  return playerList
    .filter(
      (player) =>
        (category !== "keepers" || player.position === "GK") &&
        (selectedTeams.length === 0 || selectedTeams.includes(player.team)) &&
        (position === "all" ||
          positionGroups[position].includes(player.position)),
    )
    .map((player) => {
      const rawValue = player[statistic];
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
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export default function PlayersRankingPage({
  playerList,
  teams,
  language,
}: PlayersRankingPageProps) {
  const t = translations[language];
  const locale = getLocale(language);
  const [category, setCategory] = useState<RankingCategory>("attack");
  const [statistic, setStatistic] = useState<RankingStatistic>("goals");
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [teamSearch, setTeamSearch] = useState("");
  const clubFilterRef = useRef<HTMLDetailsElement>(null);
  const [selectedPosition, setSelectedPosition] =
    useState<PositionFilter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const leaderRef = useRef<HTMLDivElement>(null);

  const availableOptions = rankingOptions[category];
  const activeOption =
    availableOptions.find((option) => option.key === statistic) ??
    availableOptions[0];
  const activeStatistic = activeOption.key;
  const effectivePosition = category === "keepers" ? "GK" : selectedPosition;
  const rankedPlayers = useMemo(
    () =>
      buildRanking(
        playerList,
        activeStatistic,
        category,
        selectedTeams,
        effectivePosition,
        locale,
      ),
    [
      playerList,
      activeStatistic,
      category,
      selectedTeams,
      effectivePosition,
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
  const podium = rankedPlayers 
  .filter(({ value }) => value !== null && value > 0)
  .slice(0, 3)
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
      headingRef.current?.focus({ preventScroll: true });
      (leaderRef.current ?? headingRef.current)?.scrollIntoView({
        block: "start",
      });
    });
  }

  return (
    <main className="players-ranking-page">
      <header className="players-ranking-header">
        <h1>{t.playersRankingTitle}</h1>
        <p>{t.playersRankingDescription}</p>
      </header>

      <section className="ranking-panel">
        <div
          className="ranking-categories"
          role="group"
          aria-label={t.playersRankingTitle}
        >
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
                setSelectedPosition("all");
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
        <div className="ranking-filters">
          <div className="ranking-club-filter">
            <span id="ranking-club-label" className="ranking-filter-label">
              {t.rankingClubLabel}
            </span>
            <details
              ref={clubFilterRef}
              className="ranking-club-details"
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
                <span className="ranking-chevron" aria-hidden="true" />
              </summary>
              <div className="ranking-club-dropdown">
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
            <label className="ranking-field">
              {t.positionLabel}
              <select
                value={selectedPosition}
                onChange={(event) => {
                  setSelectedPosition(event.target.value as PositionFilter);
                  setPage(1);
                }}
              >
                <option value="all">{t.allPositions}</option>
                <option value="GK">{t.goalkeeperPosition}</option>
                <option value="DEF">{t.defenderPosition}</option>
                <option value="MID">{t.midfielderPosition}</option>
                <option value="ATT">{t.forwardPosition}</option>
              </select>
            </label>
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

        {podium.length > 0 && ( 
          <div 
          className="standings-podium ranking-podium"
          ref={leaderRef}
          > 
          {podium.map(({ player, rank, value}) => ( 
            <article 
            key={player.id}
            className={`standings-podium-card standings-podium-${rank}`}
            > 
            <span className="standings-podium-rank"> 
              {rank} 
              </span>

              {teamLogos[player.team] && ( 
                <img 
                src={teamLogos[player.team]}
                alt=""
                className="standings-podium-logo"
                />
              )}

              <div className="ranking-podium-player">
                <strong className="standings-podium-name"> 
                  {player.firstname} {player.lastname}
                </strong>

                <span className="standings-podium-played"> 
                  {player.team}
                </span>

                <span className="standings-podium-played"> 
                  {player.position}
                </span>
              </div>

              <div className="ranking-podium-stat"> 
                <strong className="standings-podium-points"> 
                  {formatValue(value)}
                </strong>

                <span className="standings-podium-played"> 
                  {t[activeOption.labelKey]}
                </span>
              </div>
            </article>
          ))}
            </div>
        )}

        <section
          className="ranking-table-section"
          aria-labelledby="ranking-heading"
        >
          <div className="ranking-table-heading">
            <h2 id="ranking-heading" ref={headingRef} tabIndex={-1}>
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
                        <div className="ranking-player">
                          {teamLogos[player.team] && (
                            <img
                              src={teamLogos[player.team]}
                              alt=""
                              loading="lazy"
                            />
                          )}
                          <div className="ranking-player-text">
                            <span className="ranking-player-name">
                              {player.firstname} {player.lastname}
                            </span>
                            <span className="ranking-player-team">
                              {player.team}
                            </span>
                          </div>
                        </div>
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
            <div className="ranking-pagination">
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
    </main>
  );
}
