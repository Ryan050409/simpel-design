import { useMemo, useState } from "react";
import { translations, type Language } from "./translations";
import type { Player, Team } from "./types";
import teamLogos from "./teamLogos";
type PlayersRankingPageProps = {
  playerList: Player[];
  teams: Team[];
  language: Language;
};

type RankingCategory = "general" | "attack" | "defense" | "keepers";
type RankingTranslationKey = keyof typeof translations.nl;
const positionGroups: Record<string, string[]> = {
  GK: ["GK"],
  DEF: ["CB", "LB", "RB", "LWB", "RWB"],
  MID: ["CDM", "CM", "CAM", "LM", "RM"],
  ATT: ["LW", "RW", "CF", "ST"],
};

const categories: {
  id: RankingCategory;
  labelKey: RankingTranslationKey;
}[] = [
  { id: "general", labelKey: "rankingCategoryGeneral" },
  { id: "attack", labelKey: "playerAttackingSection" },
  { id: "defense", labelKey: "playerDefendingSection" },
  { id: "keepers", labelKey: "playerGoalkeeperSection" },
];

const rankingOptions: Record<
  RankingCategory,
  {
    key: keyof Player;
    labelKey: RankingTranslationKey;
    suffixKey?: RankingTranslationKey;
  }[]
> = {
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
export default function PlayersRankingPage({
  playerList,
  teams,
  language,
}: PlayersRankingPageProps) {
  const t = translations[language];
  const [category, setCategory] = useState<RankingCategory>("general");
  const [statistic, setStatistic] = useState<keyof Player>("matches");
  const [selectedTeam, setSelectedTeam] = useState("all");
  const [selectedPosition, setSelectedPosition] = useState("all");
  const [search, setSearch] = useState("");

  const availableOptions = rankingOptions[category];

  const activeStatistic = availableOptions.some(
    (option) => option.key === statistic,
  )
    ? statistic
    : availableOptions[0].key;

  const activeOption =
    availableOptions.find((option) => option.key === activeStatistic) ??
    availableOptions[0];

  const rankedPlayers = useMemo(() => {
    const eligiblePlayers = playerList
      .filter((player) => {
        const matchesCategory =
          category !== "keepers" || player.position === "GK";

        const matchesTeam =
          selectedTeam === "all" || player.team === selectedTeam;

        const matchesPosition =
          selectedPosition === "all" ||
          positionGroups[selectedPosition]?.includes(player.position);

        return matchesCategory && matchesTeam && matchesPosition;
      })
      .map((player) => {
        const rawValue = player[activeStatistic];

        return {
          player,
          value:
            typeof rawValue === "number" && Number.isFinite(rawValue)
              ? rawValue
              : null,
        };
      })
      .sort((a, b) => {
        if (a.value === null && b.value === null) {
          return a.player.id - b.player.id;
        }

        if (a.value === null) return 1;
        if (b.value === null) return -1;

        return b.value - a.value || a.player.id - b.player.id;
      });

    let rank = 0;

    return eligiblePlayers
      .map((entry, index) => {
        if (entry.value === null) {
          return { ...entry, rank: null };
        }

        if (index === 0 || entry.value !== eligiblePlayers[index - 1].value) {
          rank = index + 1;
        }

        return { ...entry, rank };
      })
      .filter(({ player }) => {
        const fullName = `${player.firstname} ${player.lastname}`;

        return fullName.toLowerCase().includes(search.trim().toLowerCase());
      });
  }, [
    playerList,
    activeStatistic,
    category,
    selectedTeam,
    selectedPosition,
    search,
  ]);
  const topPlayers = rankedPlayers
    .filter(({ value }) => value !== null && value > 0)
    .slice(0, 3);

  const podiumPlayers =
    topPlayers.length === 3
      ? [topPlayers[1], topPlayers[0], topPlayers[2]]
      : topPlayers;
  return (
    <main className="players-ranking-page">
      <header className="players-ranking-header">
        <h1>{t.playersRankingTitle}</h1>
        <p>{t.playersRankingDescription}</p>
      </header>

      <div className="ranking-categories" role="tablist">
        {categories.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={category === item.id}
            className={category === item.id ? "active" : ""}
            onClick={() => {
              setCategory(item.id);
              setStatistic(rankingOptions[item.id][0].key);
              setSelectedPosition("all");
            }}
          >
            {t[item.labelKey]}
          </button>
        ))}
      </div>

      <section className="ranking-filters">
        <label>
          {t.rankingStatisticLabel}
          <select
            value={activeStatistic}
            onChange={(event) =>
              setStatistic(event.target.value as keyof Player)
            }
          >
            {availableOptions.map((option) => (
              <option key={option.key} value={option.key}>
                {t[option.labelKey]}
              </option>
            ))}
          </select>
        </label>

        <label>
          {t.rankingClubLabel}
          <select
            value={selectedTeam}
            onChange={(event) => setSelectedTeam(event.target.value)}
          >
            <option value="all">{t.allTeams}</option>
            {teams.map((team) => (
              <option key={team.id} value={team.name}>
                {team.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          {t.positionLabel}
          <select
            value={category === "keepers" ? "GK" : selectedPosition}
            disabled={category === "keepers"}
            onChange={(event) => setSelectedPosition(event.target.value)}
          >
            <option value="all">{t.allPositions}</option>
            <option value="GK">{t.goalkeeperPosition}</option>
            <option value="DEF">{t.defenderPosition}</option>
            <option value="MID">{t.midfielderPosition}</option>
            <option value="ATT">{t.forwardPosition}</option>
          </select>
        </label>

        <label>
          {t.searchPlayerLabel}
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t.searchPlayerPlaceholderPage}
          />
        </label>
      </section>
      {podiumPlayers.length > 0 && !search.trim() && (
        <section
          className="ranking-podium"
          aria-label={t[activeOption.labelKey]}
        >
          {podiumPlayers.map(({ player, rank, value }) => (
            <article
              key={player.id}
              className={`ranking-podium-card rank-${rank}`}
            >
              <span className="ranking-podium-position">#{rank}</span>
              {teamLogos[player.team] && (
                <img
                  className="ranking-podium-logo"
                  src={teamLogos[player.team]}
                  alt={player.team}
                />
              )}

              <h3>
                {player.firstname} {player.lastname}
              </h3>

              <p>{player.team}</p>

              <strong className="ranking-podium-value">{value}</strong>

              <span className="ranking-podium-stat">
                {t[activeOption.labelKey]}
              </span>
            </article>
          ))}
        </section>
      )}
      <section className="ranking-table-section">
        <h2>{t[activeOption.labelKey]}</h2>

        <div className="ranking-table-wrapper">
          <table className="ranking-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">{t.player}</th>
                <th scope="col">{t.rankingClubLabel}</th>
                <th scope="col">{t.positionLabel}</th>
                <th scope="col">{t[activeOption.labelKey]}</th>
              </tr>
            </thead>

            <tbody>
              {rankedPlayers.length > 1 ? (
                rankedPlayers.map(({ player, rank, value }) => {
                  return (
                    <tr key={player.id}>
                      <td>{rank ?? "-"}</td>
                      <td>
                        {player.firstname} {player.lastname}
                      </td>
                      <td>
                        <div className="ranking-team">
                          {teamLogos[player.team] && (
                            <img
                              src={teamLogos[player.team]}
                              alt=""
                              loading="lazy"
                            />
                          )}

                          <span>{player.team}</span>
                        </div>
                      </td>
                      <td>{player.position}</td>
                      <td className="ranking-stat-value">
                        {value ?? "—"}
                        {value !== null && activeOption.suffixKey
                          ? t[activeOption.suffixKey]
                          : ""}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5}>{t.noPlayersFoundMessage}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
