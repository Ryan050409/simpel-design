import { useState } from "react";
import { translations, type Language } from "./translations";
import { updateUserProfile, type CurrentUser } from "./api";
import teamLogos from "./teamLogos";

interface ProfilePageProps {
  user: CurrentUser;
  team: string | null;
  language: Language;
  onProfileUpdated: (
    profile: Pick<CurrentUser, "displayName" | "registeredAt">,
  ) => void;
}

export default function ProfilePage({
  user,
  team,
  language,
  onProfileUpdated,
}: ProfilePageProps) {
  const t = translations[language];
  const isAdmin = user.roles.includes("Admin");

  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(
    user.displayName ?? "",
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<
    "invalidDisplayName" | "profileUpdateFailed" | null
  >(null);
  const [saved, setSaved] = useState(false);

  const profileName = user.displayName || user.email;

  const registeredAt = user.registeredAt
    ? new Date(user.registeredAt)
    : null;

  function startEditing() {
    setDisplayName(user.displayName ?? "");
    setError(null);
    setSaved(false);
    setIsEditing(true);
  }

  function cancelEditing() {
    setDisplayName(user.displayName ?? "");
    setError(null);
    setIsEditing(false);
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving) return;

    const name = displayName.trim();

    if (!name || name.length > 18) {
      setError("invalidDisplayName");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const updatedProfile = await updateUserProfile(name);

      onProfileUpdated(updatedProfile);
      setIsEditing(false);
      setSaved(true);
    } catch (error) {
      setError(
        error instanceof Error &&
          error.message === "invalidDisplayName"
          ? "invalidDisplayName"
          : "profileUpdateFailed",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="account-page">
      <header className="account-header">
        <h1>{t.profile}</h1>
      </header>

      <div className="account-overview">
        <div className="account-avatar" aria-hidden="true">
          {Array.from(profileName)[0]?.toUpperCase()}
        </div>

        <div className="account-identity">
          <h2>{profileName}</h2>

          {user.displayName && (
            <span className="account-email">
              {user.email}
            </span>
          )}

          <span className="account-role">
            {isAdmin ? t.administrator : t.playerRole}
          </span>

          {registeredAt && !Number.isNaN(registeredAt.getTime()) && (
            <small className="account-registration">
              {t.memberSince}{" "}
              {registeredAt.toLocaleDateString(
                language === "sp" ? "es" : language,
                {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                },
              )}
            </small>
          )}
        </div>

        {team && (
          <div className="account-favorite-team">
            {teamLogos[team] && (
              <img src={teamLogos[team]} alt="" />
            )}

            <div>
              <small>{t.favoriteTeam}</small>
              <strong>{team}</strong>
            </div>
          </div>
        )}
      </div>

      <section className="account-details">
        <div className="account-details-header">
          <h2>{t.profileName}</h2>

          {!isEditing && (
            <button type="button" onClick={startEditing}>
              {t.edit}
            </button>
          )}
        </div>

        {isEditing ? (
          <form
            className="account-edit-form"
            onSubmit={saveProfile}
          >
            <label htmlFor="account-display-name">
              {t.profileName}
            </label>

            <input
              id="account-display-name"
              type="text"
              value={displayName}
              maxLength={18}
              autoComplete="nickname"
              disabled={isSaving}
              aria-invalid={error === "invalidDisplayName"}
              onChange={(event) => {
                setDisplayName(event.target.value);
                setError(null);
              }}
            />

            <small className="account-character-count">
              {displayName.length} / 18
            </small>

            {error && (
              <p className="account-error" role="alert">
                {t[error]}
              </p>
            )}

            <div className="account-form-actions">
              <button
                type="button"
                className="account-cancel"
                disabled={isSaving}
                onClick={cancelEditing}
              >
                {t.cancel}
              </button>

              <button
                type="submit"
                disabled={
                  isSaving ||
                  !displayName.trim() ||
                  displayName.trim() === user.displayName
                }
              >
                {isSaving ? t.loading : t.save}
              </button>
            </div>
          </form>
        ) : (
          <p className="account-display-name">
            {user.displayName || "—"}
          </p>
        )}

        {saved && (
          <p className="account-success" role="status">
            {t.profileUpdated}
          </p>
        )}
      </section>
    </section>
  );
}