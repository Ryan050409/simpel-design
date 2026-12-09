import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type {
  ClubHistory,
  ClubProfileInput,
  ClubTrophy,
  ClubTrophyInput,
} from "./types";

import {
  getClubHistory,
  saveClubProfileRequest,
  createClubTrophyRequest,
  updateClubTrophyRequest,
  deleteClubTrophyRequest,
} from "./api";

import { trophyTypes, type TrophyType } from "./clubHistory";
import { translations, type Language } from "./translations";

type ClubHistoryPanelProps = {
  teamId: number;
  language: Language;
  onSaved: () => void;
};

const emptyProfile: ClubProfileInput = {
  foundedDate: null,
  city: null,
  stadium: null,
  stadiumImagePath: null,
  stadiumCapacity: null,
  stadiumOpenedYear: null,
  nickname: null,
  clubColors: null,
  websiteUrl: null,
};

export function ClubHistoryPanel({
  teamId,
  language,
  onSaved,
}: ClubHistoryPanelProps) {
  const t = translations[language];

  const [history, setHistory] = useState<ClubHistory | null>(null);
  const [profile, setProfile] = useState<ClubProfileInput>(emptyProfile);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [editingTrophyId, setEditingTrophyId] = useState<number | null>(null);

  const [trophyType, setTrophyType] = useState("");
  const [trophyYear, setTrophyYear] = useState("");
  const [trophySource, setTrophySource] = useState("");

  const [isSavingTrophy, setIsSavingTrophy] = useState(false);
  const [trophyError, setTrophyError] = useState("");
  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      try {
        const data = await getClubHistory(teamId);

        if (cancelled) return;

        setHistory(data);

        if (data.profile) {
          const { teamId: _teamId, ...profileData } = data.profile;
          setProfile(profileData);
        } else {
          setProfile(emptyProfile);
        }
      } catch {
        if (!cancelled) {
          setLoadError(true);
        }
      }
    }

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, [teamId]);

  function updateField<K extends keyof ClubProfileInput>(
    key: K,
    value: ClubProfileInput[K],
  ) {
    setProfile((current) => ({
      ...current,
      [key]: value,
    }));

    setSaved(false);
    setSaveError("");
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving) return;

    setIsSaving(true);
    setSaveError("");
    setSaved(false);

    try {
      const result = await saveClubProfileRequest(teamId, profile);

      const { teamId: _teamId, ...profileData } = result;

      setProfile(profileData);

      setHistory((current) =>
        current ? { ...current, profile: result } : current,
      );

      setSaved(true);
      onSaved();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "unknown");
    } finally {
      setIsSaving(false);
    }
  }

  const trophyLabels: Record<TrophyType, string> = {
  leagueTitle: t.trophyLeagueTitle,
  knvbCup: t.trophyKnvbCup,
  dutchSuperCup: t.trophyDutchSuperCup,
  europeanCup: t.trophyEuropeanCup,
  uefaCup: t.trophyUefaCup,
  intercontinentalCup: t.trophyIntercontinentalCup,
  cupWinnersCup: t.trophyCupWinnersCup,
uefaSuperCup: t.trophyUefaSuperCup,
firstDivision: t.trophyFirstDivision,
conferenceLeague: t.trophyConferenceLeague,
clubWorldCup: t.trophyClubWorldCup,
};

function getTrophyLabel(value: string) {
  const type = trophyTypes.find((item) => item === value);

  return type ? trophyLabels[type] : value;
}

function resetTrophyForm() {
  setEditingTrophyId(null);
  setTrophyType("");
  setTrophyYear("");
  setTrophySource("");
  setTrophyError("");
}

function editTrophy(trophy: ClubTrophy) {
  setEditingTrophyId(trophy.id);
  setTrophyType(trophy.trophyType);
  setTrophyYear(String(trophy.year));
  setTrophySource(trophy.sourceUrl ?? "");
  setTrophyError("");
}

