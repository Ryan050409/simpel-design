import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { Player, Team, PlayerPosition } from "./types.ts";
import { translations, type Language } from "./translations.ts";

type PlayerFormProps = {
  editingPlayer?: Player | null;
  setEditingPlayer?: Dispatch<SetStateAction<Player | null>>;
  onSave: (player: Omit<Player, "id">) => Promise<void>;
  closeModal: () => void;
  teams: Team[];
  language: Language;
};

function PlayerForm({
  editingPlayer,
  setEditingPlayer,
  onSave,
  closeModal,
  teams,
  language,
}: PlayerFormProps) {
  const t = translations[language];
  const [formStep, setFormStep] = useState(1);

  const [newPlayerFirstName, setNewPlayerFirstName] = useState(
    editingPlayer?.firstname ?? "",
  );

  const [newPlayerLastName, setNewPlayerLastName] = useState(
    editingPlayer?.lastname ?? "",
  );

  const [newPlayerTeam, setNewPlayerTeam] = useState(editingPlayer?.team ?? "");

  const [newPlayerPosition, setNewPlayerPosition] = useState(
    editingPlayer?.position ?? "",
  );

  const [newPlayerNumber, setNewPlayerNumber] = useState(
    editingPlayer?.number?.toString() ?? "",
  );

  const [newPlayerGoals, setNewPlayerGoals] = useState(
    editingPlayer?.goals?.toString() ?? "",
  );

  const [newPlayerAssists, setNewPlayerAssists] = useState(
    editingPlayer?.assists?.toString() ?? "",
  );

  const [newPlayerMatches, setNewPlayerMatches] = useState(
    editingPlayer?.matches?.toString() ?? "",
  );

  const [newPlayerMinutesPlayed, setNewPlayerMinutesPlayed] = useState(
    editingPlayer?.minutesPlayed?.toString() ?? "",
  );

  const [newPlayerTackle, setNewPlayerTackle] = useState(
    editingPlayer?.tackles?.toString() ?? "",
  );

  const [newPlayerInterceptions, setNewPlayerInterceptions] = useState(
    editingPlayer?.interceptions?.toString() ?? "",
  );

  const [newPlayerBlocks, setNewPlayerBlocks] = useState(
    editingPlayer?.blocks?.toString() ?? "",
  );

  const [newPlayerClearances, setNewPlayerClearances] = useState(
    editingPlayer?.clearances?.toString() ?? "",
  );

  const [newPlayerDuelsWon, setNewPlayerDuelsWon] = useState(
    editingPlayer?.duelsWon?.toString() ?? "",
  );

  const [newPlayerFouls, setNewPlayerFouls] = useState(
    editingPlayer?.fouls?.toString() ?? "",
  );

  const [newPlayerCleanSheets, setNewPlayerCleanSheets] = useState(
    editingPlayer?.cleanSheets?.toString() ?? "",
  );

  const [newPlayerSaves, setNewPlayerSaves] = useState(
    editingPlayer?.saves?.toString() ?? "",
  );

  const [newPlayerOneVsOneSaves, setNewPlayerOneVsOneSaves] = useState(
    editingPlayer?.oneVSOneSaves?.toString() ?? "",
  );

  const [newPlayerPenaltySaves, setNewPlayerPenaltySaves] = useState(
    editingPlayer?.penaltySaves?.toString() ?? "",
  );

  const [newPlayerGoalsConceded, setNewPlayerGoalsConceded] = useState(
    editingPlayer?.goalsConceded?.toString() ?? "",
  );

  const [warning, setWarning] = useState("");

  const [isSaving, setIsSaving] = useState(false);

  function goToNextStep() {
    if (
      newPlayerFirstName.trim() === "" ||
      newPlayerLastName.trim() === "" ||
      newPlayerNumber.trim() === "" ||
      newPlayerPosition.trim() === ""
    ) {
      setWarning(t.playerRequiredBasicFields);
      return;
    }

    setWarning("");
    setFormStep(2);
  }

  async function savePlayer() {
    if (isSaving) return;

    setWarning("");

    if (
      !newPlayerFirstName.trim() ||
      !newPlayerLastName.trim() ||
      !newPlayerTeam.trim() ||
      !newPlayerPosition.trim() ||
      !newPlayerNumber.trim()
    ) {
      setWarning(t.playerRequiredFields);
      return;
    }

    const numericValues = [
      newPlayerNumber,
      newPlayerGoals,
      newPlayerAssists,
      newPlayerMatches,
      newPlayerMinutesPlayed,
      newPlayerTackle,
      newPlayerInterceptions,
      newPlayerBlocks,
      newPlayerClearances,
      newPlayerDuelsWon,
      newPlayerFouls,
      newPlayerCleanSheets,
      newPlayerSaves,
      newPlayerOneVsOneSaves,
      newPlayerPenaltySaves,
      newPlayerGoalsConceded,
    ];

    const hasInvalidNumbers = numericValues.some((value) => {
      if (value.trim() === "") return false;

      const number = Number(value);

      return !Number.isInteger(number) || number < 0 || number > 2147483647;
    });

    if (hasInvalidNumbers) {
      setWarning(t.playerInvalidNumbers);
      return;
    }

    const parseOptionalNumber = (value: string): number | null =>
      value.trim() === "" ? null : Number(value);

    const newPlayer: Omit<Player, "id"> = {
      firstname: newPlayerFirstName.trim(),
      lastname: newPlayerLastName.trim(),
      team: newPlayerTeam.trim(),
      position: newPlayerPosition.trim() as PlayerPosition,
      number: Number(newPlayerNumber),

      goals: parseOptionalNumber(newPlayerGoals),
      assists: parseOptionalNumber(newPlayerAssists),
      matches: parseOptionalNumber(newPlayerMatches),
      minutesPlayed: parseOptionalNumber(newPlayerMinutesPlayed),

      tackles: parseOptionalNumber(newPlayerTackle),
      interceptions: parseOptionalNumber(newPlayerInterceptions),
      blocks: parseOptionalNumber(newPlayerBlocks),
      clearances: parseOptionalNumber(newPlayerClearances),
      duelsWon: parseOptionalNumber(newPlayerDuelsWon),
      fouls: parseOptionalNumber(newPlayerFouls),

      cleanSheets: parseOptionalNumber(newPlayerCleanSheets),
      saves: parseOptionalNumber(newPlayerSaves),
      oneVSOneSaves: parseOptionalNumber(newPlayerOneVsOneSaves),
      penaltySaves: parseOptionalNumber(newPlayerPenaltySaves),
      goalsConceded: parseOptionalNumber(newPlayerGoalsConceded),
    };

    setIsSaving(true);

    try {
      await onSave(newPlayer);
      setEditingPlayer?.(null);
      closeModal();
    } catch (error) {
      console.error("Fout bij opslaan van speler:", error);
      setWarning(t.playerSaveError);
    } finally {
      setIsSaving(false);
    }
  }
  function goBack() {
    setWarning("");
    setFormStep(1);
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
          {editingPlayer ? t.playerFormEditTitle : t.playerFormAddTitle}
        </h2>

        {warning && (
          <p className="warning" role="alert">
            {warning}
          </p>
        )}

        {formStep === 1 && (
          <>
            <div className="form-grid">
              <h3 className="form-section-title">
                {t.playerFormGeneralSection}
              </h3>

              <div className="form-field">
                <label htmlFor="player-firstname">{t.playerFirstName}</label>
                <input
                  id="player-firstname"
                  type="text"
                  placeholder={t.playerFirstNamePlaceholder}
                  value={newPlayerFirstName}
                  onChange={(e) => setNewPlayerFirstName(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-lastname">{t.playerLastName}</label>
                <input
                  id="player-lastname"
                  type="text"
                  placeholder={t.playerLastNamePlaceholder}
                  value={newPlayerLastName}
                  onChange={(e) => setNewPlayerLastName(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-number">{t.playerNumber}</label>
                <input
                  id="player-number"
                  type="number"
                  min="0"
                  placeholder={t.playerNumberPlaceholder}
                  value={newPlayerNumber}
                  onChange={(e) => setNewPlayerNumber(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-position">{t.playerPosition}</label>
                <select
                  id="player-position"
                  value={newPlayerPosition}
                  onChange={(e) => setNewPlayerPosition(e.target.value)}
                >
                  <option value="">{t.playerChoosePosition}</option>

                  <optgroup label={t.playerPositionGroupGoalkeepers}>
                    <option value="GK">GK</option>
                  </optgroup>

                  <optgroup label={t.playerPositionGroupDefenders}>
                    <option value="CB">CB</option>
                    <option value="LB">LB</option>
                    <option value="RB">RB</option>
                    <option value="LWB">LWB</option>
                    <option value="RWB">RWB</option>
                  </optgroup>

                  <optgroup label={t.playerPositionGroupMidfielders}>
                    <option value="CDM">CDM</option>
                    <option value="CM">CM</option>
                    <option value="CAM">CAM</option>
                    <option value="LM">LM</option>
                    <option value="RM">RM</option>
                  </optgroup>

                  <optgroup label={t.playerPositionGroupAttackers}>
                    <option value="LW">LW</option>
                    <option value="RW">RW</option>
                    <option value="CF">CF</option>
                    <option value="ST">ST</option>
                  </optgroup>
                </select>
              </div>
            </div>

            <button
              type="button"
              className="save-player-button"
              onClick={goToNextStep}
            >
              {t.playerNext}
            </button>
          </>
        )}

        {formStep === 2 && (
          <>
            <div className="form-grid">
              <h3 className="form-section-title">
                {t.playerFormGeneralSection}
              </h3>

              <div className="form-field">
                <label htmlFor="player-team">{t.playerTeam}</label>
                <select
                  id="player-team"
                  value={newPlayerTeam}
                  onChange={(e) => setNewPlayerTeam(e.target.value)}
                >
                  <option value="">{t.playerChooseTeam}</option>
                  {teams.map((team) => (
                    <option key={team.id} value={team.name}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="player-matches">{t.playerMatchesPlayed}</label>
                <input
                  id="player-matches"
                  type="number"
                  min="0"
                  value={newPlayerMatches}
                  onChange={(e) => setNewPlayerMatches(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-minutes">{t.playerMinutesPlayed}</label>
                <input
                  id="player-minutes"
                  type="number"
                  min="0"
                  value={newPlayerMinutesPlayed}
                  onChange={(e) => setNewPlayerMinutesPlayed(e.target.value)}
                />
              </div>

              <h3 className="form-section-title">{t.playerAttackingSection}</h3>

              <div className="form-field">
                <label htmlFor="player-goals">{t.playerGoals}</label>
                <input
                  id="player-goals"
                  type="number"
                  min="0"
                  value={newPlayerGoals}
                  onChange={(e) => setNewPlayerGoals(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-assists">{t.playerAssists}</label>
                <input
                  id="player-assists"
                  type="number"
                  min="0"
                  value={newPlayerAssists}
                  onChange={(e) => setNewPlayerAssists(e.target.value)}
                />
              </div>

              <h3 className="form-section-title">{t.playerDefendingSection}</h3>

              <div className="form-field">
                <label htmlFor="player-tackles">{t.playerTackles}</label>
                <input
                  id="player-tackles"
                  type="number"
                  min="0"
                  value={newPlayerTackle}
                  onChange={(e) => setNewPlayerTackle(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-interceptions">
                  {t.playerInterceptions}
                </label>
                <input
                  id="player-interceptions"
                  type="number"
                  min="0"
                  value={newPlayerInterceptions}
                  onChange={(e) => setNewPlayerInterceptions(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-blocks">{t.playerBlocks}</label>
                <input
                  id="player-blocks"
                  type="number"
                  min="0"
                  value={newPlayerBlocks}
                  onChange={(e) => setNewPlayerBlocks(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-clearances">{t.playerClearances}</label>
                <input
                  id="player-clearances"
                  type="number"
                  min="0"
                  value={newPlayerClearances}
                  onChange={(e) => setNewPlayerClearances(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-duels">{t.playerDuelsWon}</label>
                <input
                  id="player-duels"
                  type="number"
                  min="0"
                  value={newPlayerDuelsWon}
                  onChange={(e) => setNewPlayerDuelsWon(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-fouls">{t.playerFouls}</label>
                <input
                  id="player-fouls"
                  type="number"
                  min="0"
                  value={newPlayerFouls}
                  onChange={(e) => setNewPlayerFouls(e.target.value)}
                />
              </div>

              <h3 className="form-section-title">
                {t.playerGoalkeeperSection}
              </h3>

              <div className="form-field">
                <label htmlFor="player-saves">{t.playerSaves}</label>
                <input
                  id="player-saves"
                  type="number"
                  min="0"
                  value={newPlayerSaves}
                  onChange={(e) => setNewPlayerSaves(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-one-v-one-saves">
                  {t.playerOneVsOneSaves}
                </label>
                <input
                  id="player-one-v-one-saves"
                  type="number"
                  min="0"
                  value={newPlayerOneVsOneSaves}
                  onChange={(e) => setNewPlayerOneVsOneSaves(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-clean-sheets">
                  {t.playerCleanSheets}
                </label>
                <input
                  id="player-clean-sheets"
                  type="number"
                  min="0"
                  value={newPlayerCleanSheets}
                  onChange={(e) => setNewPlayerCleanSheets(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-penalty-saves">
                  {t.playerPenaltySaves}
                </label>
                <input
                  id="player-penalty-saves"
                  type="number"
                  min="0"
                  value={newPlayerPenaltySaves}
                  onChange={(e) => setNewPlayerPenaltySaves(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="player-goals-conceded">
                  {t.playerGoalsConceded}
                </label>
                <input
                  id="player-goals-conceded"
                  type="number"
                  min="0"
                  value={newPlayerGoalsConceded}
                  onChange={(e) => setNewPlayerGoalsConceded(e.target.value)}
                />
              </div>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="back-player-button"
                onClick={goBack}
              >
                {t.back}
              </button>

              <button
                type="button"
                className="save-player-button"
                onClick={savePlayer}
                disabled={isSaving}
                aria-busy={isSaving}
              >
                {isSaving
                  ? t.playerSaving
                  : editingPlayer
                    ? t.save
                    : t.playerSave}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default PlayerForm;
