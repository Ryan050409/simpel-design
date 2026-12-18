import { translations, type Language } from "./translations";
import type { CurrentUser } from "./api";
import teamLogos from "./teamLogos";

interface ProfilePageProps {
  user: CurrentUser;
  team: string | null;
  language: Language;
}

export default function ProfilePage({
  user,
  team,
  language,
}: ProfilePageProps) {
  const t = translations[language];
  const isAdmin = user.roles.includes("Admin");

  return (
    <section className="account-page">
      <header className="account-header">
        <h1>{t.profile}</h1>
      </header>

      <div className="account-overview">
        <div className="account-avatar" aria-hidden="true">
          {user.email.charAt(0).toUpperCase()}
        </div>

        <div className="account-identity">
          <h2>{user.email}</h2>
          <span className="account-role">
            {isAdmin ? t.administrator : t.playerRole}
          </span>
        </div>

        {team && (
          <div className="account-favorite-team">
            {teamLogos[team] && <img src={teamLogos[team]} alt="" />}

            <div>
              <small>{t.favoriteTeam}</small>
              <strong>{team}</strong>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
