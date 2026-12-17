import type { Match, Team } from "./types";
import { translations, type Language } from "./translations";
import { Link } from "react-router-dom";
import {  createStandings, hasValidScore } from "./matchUtils";
import teamLogos  from "./teamLogos";
import { useState } from "react" 
type StandingsPageProps = {
  teams: Team[];
  matches: Match[];
  team: string;
  language: Language;
};

export default function StandingsPage({
  teams,
  matches,
  team,
  language,
}: StandingsPageProps) {
  const t = translations[language];

  const [selectedMatchDay, setSelectedMatchDay] = useState("");

  const availableMatchDays = Array.from( 
    new Set( 
      matches
      .filter(hasValidScore)
      .map((match) => match.matchday)
      .filter((day) => Number.isInteger(day) && day > 0),
    ),
  ).sort((a, b) => a - b);

  const matchdayLimit = availableMatchDays.find( 
    (day) => String(day) === selectedMatchDay,
  );

  const filteredMatches = 
  matchdayLimit === undefined
  ? matches 
  : matches.filter( 
    (match) => 
      Number.isInteger(match.matchday) &&
      match.matchday > 0 && 
      match.matchday <= matchdayLimit,
  ); 
  const standings = createStandings(teams,filteredMatches);
  const matchdayOptions = [ 
    ...availableMatchDays.map(String), 
    "",
  ]; 

  const currentMatchdayIndex = matchdayOptions.indexOf( 
    matchdayLimit === undefined ? "" : String(matchdayLimit),
  ); 

  function changeMatchday(direction: -1 | 1) { 
    const nextIndex = currentMatchdayIndex + direction; 
    const nextMatchday = matchdayOptions[nextIndex];

    if (nextMatchday !== undefined) { 
      setSelectedMatchDay(nextMatchday); 
    }
  }
  const countedMatches =
    standings.reduce((total, club) => total + club.played, 0) / 2;

  const totalGoals = standings.reduce(
    (total, club) => total + club.goalsFor,
    0,
  );

  const favoriteStanding = standings.find((club) => club.name === team);

  const podium = standings.slice(0, 3);

  return (
    <main className="standings-page">
      <header className="standings-header">
        <div>
          <h1>🏆 {t.standingsTitle}</h1>
          <p>{t.standingsSubtitle}</p>
        </div>

        <div className="standings-matchday-filter"> 
          <label htmlFor="standings-matchday"> 
            {t.matchdayLabel}
          </label>

          <div className="standings-matchday-controls"> 
            <button 
            type="button"
            onClick={() => changeMatchday(-1)}
            disabled={currentMatchdayIndex === 0}
            aria-label={t.previous}
            title={t.previous}
            > 
            <span aria-hidden="true">‹</span>
            </button>

          <select 
          id="standings-matchday"
          value={matchdayLimit ?? ""}
          onChange={(event) => setSelectedMatchDay(event.target.value)}
          > 
          {availableMatchDays.map((day) => ( 
            <option key={day} value={day}> 
            {t.matchdayLabel} {day} 
            </option>
          ))}
          <option value="">{t.allMatchdays}</option>
          </select>

          <button 
          type="button"
          onClick={() => changeMatchday(1)}
          disabled={currentMatchdayIndex === matchdayOptions.length -1}
          aria-label={t.next}
          title={t.next}
          > 
          <span aria-hidden="true">›</span>
          </button>
        </div>
        </div>
      </header>

      <section className="standings-favorite-card">
        <div className="standings-favorite-info">
          <span className="standings-eyebrow">{t.standingsFavorite}</span>
          <div className="standings-favorite-name">
            {teamLogos[team] && (
              <img
                src={teamLogos[team]}
                alt=""
                className="standings-featured-logo"
              />
            )}
            <h2>{team}</h2>
            <span className="standings-star" aria-hidden="true">
              ★
            </span>
          </div>
        </div>

        <div className="standings-favorite-numbers">
          <div>
            <span>{t.standingsPosition}</span>
            <strong>
              {favoriteStanding
                ? `#${standings.findIndex((club) => club.name === team) + 1}`
                : "—"}
            </strong>
          </div>
          <div>
            <span>{t.standingsDifference}</span>
            <strong>
              {favoriteStanding
                ? `${favoriteStanding.goalDifference > 0 ? "+" : ""}${favoriteStanding.goalDifference}`
                : "—"}
            </strong>
          </div>
          <div>
            <span>{t.standingsPoints}</span>
            <strong>{favoriteStanding?.points ?? "—"}</strong>
          </div>
        </div>
      </section>

      {countedMatches === 0 && <p role="status">{t.standingsEmpty}</p>}

      <section
        className="standings-stats"
        aria-label={t.standingsStatsAriaLabel}
      >
        <article className="standings-stat-card">
          <span className="standings-stat-icon" aria-hidden="true">
            ⚽
          </span>
          <span className="standings-stat-label">{t.standingsMatchesLabel}</span>
          <strong>{countedMatches}</strong>
        </article>

        <article className="standings-stat-card">
          <span className="standings-stat-icon" aria-hidden="true">
            🥅
          </span>
          <span className="standings-stat-label">{t.standingsGoalsLabel}</span>
          <strong>{totalGoals}</strong>
        </article>

        <article className="standings-stat-card">
          <span className="standings-stat-icon" aria-hidden="true">
            🛡️
          </span>
          <span className="standings-stat-label">{t.standingsClubsLabel}</span>
          <strong>{teams.length}</strong>
        </article>
      </section>

      {countedMatches > 0 && (
        <section className="standings-podium-section">
          <div className="standings-section-heading">
            <div>
              <h2>🏆 {t.standingsTitle}</h2>
              <p>{t.standingsSubtitle}</p>
            </div>
          </div>

          <div className="standings-podium">
            {podium.map((club, index) => (
              <Link
                key={club.id}
                to={`/competitie/clubs/${club.id}`}
                state={{ fromStandings: true}}
                className={`standings-podium-card standings-podium-${index + 1}`}
              >
                <span className="standings-podium-rank">{index + 1}</span>

                {teamLogos[club.name] && (
                  <img
                    src={teamLogos[club.name]}
                    alt=""
                    className="standings-podium-logo"
                  />
                )}

                <strong className="standings-podium-name">{club.name}</strong>

                <span className="standings-podium-points">
                  {club.points} {t.standingsPoints}
                </span>

                <span className="standings-podium-played">
                  {club.played} {t.standingsPlayed}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="standings-table-wrapper">
        <table className="standings-table">
          <thead>
            <tr>
              <th scope="col">{t.standingsPosition}</th>
              <th scope="col" className="standings-club-heading">
                {t.standingsClub}
              </th>
              <th scope="col">{t.standingsPlayed}</th>
              <th className="standings-mobile-hide" scope="col">
                {t.standingsWon}
              </th>
              <th className="standings-mobile-hide" scope="col">
                {t.standingsDrawn}
              </th>
              <th className="standings-mobile-hide" scope="col">
                {t.standingsLost}
              </th>
              <th className="standings-mobile-hide" scope="col">
                {t.standingsGoalsFor}
              </th>
              <th className="standings-mobile-hide" scope="col">
                {t.standingsGoalsAgainst}
              </th>
              <th scope="col">{t.standingsDifference}</th>
              <th scope="col">{t.standingsPoints}</th>
            </tr>
          </thead>

          <tbody>
            {standings.map((club, index) => {
              const isFavorite = club.name === team;

              return (
                <tr
                  key={club.id}
                  className={isFavorite ? "standings-row-favorite" : undefined}
                >
                  <td>{index + 1}</td>
                  <th scope="row" className="standings-club-name"> 
                    <Link 
                    to={`/competitie/clubs/${club.id}`}
                    state={{ fromStandings: true }}
                    className="standings-club-link"
                    > 
                    {teamLogos[club.name] && ( 
                      <img 
                      src={teamLogos[club.name]}
                      alt=""
                      className="standings-team-logo"
                      />
                    )}

                    {isFavorite && ( 
                      <span 
                      className="standings-star"
                      title={t.standingsFavorite}
                      aria-label={t.standingsFavorite}
                      role="img"
                      >
                        ★
                        </span>
                    )}

                    <span>{club.name}</span>
                    </Link>
                  </th>

                  <td>{club.played}</td>
                  <td className="standings-mobile-hide">{club.won}</td>
                  <td className="standings-mobile-hide">{club.drawn}</td>
                  <td className="standings-mobile-hide">{club.lost}</td>
                  <td className="standings-mobile-hide">{club.goalsFor}</td>
                  <td className="standings-mobile-hide">{club.goalsAgainst}</td>
                  <td>
                    {club.goalDifference > 0 ? "+" : ""}
                    {club.goalDifference}
                  </td>
                  <td className="standings-points">{club.points}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="standings-footnote">{t.standingsNote}</p>
    </main>
  );
}
