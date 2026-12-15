
import { useState } from "react";
import type { Player, Team } from "./types";
import { translations, type Language } from "./translations";
import teamLogos from "./teamLogos";

interface PlayersCompareProps {
  playerList: Player[];
  teams: Team[];
  language: Language;
}

export default function PlayersCompare({
  playerList,
  teams,
  language,
}: PlayersCompareProps) {
  const t = translations[language];

  const [selectedTeam, setSelectedTeam] = useState("all");
  const [playerOneId, setPlayerOneId] = useState("");
  const [playerTwoId, setPlayerTwoId] = useState("");

  const filteredPlayers = playerList
    .filter(
      (player) =>
        selectedTeam === "all" || player.team === selectedTeam,
    )
    .sort((a, b) =>
      `${a.firstname} ${a.lastname}`.localeCompare(
        `${b.firstname} ${b.lastname}`,
      ),
    );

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
    playerOne?.position === "GK" ||
    playerTwo?.position === "GK";

  const visibleGroups = statisticGroups.filter(
    (group) => group.id !== "keepers" || showGoalkeeperStats,
  );

  return (
    <main className="players-compare-page">
      <header className="page-header">
        <h1>⚖️ {t.playersCompareTitle}</h1>
        <p>{t.playersCompareDescription}</p>
      </header>

      <section className="compare-filters">
        <label>
          {t.compareSelectTeam}
          <select
            value={selectedTeam}
            onChange={(event) => {
              setSelectedTeam(event.target.value);
              setPlayerOneId("");
              setPlayerTwoId("");
            }}
          >
            <option value="all">{t.compareAllTeams}</option>

            {teams
              .slice()
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((team) => (
                <option key={team.id} value={team.name}>
                  {team.name}
                </option>
              ))}
          </select>
        </label>
      </section>

      <div className="compare-selectors">
        <div className="compare-player-select">
          <h2>{t.comparePlayerOne}</h2>

          <select
            aria-label={t.comparePlayerOne}
            value={playerOneId}
            onChange={(event) =>
              setPlayerOneId(event.target.value)
            }
          >
            <option value="">
              {t.compareSelectPlayer}
            </option>

            {filteredPlayers
              .filter(
                (player) => String(player.id) !== playerTwoId,
              )
              .map((player) => (
                <option
                  key={player.id}
                  value={String(player.id)}
                >
                  {player.firstname} {player.lastname} -{" "}
                  {player.position} - {player.team}
                </option>
              ))}
          </select>
        </div>

        <div className="compare-player-select">
          <h2>{t.comparePlayerTwo}</h2>

          <select
            aria-label={t.comparePlayerTwo}
            value={playerTwoId}
            onChange={(event) =>
              setPlayerTwoId(event.target.value)
            }
          >
            <option value="">
              {t.compareSelectPlayer}
            </option>

            {filteredPlayers
              .filter(
                (player) => String(player.id) !== playerOneId,
              )
              .map((player) => (
                <option
                  key={player.id}
                  value={String(player.id)}
                >
                  {player.firstname} {player.lastname} -{" "}
                  {player.position} - {player.team}
                </option>
              ))}
          </select>
        </div>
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

            <span className="compare-versus">VS</span>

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
              <section
                className="compare-stat-group"
                key={group.id}
              >
                <h3 className="compare-stat-group-title">
                  {group.label}
                </h3>

                {group.statistics.map((stat) => {
                  const valueOne =
                    group.id === "keepers" &&
                    playerOne.position !== "GK"
                      ? null
                      : playerOne[stat.key] ?? null;

                  const valueTwo =
                    group.id === "keepers" &&
                    playerTwo.position !== "GK"
                      ? null
                      : playerTwo[stat.key] ?? null;

                  const maxValue = Math.max(
                    valueOne ?? 0,
                    valueTwo ?? 0,
                    1,
                  );

                  const canCompare =
                    valueOne !== null && valueTwo !== null;

                  const percentageOne = canCompare
                    ? (valueOne / maxValue) * 100
                    : 0;

                  const percentageTwo = canCompare
                    ? (valueTwo / maxValue) * 100
                    : 0;

                  return (
                    <div
                      className="compare-stat-row"
                      key={stat.key}
                    >
                      <div className="compare-stat-header">
                        <span className="compare-value-one">
                          {valueOne ?? "—"}
                        </span>

                        <span className="compare-stat-label">
                          {stat.label}
                        </span>

                        <span className="compare-value-two">
                          {valueTwo ?? "—"}
                        </span>
                      </div>

                      <div
                        className="compare-stat-bars"
                        aria-hidden="true"
                      >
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
