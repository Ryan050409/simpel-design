import { useState } from "react";
import { Pencil, LogOut } from "lucide-react";
import { translations, type Language } from "./translations";
import { updateUserProfile, type CurrentUser } from "./api";

interface AccountMenuProps {
  user: CurrentUser;
  initials: string;
  language: Language;
  onLogout: () => void;
  onProfileUpdated: (
    profile: Pick<CurrentUser, "displayName" | "registeredAt">,
  ) => void;
}

export default function AccountMenu({
  user,
  initials,
  language,
  onLogout,
  onProfileUpdated,
}: AccountMenuProps) {
  const t = translations[language];
  const isAdmin = user.roles.includes("Admin");

  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(user.displayName ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<
    "invalidDisplayName" | "profileUpdateFailed" | null
  >(null);
  const [saved, setSaved] = useState(false);

  const profileName = user.displayName || user.email;

  const registeredAt = user.registeredAt ? new Date(user.registeredAt) : null;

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
        error instanceof Error && error.message === "invalidDisplayName"
          ? "invalidDisplayName"
          : "profileUpdateFailed",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="account-menu-content">
      <div className="account-menu-header">
        <div className="account-menu-avatar" aria-hidden="true">
          {initials}
        </div>

        <div className="account-menu-identity">
          <strong>{profileName}</strong>

          {user.displayName && <span>{user.email}</span>}
        </div>
      </div>

      <div className="account-menu-information">
        <div className="account-menu-row">
          <span>{t.accountType}</span>

          <strong className="account-role">
            {isAdmin ? t.administrator : t.playerRole}
          </strong>
        </div>

        {registeredAt && !Number.isNaN(registeredAt.getTime()) && (
          <div className="account-menu-row">
            <span>{t.memberSince}</span>

            <strong>
              {registeredAt.toLocaleDateString(
                language === "sp" ? "es" : language,
                {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                },
              )}
            </strong>
          </div>
        )}
      </div>

      <div className="account-menu-actions">
        {isEditing ? (
          <form className="account-edit-form" onSubmit={saveProfile}>
            <label htmlFor="account-display-name">{t.profileName}</label>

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
          <button
            type="button"
            className="account-menu-edit"
            onClick={startEditing}
          >
            <Pencil size={18} aria-hidden="true" />
            {t.editDisplayName}
          </button>
        )}

        {saved && (
          <p className="account-success" role="status">
            {t.profileUpdated}
          </p>
        )}
      </div>

      <button
        type="button"
        className="account-menu-logout"
        onClick={onLogout}
        disabled={isSaving}
      >
        <LogOut size={20} aria-hidden="true" />
        {t.logout}
      </button>
    </div>
  );
}