async function saveTrophy(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();

  if (isSavingTrophy) return;

  const year = Number(trophyYear);

  if (
    !trophyType ||
    !Number.isInteger(year) ||
    year < 1 ||
    year > 9999
  ) {
    setTrophyError("clubHistoryInvalidInput");
    return;
  }

  const input: ClubTrophyInput = {
    trophyType,
    year,
    sourceUrl: trophySource.trim() || null,
  };

  setIsSavingTrophy(true);
  setTrophyError("");

  try {
    const result =
      editingTrophyId === null
        ? await createClubTrophyRequest(teamId, input)
        : await updateClubTrophyRequest(
            teamId,
            editingTrophyId,
            input,
          );

    setHistory((current) => {
      if (!current) return current;

      const trophies = [
        ...current.trophies.filter(
          (item) => item.id !== result.id,
        ),
        result,
      ].sort(
        (a, b) =>
          b.year - a.year ||
          a.trophyType.localeCompare(b.trophyType),
      );

      return { ...current, trophies };
    });

    resetTrophyForm();
    onSaved();
  } catch (error) {
    setTrophyError(
      error instanceof Error ? error.message : "unknown",
    );
  } finally {
    setIsSavingTrophy(false);
  }
}

async function deleteTrophy(trophy: ClubTrophy) {
  if (isSavingTrophy) return;

  const confirmed = window.confirm(
    `${t.clubDeleteTrophyConfirm}\n\n${getTrophyLabel(
      trophy.trophyType,
    )} (${trophy.year})`,
  );

  if (!confirmed) return;

  setIsSavingTrophy(true);
  setTrophyError("");

  try {
    await deleteClubTrophyRequest(teamId, trophy.id);

    setHistory((current) =>
      current
        ? {
            ...current,
            trophies: current.trophies.filter(
              (item) => item.id !== trophy.id,
            ),
          }
        : current,
    );

    if (editingTrophyId === trophy.id) {
      resetTrophyForm();
    }

    onSaved();
  } catch (error) {
    setTrophyError(
      error instanceof Error ? error.message : "unknown",
    );
  } finally {
    setIsSavingTrophy(false);
  }
}
  const textFields = [
    {
      key: "foundedDate",
      label: t.clubFoundedDate,
      type: "date",
    },
    {
      key: "city",
      label: t.clubHistoryCity,
      type: "text",
    },
    {
      key: "stadium",
      label: t.clubStadium,
      type: "text",
    },
    {
      key: "nickname",
      label: t.clubNickname,
      type: "text",
    },
    {
      key: "clubColors",
      label: t.clubColors,
      type: "text",
    },
    {
      key: "websiteUrl",
      label: t.clubWebsite,
      type: "url",
    },
    {
      key: "stadiumImagePath",
      label: t.clubStadiumImage,
      type: "text",
    },
  ] as const;

  const numberFields = [
    {
      key: "stadiumCapacity",
      label: t.clubStadiumCapacity,
      min: 0,
      max: 2147483647,
    },
    {
      key: "stadiumOpenedYear",
      label: t.clubStadiumOpenedYear,
      min: 1,
      max: 9999,
    },
  ] as const;

  if (loadError) {
    return <p role="alert">{t.error}</p>;
  }

  if (!history) {
    return <p role="status">{t.loading}</p>;
  }

  return (
    <div className="admin-club-history">
      <div className="admin-panel-heading">
        <h3>{t.clubProfile}</h3>
      </div>

      <form className="admin-team-form" onSubmit={saveProfile}>
        <fieldset
          className="admin-club-history-fields"
          disabled={isSaving}
          aria-label={t.clubProfile}
        >
          {textFields.map((field) => (
            <label key={field.key}>
              {field.label}

              <input
                type={field.type}
                value={profile[field.key] ?? ""}
                onChange={(event) =>
                  updateField(field.key, event.target.value || null)
                }
              />
            </label>
          ))}

          {numberFields.map((field) => (
            <label key={field.key}>
              {field.label}

              <input
                type="number"
                min={field.min}
                max={field.max}
                step={1}
                value={profile[field.key] ?? ""}
                onChange={(event) =>
                  updateField(
                    field.key,
                    event.target.value === ""
                      ? null
                      : event.target.valueAsNumber,
                  )
                }
              />
            </label>
          ))}
        </fieldset>

        <button
          type="submit"
          className="admin-primary-button"
          disabled={isSaving}
          aria-busy={isSaving}
        >
          {isSaving ? t.loading : t.save}
        </button>

        {saved && (
          <p className="admin-club-history-success" role="status">
            {t.clubProfileSaved}
          </p>
        )}

        {saveError && (
          <p className="admin-form-error" role="alert">
            {t.error}
          </p>
        )}
      </form>
     <section className="admin-club-trophies">
  <div className="admin-panel-heading">
    <h3>
      🏆 {t.clubTrophies} ({history.trophies.length})
    </h3>
  </div>

  <form className="admin-team-form" onSubmit={saveTrophy}>
    <fieldset
      className="admin-club-history-fields"
      disabled={isSavingTrophy}
      aria-label={t.clubTrophies}
    >
      <label>
        {t.clubTrophyType}

        <select
          value={trophyType}
          onChange={(event) =>
            setTrophyType(event.target.value)
          }
          required
        >
          <option value="" disabled>
            {t.clubTrophyType}
          </option>

          {trophyType &&
            !trophyTypes.some((type) => type === trophyType) && (
              <option value={trophyType}>{trophyType}</option>
            )}

          {trophyTypes.map((type) => (
            <option key={type} value={type}>
              {trophyLabels[type]}
            </option>
          ))}
        </select>
      </label>

      <label>
        {t.clubTrophyYear}

        <input
          type="number"
          min={1}
          max={9999}
          step={1}
          value={trophyYear}
          onChange={(event) =>
            setTrophyYear(event.target.value)
          }
          required
        />
      </label>

      <label className="admin-club-trophy-source">
        {t.clubTrophySource}

        <input
          type="url"
          value={trophySource}
          onChange={(event) =>
            setTrophySource(event.target.value)
          }
          placeholder="https://..."
        />
      </label>
    </fieldset>

    <div className="admin-player-actions">
      <button
        type="submit"
        className="admin-primary-button"
        disabled={isSavingTrophy}
      >
        {isSavingTrophy
          ? t.loading
          : editingTrophyId === null
            ? `+ ${t.clubAddTrophy}`
            : t.save}
      </button>

      {editingTrophyId !== null && (
        <button
          type="button"
          className="admin-edit-button"
          onClick={resetTrophyForm}
          disabled={isSavingTrophy}
        >
          {t.cancel}
        </button>
      )}
    </div>

    {trophyError && (
      <p className="admin-form-error" role="alert">
        {trophyError === "clubTrophyAlreadyExists"
          ? t.clubTrophyAlreadyExists
          : trophyError === "clubHistoryInvalidInput"
            ? t.clubHistoryInvalidInput
            : t.error}
      </p>
    )}
  </form>

  {history.trophies.length === 0 ? (
    <div className="admin-empty-state">
      <strong>{t.clubNoTrophies}</strong>
    </div>
  ) : (
    <div className="admin-player-list">
      {history.trophies.map((trophy) => (
        <article
          className={`admin-player-row ${
            editingTrophyId === trophy.id
              ? "admin-trophy-editing"
              : ""
          }`}
          key={trophy.id}
        >
          <div className="admin-player-info">
            <strong>
              🏆 {getTrophyLabel(trophy.trophyType)}
            </strong>

            <div className="admin-player-meta">
              <span>{trophy.year}</span>
            </div>
          </div>

          <div className="admin-player-actions">
            <button
              type="button"
              className="admin-edit-button"
              onClick={() => editTrophy(trophy)}
              disabled={isSavingTrophy}
              aria-label={`${t.edit}: ${getTrophyLabel(
                trophy.trophyType,
              )} ${trophy.year}`}
            >
              {t.edit}
            </button>

            <button
              type="button"
              className="admin-delete-button"
              onClick={() => deleteTrophy(trophy)}
              disabled={isSavingTrophy}
              aria-label={`${t.delete}: ${getTrophyLabel(
                trophy.trophyType,
              )} ${trophy.year}`}
            >
              {t.delete}
            </button>
          </div>
        </article>
      ))}
    </div>
  )}
</section>
    </div>
  );
}
