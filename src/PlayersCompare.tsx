import { useRef, useState } from "react";
import type { Player, Team, PlayerPosition } from "./types";
import { translations, type Language } from "./translations";
import teamLogos from "./teamLogos";
import { getLocale } from "./matchUtils";
interface PlayersCompareProps {
  playerList: Player[];
  teams: Team[];
  language: Language;
}
type PositionFilter = "all" | "GK" | "DEF" | "MID" | "ATT";

const positionGroups: Record<
  Exclude<PositionFilter, "all">,
  PlayerPosition[]
> = {
  GK: ["GK"],
  DEF: ["CB", "LB", "RB", "LWB", "RWB"],
  MID: ["CDM", "CM", "CAM", "LM", "RM"],
  ATT: ["LW", "RW", "CF", "ST"],
};

interface PlayerSelectorProps extends PlayersCompareProps {
  title: string;
  selectedId: string;
  excludedId: string;
  onSelect: (id: string) => void;
}

function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

function PlayerSelector({
  title,
  playerList,
  teams,
  language,
  selectedId,
  excludedId,
  onSelect,
}: PlayerSelectorProps) {
  const t = translations[language];

  const [isOpen, setIsOpen] = useState(false);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [position, setPosition] =
    useState<PositionFilter>("all");
  const [search, setSearch] = useState("");

  const triggerRef = useRef<HTMLButtonElement>(null);

  const selectedPlayer = playerList.find(
    (player) => String(player.id) === selectedId,
  );

  const filteredPlayers = playerList
    .filter((player) => {
      const fullName = normalizeSearch(
        `${player.firstname} ${player.lastname}`,
      );

      return (
        String(player.id) !== excludedId &&
        (selectedTeams.length === 0 || selectedTeams.includes(player.team)) &&
        (position === "all" ||
          positionGroups[position].includes(player.position)) &&
        fullName.includes(normalizeSearch(search))
      );
    })
    .sort((a, b) =>
      `${a.firstname} ${a.lastname}`.localeCompare(
        `${b.firstname} ${b.lastname}`,
        getLocale(language),
        { sensitivity: "base" },
      ),
    );

  function closeSelector() {
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div
      className="compare-player-select"
      onKeyDown={(event) => {
        if (event.key === "Escape" && isOpen) {
          event.preventDefault();
          event.stopPropagation();
          closeSelector();
        }
      }}
    >
      <h2>{title}</h2>

      <button
        ref={triggerRef}
        type="button"
        className="compare-picker-trigger"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span>
          {selectedPlayer
            ? `${selectedPlayer.firstname} ${selectedPlayer.lastname}`
            : t.compareSelectPlayer}
        </span>

        <span aria-hidden="true">
          {isOpen ? "▴" : "▾"}
        </span>
      </button>

      {isOpen && (
        <div className="compare-picker-panel">
          <div className="compare-picker-filters">
            <div> 
              <span>{t.compareSelectTeam}</span>

              <details 
              className="team-multiselect" 
              aria-label={t.compareSelectTeam}
              onKeyDown={(event) => { 
                if (event.key === "Escape" && event.currentTarget.open) { 
                  event.preventDefault(); 
                  event.stopPropagation(); 
                  event.currentTarget.open = false; 
                  event.currentTarget.querySelector("summary")?.focus(); 
                }
              }}
              > 
              <summary> 
                {selectedTeams.length === 0 
                ? t.compareAllTeams 
                : selectedTeams.length === 1 
                ? selectedTeams [0] 
                : t.selectedTeamsCount.replace( 
                  "{count}", 
                  String(selectedTeams.length), 
                )}
                </summary>
                <div className="team-multiselect-options">
                  {[...teams] 
                  .sort ((a, b) =>  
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
                  onClick={() => setSelectedTeams([])}
                  > 
                  {t.showAllTeams}
                  </button>
                </div>
                </details>
            </div>

            <label>
              {t.positionLabel}

              <select
                value={position}
                onChange={(event) =>
                  setPosition(
                    event.target.value as PositionFilter,
                  )
                }
              >
                <option value="all">{t.allPositions}</option>
                <option value="GK">{t.goalkeeperPosition}</option>
                <option value="DEF">{t.defenderPosition}</option>
                <option value="MID">{t.midfielderPosition}</option>
                <option value="ATT">{t.forwardPosition}</option>
              </select>
            </label>
          </div>

          <label className="compare-picker-search">
            {t.searchPlayerLabel}

            <input
              type="search"
              value={search}
              placeholder={t.searchPlayerByName}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </label>

          <p className="compare-picker-count" role="status">
            {filteredPlayers.length}{" "}
            {filteredPlayers.length === 1 ? t.player : t.players}
          </p>

          <div className="compare-picker-list">
            {filteredPlayers.map((player) => (
              <button
                type="button"
                key={player.id}
                className="compare-picker-option"
                aria-pressed={String(player.id) === selectedId}
                onClick={() => {
                  onSelect(String(player.id));
                  setSearch("");
                  closeSelector();
                }}
              >
                {teamLogos[player.team] && (
                  <img
                    src={teamLogos[player.team]}
                    alt=""
                  />
                )}

                <span className="compare-picker-identity">
                  <strong>
                    {player.firstname} {player.lastname}
                  </strong>
                  <small>{player.team}</small>
                </span>

                <span className="compare-picker-position">
                  {player.position}
                </span>
              </button>
            ))}

            {filteredPlayers.length === 0 && (
              <p>{t.noPlayersMatchSearch}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
export default function PlayersCompare({
  playerList,
  teams,
  language,
}: PlayersCompareProps) {
  const t = translations[language];

  const [playerOneId, setPlayerOneId] = useState("");
  const [playerTwoId, setPlayerTwoId] = useState("");

  const playerOne = playerList.find(
    (player) => String(player.id) === playerOneId,
  );

  const playerTwo = playerList.find(
    (player) => String(player.id) === playerTwoId,
  );

  const statisticGroups = [
    {
      id: "general",
      label: t.rankingCategoryGeneral,
      statistics: [
        { label: t.matchesStat, key: "matches" },
        { label: t.minutesStat, key: "minutesPlayed" },
      ],
    },
    {
      id: "attack",
      label: t.playerAttackingSection,
      statistics: [
        { label: t.goalsStat, key: "goals" },
        { label: t.assistsStat, key: "assists" },
      ],
    },
    {
      id: "defense",
      label: t.playerDefendingSection,
      statistics: [
        { label: t.tacklesStat, key: "tackles" },
        { label: t.interceptionsStat, key: "interceptions" },
        { label: t.blocksStat, key: "blocks" },
        { label: t.clearancesStat, key: "clearances" },
        { label: t.duelsWonStat, key: "duelsWon" },
        { label: t.foulsStat, key: "fouls" },
      ],
    },
    {
      id: "keepers",
      label: t.playerGoalkeeperSection,
      statistics: [
        { label: t.savesStat, key: "saves" },
        { label: t.cleanSheetsStat, key: "cleanSheets" },
        { label: t.oneVsOneSavesStat, key: "oneVSOneSaves" },
        { label: t.penaltySavesStat, key: "penaltySaves" },
        { label: t.goalsConcededStat, key: "goalsConceded" },
      ],
    },
  ] as const;

  const showGoalkeeperStats =
    playerOne?.position === "GK" || playerTwo?.position === "GK";

  const visibleGroups = statisticGroups.filter(
    (group) => group.id !== "keepers" || showGoalkeeperStats,
  );

  return (
    <main className="players-compare-page">
      <header className="page-header">
        <h1>⚖️ {t.playersCompareTitle}</h1>
        <p>{t.playersCompareDescription}</p>
      </header>

      <div className="compare-selectors">
        <PlayerSelector
          title={t.comparePlayerOne}
          playerList={playerList}
          teams={teams}
          language={language}
          selectedId={playerOneId}
          excludedId={playerTwoId}
          onSelect={setPlayerOneId}
        />

        <PlayerSelector
          title={t.comparePlayerTwo}
          playerList={playerList}
          teams={teams}
          language={language}
          selectedId={playerTwoId}
          excludedId={playerOneId}
          onSelect={setPlayerTwoId}
        />
      </div>

      {playerOne && playerTwo ? (
        <section className="compare-results">
          <div className="compare-player-names">
            <div className="compare-player-profile">
              {teamLogos[playerOne.team] && (
                <img
                  className="compare-team-logo"
                  src={teamLogos[playerOne.team]}
                  alt={playerOne.team}
                />
              )}

              <h2>
                {playerOne.firstname} {playerOne.lastname}
              </h2>

              <p>
                {playerOne.team} · {playerOne.position}
              </p>
            </div>

            <span className="compare-versus">{t.versusLabel}</span>

            <div className="compare-player-profile">
              {teamLogos[playerTwo.team] && (
                <img
                  className="compare-team-logo"
                  src={teamLogos[playerTwo.team]}
                  alt={playerTwo.team}
                />
              )}

              <h2>
                {playerTwo.firstname} {playerTwo.lastname}
              </h2>

              <p>
                {playerTwo.team} · {playerTwo.position}
              </p>
            </div>
          </div>

          <div className="compare-statistics">
            {visibleGroups.map((group) => (
              <section className="compare-stat-group" key={group.id}>
                <h3 className="compare-stat-group-title">{group.label}</h3>

                {group.statistics.map((stat) => {
                  const valueOne =
                    group.id === "keepers" && playerOne.position !== "GK"
                      ? null
                      : (playerOne[stat.key] ?? null);

                  const valueTwo =
                    group.id === "keepers" && playerTwo.position !== "GK"
                      ? null
                      : (playerTwo[stat.key] ?? null);

                  const maxValue = Math.max(valueOne ?? 0, valueTwo ?? 0, 1);

                  const canCompare = valueOne !== null && valueTwo !== null;

                  const percentageOne = canCompare
                    ? (valueOne / maxValue) * 100
                    : 0;

                  const percentageTwo = canCompare
                    ? (valueTwo / maxValue) * 100
                    : 0;

                  return (
                    <div className="compare-stat-row" key={stat.key}>
                      <div className="compare-stat-header">
                        <span className="compare-value-one">
                          {valueOne ?? "—"}
                        </span>

                        <span className="compare-stat-label">{stat.label}</span>

                        <span className="compare-value-two">
                          {valueTwo ?? "—"}
                        </span>
                      </div>

                      <div className="compare-stat-bars" aria-hidden="true">
                        <div className="compare-bar-track compare-bar-left">
                          <div
                            className="compare-bar-fill compare-fill-one"
                            style={{
                              width: `${percentageOne}%`,
                            }}
                          />
                        </div>

                        <div className="compare-bar-track compare-bar-right">
                          <div
                            className="compare-bar-fill compare-fill-two"
                            style={{
                              width: `${percentageTwo}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </section>
            ))}
          </div>
        </section>
      ) : (
        <div className="compare-empty">
          <p>{t.compareSelectTwoPlayers}</p>
        </div>
      )}
    </main>
  );
}
