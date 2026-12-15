import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type {
  ClubHistory,
  ClubProfileInput,
  ClubProfileTranslation,
  ClubTrophy,
  ClubTrophyInput,
  ClubMilestone,
  ClubMilestoneInput,
  ClubMilestoneTranslation,
  ClubLegend,
  ClubLegendInput,
  ClubLegendTranslation,
} from "./types";

import {
  getClubHistory,
  saveClubProfileRequest,
  createClubTrophyRequest,
  updateClubTrophyRequest,
  deleteClubTrophyRequest,
  createClubMilestoneRequest,
  updateClubMilestoneRequest,
  deleteClubMilestoneRequest,
  createClubLegendRequest,
  updateClubLegendRequest,
  deleteClubLegendRequest,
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
  translations: [],
};

export function ClubHistoryPanel({
  teamId,
  language,
  onSaved,
}: ClubHistoryPanelProps) {
  const t = translations[language];
  const [translationLanguage, setTranslationLanguage] =
    useState<Language>(language);

  const translationLanguages: Record<Language, string> = {
    nl: t.languageDutch,
    en: t.languageEnglish,
    de: t.languageGerman,
    fr: t.languageFrench,
    sp: t.languageSpanish,
    pt: t.languagesPortuguese,
  };
  const [history, setHistory] = useState<ClubHistory | null>(null);
  const [profile, setProfile] = useState<ClubProfileInput>(emptyProfile);
  const activeTranslation = profile.translations.find(
    (item) => item.language === translationLanguage,
  );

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
          void _teamId;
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
  function updateTranslation(
    key: Exclude<keyof ClubProfileTranslation, "language">,
    value: string | null,
  ) {
    setProfile((current) => {
      const existing = current.translations.find(
        (item) => item.language === translationLanguage,
      );

      const updated: ClubProfileTranslation = {
        language: translationLanguage,
        history: null,
        culture: null,
        historySourceUrl: null,
        cultureSourceUrl: null,
        ...existing,
        [key]: value,
      };

      return {
        ...current,
        translations: [
          ...current.translations.filter(
            (item) => item.language !== translationLanguage,
          ),
          updated,
        ],
      };
    });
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
      void _teamId;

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

    if (!trophyType || !Number.isInteger(year) || year < 1 || year > 9999) {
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
          : await updateClubTrophyRequest(teamId, editingTrophyId, input);

      setHistory((current) => {
        if (!current) return current;

        const trophies = [
          ...current.trophies.filter((item) => item.id !== result.id),
          result,
        ].sort(
          (a, b) => b.year - a.year || a.trophyType.localeCompare(b.trophyType),
        );

        return { ...current, trophies };
      });

      resetTrophyForm();
      onSaved();
    } catch (error) {
      setTrophyError(error instanceof Error ? error.message : "unknown");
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
      setTrophyError(error instanceof Error ? error.message : "unknown");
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
        <fieldset
          className="admin-club-history-fields admin-club-translation-fields"
          disabled={isSaving}
        >
          <legend>{t.clubHistory}</legend>

          <label>
            {t.language}

            <select
              value={translationLanguage}
              onChange={(event) =>
                setTranslationLanguage(event.target.value as Language)
              }
            >
              {Object.entries(translationLanguages).map(([value, label]) => (
                <option key={value} value={value}>
                  {label.trim()}
                </option>
              ))}
            </select>
          </label>

          <label>
            {t.clubHistory}

            <textarea
              rows={7}
              maxLength={4000}
              value={activeTranslation?.history ?? ""}
              onChange={(event) =>
                updateTranslation("history", event.target.value || null)
              }
            />
          </label>

          <label>
            {t.clubTrophySource}

            <input
              type="text"
              maxLength={2048}
              placeholder="https://..."
              value={activeTranslation?.historySourceUrl ?? ""}
              onChange={(event) =>
                updateTranslation(
                  "historySourceUrl",
                  event.target.value || null,
                )
              }
            />
          </label>

          <label>
            {t.clubCulture}

            <textarea
              rows={5}
              maxLength={2000}
              value={activeTranslation?.culture ?? ""}
              onChange={(event) =>
                updateTranslation("culture", event.target.value || null)
              }
            />
          </label>

          <label>
            {t.clubTrophySource}

            <input
              type="text"
              maxLength={2048}
              placeholder="https://..."
              value={activeTranslation?.cultureSourceUrl ?? ""}
              onChange={(event) =>
                updateTranslation(
                  "cultureSourceUrl",
                  event.target.value || null,
                )
              }
            />
          </label>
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
      {history.profile && (
        <ClubMilestonePanel
          teamId={teamId}
          language={language}
          translationLanguages={translationLanguages}
          milestones={history.milestones}
          onChanged={(milestones) => {
            setHistory((current) =>
              current ? { ...current, milestones } : current,
            );

            onSaved();
          }}
        />
      )}
      {history.profile && (
  <ClubLegendPanel
    teamId={teamId}
    language={language}
    translationLanguages={translationLanguages}
    legends={history.legends}
    onChanged={(legends) => {
      setHistory((current) =>
        current ? { ...current, legends } : current,
      );

      onSaved();
    }}
  />
)}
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
                onChange={(event) => setTrophyType(event.target.value)}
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
                onChange={(event) => setTrophyYear(event.target.value)}
                required
              />
            </label>

            <label className="admin-club-trophy-source">
              {t.clubTrophySource}

              <input
                type="url"
                value={trophySource}
                onChange={(event) => setTrophySource(event.target.value)}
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
                  editingTrophyId === trophy.id ? "admin-trophy-editing" : ""
                }`}
                key={trophy.id}
              >
                <div className="admin-player-info">
                  <strong>🏆 {getTrophyLabel(trophy.trophyType)}</strong>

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
type ClubMilestonePanelProps = {
  teamId: number;
  language: Language;
  translationLanguages: Record<Language, string>;
  milestones: ClubMilestone[];
  onChanged: (milestones: ClubMilestone[]) => void;
};

function ClubMilestonePanel({
  teamId,
  language,
  translationLanguages,
  milestones,
  onChanged,
}: ClubMilestonePanelProps) {
  const t = translations[language];

  const [editingId, setEditingId] = useState<number | null>(null);
  const [year, setYear] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [selectedLanguage, setSelectedLanguage] =
    useState<Language>(language);

  const [items, setItems] =
    useState<ClubMilestoneTranslation[]>([]);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const activeTranslation = items.find(
    (item) => item.language === selectedLanguage,
  );

  function updateTranslation(
    field: "title" | "description",
    value: string,
  ) {
    setItems((current) => {
      const existing = current.find(
        (item) => item.language === selectedLanguage,
      );

      const updated: ClubMilestoneTranslation = {
        language: selectedLanguage,
        title: "",
        description: null,
        ...existing,
        [field]: value,
      };

      return [
        ...current.filter(
          (item) => item.language !== selectedLanguage,
        ),
        updated,
      ];
    });

    setError("");
  }

  function resetForm() {
    setEditingId(null);
    setYear("");
    setSourceUrl("");
    setItems([]);
    setSelectedLanguage(language);
    setError("");
  }

  function getMilestoneTitle(milestone: ClubMilestone) {
    return (
      milestone.translations.find(
        (item) => item.language === language,
      )?.title ??
      milestone.translations[0]?.title ??
      "—"
    );
  }

  function editMilestone(milestone: ClubMilestone) {
    setEditingId(milestone.id);
    setYear(String(milestone.year));
    setSourceUrl(milestone.sourceUrl ?? "");
    setItems(milestone.translations);
    setSelectedLanguage(language);
    setError("");
  }

  async function saveMilestone(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (isSaving) return;

    const numericYear = Number(year);

    const validTranslations = items
      .map((item) => ({
        ...item,
        title: item.title.trim(),
        description: item.description?.trim() || null,
      }))
      .filter((item) => item.title || item.description);

    if (
      !Number.isInteger(numericYear) ||
      numericYear < 1 ||
      numericYear > 9999 ||
      validTranslations.length === 0 ||
      validTranslations.some((item) => !item.title)
    ) {
      setError(t.clubHistoryInvalidInput);
      return;
    }

    const input: ClubMilestoneInput = {
      year: numericYear,
      sourceUrl: sourceUrl.trim() || null,
      translations: validTranslations,
    };

    setIsSaving(true);
    setError("");

    try {
      const result =
        editingId === null
          ? await createClubMilestoneRequest(teamId, input)
          : await updateClubMilestoneRequest(
              teamId,
              editingId,
              input,
            );

      const updated = [
        ...milestones.filter(
          (item) => item.id !== result.id,
        ),
        result,
      ].sort((a, b) => a.year - b.year || a.id - b.id);

      resetForm();
      onChanged(updated);
    } catch (error) {
      setError(
        error instanceof Error &&
          error.message === "clubHistoryInvalidInput"
          ? t.clubHistoryInvalidInput
          : t.error,
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteMilestone(
    milestone: ClubMilestone,
  ) {
    if (isSaving) return;

    if (
      !window.confirm(
        `${t.clubDeleteMilestoneConfirm}\n\n${getMilestoneTitle(milestone)} (${milestone.year})`,
      )
    ) {
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      await deleteClubMilestoneRequest(
        teamId,
        milestone.id,
      );

      if (editingId === milestone.id) {
        resetForm();
      }

      onChanged(
        milestones.filter(
          (item) => item.id !== milestone.id,
        ),
      );
    } catch {
      setError(t.error);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="admin-club-milestones">
      <div className="admin-panel-heading">
        <h3>
          {t.clubTimeline} ({milestones.length})
        </h3>
      </div>

      <form
        className="admin-team-form"
        onSubmit={saveMilestone}
      >
        <fieldset
          className="admin-club-history-fields"
          disabled={isSaving}
          aria-label={t.clubTimeline}
        >
          <label>
            {t.clubTrophyYear}

            <input
              type="number"
              min={1}
              max={9999}
              step={1}
              value={year}
              onChange={(event) =>
                setYear(event.target.value)
              }
              required
            />
          </label>

          <label>
            {t.clubTrophySource}

            <input
              type="url"
              maxLength={2048}
              value={sourceUrl}
              onChange={(event) =>
                setSourceUrl(event.target.value)
              }
              placeholder="https://..."
            />
          </label>

          <label>
            {t.language}

            <select
              value={selectedLanguage}
              onChange={(event) =>
                setSelectedLanguage(
                  event.target.value as Language,
                )
              }
            >
              {Object.entries(translationLanguages).map(
                ([value, label]) => (
                  <option key={value} value={value}>
                    {label.trim()}
                  </option>
                ),
              )}
            </select>
          </label>

          <label>
            {t.clubMilestoneTitle}

            <input
              type="text"
              maxLength={150}
              value={activeTranslation?.title ?? ""}
              onChange={(event) =>
                updateTranslation(
                  "title",
                  event.target.value,
                )
              }
            />
          </label>

          <label className="admin-milestone-description">
            {t.clubMilestoneDescription}

            <textarea
              rows={4}
              maxLength={1000}
              value={
                activeTranslation?.description ?? ""
              }
              onChange={(event) =>
                updateTranslation(
                  "description",
                  event.target.value,
                )
              }
            />
          </label>
        </fieldset>

        <div className="admin-player-actions">
          <button
            type="submit"
            className="admin-primary-button"
            disabled={isSaving}
          >
            {isSaving
              ? t.loading
              : editingId === null
                ? `+ ${t.clubAddMilestone}`
                : t.save}
          </button>

          <button
            type="button"
            className="admin-edit-button"
            disabled={isSaving}
            onClick={resetForm}
          >
            {t.cancel}
          </button>
        </div>

        {error && (
          <p className="admin-form-error" role="alert">
            {error}
          </p>
        )}
      </form>

      {milestones.length === 0 ? (
        <div className="admin-empty-state">
          <strong>{t.clubNoMilestones}</strong>
        </div>
      ) : (
        <div className="admin-player-list">
          {milestones.map((milestone) => (
            <article
              key={milestone.id}
              className={`admin-player-row ${
                editingId === milestone.id
                  ? "admin-trophy-editing"
                  : ""
              }`}
            >
              <div className="admin-player-info">
                <strong>
                  {milestone.year} –{" "}
                  {getMilestoneTitle(milestone)}
                </strong>

                <div className="admin-player-meta">
                  {milestone.translations.map(
                    (item) => (
                      <span key={item.language}>
                        {translationLanguages[
                          item.language
                        ].trim()}
                      </span>
                    ),
                  )}
                </div>
              </div>

              <div className="admin-player-actions">
                <button
                  type="button"
                  className="admin-edit-button"
                  disabled={isSaving}
                  onClick={() =>
                    editMilestone(milestone)
                  }
                >
                  {t.edit}
                </button>

                <button
                  type="button"
                  className="admin-delete-button"
                  disabled={isSaving}
                  onClick={() =>
                    deleteMilestone(milestone)
                  }
                >
                  {t.delete}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
type ClubLegendPanelProps = {
  teamId: number;
  language: Language;
  translationLanguages: Record<Language, string>;
  legends: ClubLegend[];
  onChanged: (legends: ClubLegend[]) => void;
};

const emptyLegend: ClubLegendInput = {
  name: "",
  firstYear: null,
  lastYear: null,
  imagePath: null,
  sourceUrl: null,
  translations: [],
};

function ClubLegendPanel({
  teamId,
  language,
  translationLanguages,
  legends,
  onChanged,
}: ClubLegendPanelProps) {
  const t = translations[language];

  const [editingId, setEditingId] =
    useState<number | null>(null);

  const [legend, setLegend] =
    useState<ClubLegendInput>(emptyLegend);

  const [selectedLanguage, setSelectedLanguage] =
    useState<Language>(language);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const activeTranslation = legend.translations.find(
    (item) => item.language === selectedLanguage,
  );

  function updateField<K extends keyof ClubLegendInput>(
    key: K,
    value: ClubLegendInput[K],
  ) {
    setLegend((current) => ({
      ...current,
      [key]: value,
    }));

    setError("");
  }

  function updateTranslation(
    field: "role" | "description",
    value: string,
  ) {
    setLegend((current) => {
      const existing = current.translations.find(
        (item) => item.language === selectedLanguage,
      );

      const updated: ClubLegendTranslation = {
        language: selectedLanguage,
        role: null,
        description: "",
        ...existing,
        [field]: value,
      };

      return {
        ...current,
        translations: [
          ...current.translations.filter(
            (item) => item.language !== selectedLanguage,
          ),
          updated,
        ],
      };
    });

    setError("");
  }

  function resetForm() {
    setEditingId(null);
    setLegend(emptyLegend);
    setSelectedLanguage(language);
    setError("");
  }

  function editLegend(item: ClubLegend) {
    setEditingId(item.id);

    setLegend({
      name: item.name,
      firstYear: item.firstYear,
      lastYear: item.lastYear,
      imagePath: item.imagePath,
      sourceUrl: item.sourceUrl,
      translations: item.translations,
    });

    setSelectedLanguage(language);
    setError("");
  }

  async function saveLegend(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (isSaving) return;

    const validTranslations = legend.translations
      .map((item) => ({
        ...item,
        role: item.role?.trim() || null,
        description: item.description.trim(),
      }))
      .filter((item) => item.role || item.description);

    const validYears = [
      legend.firstYear,
      legend.lastYear,
    ].every(
      (year) =>
        year === null ||
        (Number.isInteger(year) &&
          year >= 1 &&
          year <= 9999),
    );

    if (
      !legend.name.trim() ||
      !validYears ||
      (legend.firstYear !== null &&
        legend.lastYear !== null &&
        legend.firstYear > legend.lastYear) ||
      validTranslations.length === 0 ||
      validTranslations.some(
        (item) => !item.description,
      )
    ) {
      setError(t.clubHistoryInvalidInput);
      return;
    }

    const input: ClubLegendInput = {
      ...legend,
      name: legend.name.trim(),
      imagePath: legend.imagePath?.trim() || null,
      sourceUrl: legend.sourceUrl?.trim() || null,
      translations: validTranslations,
    };

    setIsSaving(true);
    setError("");

    try {
      const result =
        editingId === null
          ? await createClubLegendRequest(teamId, input)
          : await updateClubLegendRequest(
              teamId,
              editingId,
              input,
            );

      const updated = [
        ...legends.filter(
          (item) => item.id !== result.id,
        ),
        result,
      ].sort(
        (a, b) =>
          a.name.localeCompare(b.name) || a.id - b.id,
      );

      resetForm();
      onChanged(updated);
    } catch (error) {
      setError(
        error instanceof Error &&
          error.message === "clubHistoryInvalidInput"
          ? t.clubHistoryInvalidInput
          : t.error,
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteLegend(item: ClubLegend) {
    if (isSaving) return;

    if (
      !window.confirm(
        `${t.clubDeleteLegendConfirm}\n\n${item.name}`,
      )
    ) {
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      await deleteClubLegendRequest(teamId, item.id);

      if (editingId === item.id) {
        resetForm();
      }

      onChanged(
        legends.filter(
          (legend) => legend.id !== item.id,
        ),
      );
    } catch {
      setError(t.error);
    } finally {
      setIsSaving(false);
    }
  }

  const yearFields = [
    {
      key: "firstYear",
      label: t.clubLegendFirstYear,
    },
    {
      key: "lastYear",
      label: t.clubLegendLastYear,
    },
  ] as const;

  return (
    <section className="admin-club-legends">
      <div className="admin-panel-heading">
        <h3>
          {t.clubLegends} ({legends.length})
        </h3>
      </div>

      <form
        className="admin-team-form"
        onSubmit={saveLegend}
      >
        <fieldset
          className="admin-club-history-fields"
          disabled={isSaving}
          aria-label={t.clubLegends}
        >
          <label>
            {t.auditLogName}

            <input
              type="text"
              maxLength={150}
              value={legend.name}
              onChange={(event) =>
                updateField("name", event.target.value)
              }
              required
            />
          </label>

          <label>
            {t.clubLegendImage}

            <input
              type="text"
              maxLength={2048}
              value={legend.imagePath ?? ""}
              onChange={(event) =>
                updateField(
                  "imagePath",
                  event.target.value || null,
                )
              }
            />
          </label>

          {yearFields.map((field) => (
            <label key={field.key}>
              {field.label}

              <input
                type="number"
                min={1}
                max={9999}
                step={1}
                value={legend[field.key] ?? ""}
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

          <label className="admin-legend-description">
            {t.clubTrophySource}

            <input
              type="url"
              maxLength={2048}
              placeholder="https://..."
              value={legend.sourceUrl ?? ""}
              onChange={(event) =>
                updateField(
                  "sourceUrl",
                  event.target.value || null,
                )
              }
            />
          </label>

          <label>
            {t.language}

            <select
              value={selectedLanguage}
              onChange={(event) =>
                setSelectedLanguage(
                  event.target.value as Language,
                )
              }
            >
              {Object.entries(translationLanguages).map(
                ([value, label]) => (
                  <option key={value} value={value}>
                    {label.trim()}
                  </option>
                ),
              )}
            </select>
          </label>

          <label>
            {t.clubLegendRole}

            <input
              type="text"
              maxLength={100}
              value={activeTranslation?.role ?? ""}
              onChange={(event) =>
                updateTranslation(
                  "role",
                  event.target.value,
                )
              }
            />
          </label>

          <label className="admin-legend-description">
            {t.clubMilestoneDescription}

            <textarea
              rows={5}
              maxLength={2000}
              value={activeTranslation?.description ?? ""}
              onChange={(event) =>
                updateTranslation(
                  "description",
                  event.target.value,
                )
              }
            />
          </label>
        </fieldset>

        <div className="admin-player-actions">
          <button
            type="submit"
            className="admin-primary-button"
            disabled={isSaving}
          >
            {isSaving
              ? t.loading
              : editingId === null
                ? `+ ${t.clubAddLegend}`
                : t.save}
          </button>

          <button
            type="button"
            className="admin-edit-button"
            disabled={isSaving}
            onClick={resetForm}
          >
            {t.cancel}
          </button>
        </div>

        {error && (
          <p className="admin-form-error" role="alert">
            {error}
          </p>
        )}
      </form>

      {legends.length === 0 ? (
        <div className="admin-empty-state">
          <strong>{t.clubNoLegends}</strong>
        </div>
      ) : (
        <div className="admin-player-list">
          {legends.map((item) => (
            <article
              key={item.id}
              className={`admin-player-row ${
                editingId === item.id
                  ? "admin-trophy-editing"
                  : ""
              }`}
            >
              <div className="admin-player-info">
                <strong>{item.name}</strong>

                <div className="admin-player-meta">
                  {item.translations.map((translation) => (
                    <span key={translation.language}>
                      {translationLanguages[
                        translation.language
                      ].trim()}
                    </span>
                  ))}
                </div>
              </div>

              <div className="admin-player-actions">
                <button
                  type="button"
                  className="admin-edit-button"
                  disabled={isSaving}
                  onClick={() => editLegend(item)}
                >
                  {t.edit}
                </button>

                <button
                  type="button"
                  className="admin-delete-button"
                  disabled={isSaving}
                  onClick={() => deleteLegend(item)}
                >
                  {t.delete}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}