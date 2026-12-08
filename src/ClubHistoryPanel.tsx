import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { ClubHistory, ClubProfileInput } from "./types";
import { getClubHistory, saveClubProfileRequest } from "./api";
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
      setSaveError(
        error instanceof Error ? error.message : "unknown",
      );
    } finally {
      setIsSaving(false);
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
                  updateField(
                    field.key,
                    event.target.value || null,
                  )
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
    </div>
  );
}