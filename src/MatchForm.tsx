import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { Match, Team } from "./types.ts";
import { translations, type Language } from "./translations.ts";
import { createMatchRequest, updateMatchRequest } from "./api.ts";

type MatchFormProps = {
  editingMatch?: Match | null;
  setEditingMatch: Dispatch<SetStateAction<Match | null>>;
  setMatches: Dispatch<SetStateAction<Match[]>>;
  closeModal: () => void;
  teams: Team[];
  language: Language;
};

function MatchForm({
  editingMatch,
  setEditingMatch,
  setMatches,
  closeModal,
  teams,
  language,
}: MatchFormProps) {
  const t = translations[language];
  const [home, setHome] = useState(editingMatch?.home ?? "");
  const [away, setAway] = useState(editingMatch?.away ?? "");

  const [homeGoals, setHomeGoals] = useState(
    editingMatch?.homeGoals?.toString() ?? "",
  );

  const [awayGoals, setAwayGoals] = useState(
    editingMatch?.awayGoals?.toString() ?? "",
  );

  const [matchday, setMatchday] = useState(
    editingMatch?.matchday?.toString() ?? "",
  );

  const [date, setDate] = useState(
    editingMatch?.date.slice(0, 10) ?? new Date().toLocaleDateString("sv-SE"),
  );

  const [warning, setWarning] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function saveMatch() {
    if (isSaving) return;

    setWarning("");

    const homeTeam = home.trim();
    const awayTeam = away.trim();

    const parsedHomeGoals = homeGoals.trim() === "" ? null : Number(homeGoals);

    const parsedAwayGoals = awayGoals.trim() === "" ? null : Number(awayGoals);

    const parsedMatchday = Number(matchday);

    if (!homeTeam || !awayTeam || !matchday.trim() || !date) {
      setWarning(t.matchRequiredFields);
      return;
    }

    if (homeTeam.toLowerCase() === awayTeam.toLowerCase()) {
      setWarning(t.matchSameTeamError);
      return;
    }

    if ((parsedHomeGoals === null) !== (parsedAwayGoals === null)) {
      setWarning(t.matchIncompleteScoreError);
      return;
    }

    const isValidGoalCount = (value: number | null) =>
      value === null ||
      (Number.isInteger(value) && value >= 0 && value <= 2147483647);

    if (
      !isValidGoalCount(parsedHomeGoals) ||
      !isValidGoalCount(parsedAwayGoals)
    ) {
      setWarning(t.matchInvalidGoalsError);
      return;
    }

    if (
      !Number.isInteger(parsedMatchday) ||
      parsedMatchday < 1 ||
      parsedMatchday > 34
    ) {
      setWarning(t.matchInvalidMatchdayError);
      return;
    }

    const matchDate = editingMatch
      ? `${date}${editingMatch.date.slice(10)}`
      : date;

    const matchData: Omit<Match, "id"> = {
      home: homeTeam,
      away: awayTeam,
      homeGoals: parsedHomeGoals,
      awayGoals: parsedAwayGoals,
      matchday: parsedMatchday,
      date: matchDate,
      venue: editingMatch?.venue ?? null,
      city: editingMatch?.city ?? null,
      attendance: editingMatch?.attendance ?? null,
      homeLineup: editingMatch?.homeLineup ?? null,
      awayLineup: editingMatch?.awayLineup ?? null,
    };

    setIsSaving(true);

    try {
      let savedMatch: Match;

      if (editingMatch) {
        await updateMatchRequest(editingMatch.id, matchData);

        savedMatch = {
          ...editingMatch,
          ...matchData,
        };
      } else {
        savedMatch = await createMatchRequest(matchData);
      }

      setMatches((currentMatches) => {
        const updatedMatches = editingMatch
          ? currentMatches.map((match) =>
              match.id === savedMatch.id ? savedMatch : match,
            )
          : [...currentMatches, savedMatch];

        return updatedMatches.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        );
      });

      setEditingMatch(null);
      closeModal();
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message === "matchDuplicate" ||
          error.message === "matchRoundOccupied")
      ) {
        setWarning(t[error.message]);
      } else {
        setWarning(t.matchSaveError);
      }
    } finally {
      setIsSaving(false);
    }
  }
  return (
    <div className="modal-overlay">
      <div className="modal">
        <button
          className="modal-close"
          type="button"
          aria-label={t.closeDialog}
          onClick={closeModal}
        >
          ×
        </button>

        <h2 className="h2-player">
          {editingMatch ? t.matchFormEditTitle : t.matchFormAddTitle}
        </h2>

        {warning && (
          <p className="warning" role="alert">
            {warning}
          </p>
        )}

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="match-home">{t.matchHomeTeam}</label>
            <select
              id="match-home"
              value={home}
              onChange={(e) => setHome(e.target.value)}
            >
              <option value="">{t.matchChooseHomeTeam}</option>
              {teams.map((team) => (
                <option key={team.id} value={team.name}>
                  {team.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="match-away">{t.matchAwayTeam}</label>
            <select
              id="match-away"
              value={away}
              onChange={(e) => setAway(e.target.value)}
            >
              <option value="">{t.matchChooseAwayTeam}</option>
              {teams.map((team) => (
                <option key={team.id} value={team.name}>
                  {team.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="match-home-goals">{t.matchHomeGoals}</label>
            <input
              id="match-home-goals"
              type="number"
              min="0"
              value={homeGoals}
              onChange={(e) => setHomeGoals(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="match-away-goals">{t.matchAwayGoals}</label>
            <input
              id="match-away-goals"
              type="number"
              min="0"
              value={awayGoals}
              onChange={(e) => setAwayGoals(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="match-matchday">{t.matchdayLabel}</label>
            <input
              id="match-matchday"
              type="number"
              min="1"
              max="34"
              value={matchday}
              onChange={(e) => setMatchday(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="match-date">{t.matchDate}</label>
            <input
              id="match-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>

        <button
          type="button"
          className="save-player-button"
          onClick={saveMatch}
          disabled={isSaving}
          aria-busy={isSaving}
        >
          {isSaving ? t.matchSaving : editingMatch ? t.save : t.matchSave}
        </button>
      </div>
    </div>
  );
}

export default MatchForm;
