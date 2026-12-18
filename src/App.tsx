import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate,
  useLocation,
} from "react-router-dom";
import {
  House,
  Shield,
  Trophy,
  Users,
  Settings,
  ShieldCheck,
  ChevronDown,
  CalendarDays,
  ChartNoAxesColumn,
  Scale,
  UserRound,
  CircleHelp,
  Menu,
  X,
  Star,
  Sun,
  Moon,
  Languages,
} from "lucide-react";
import "./App.css";
import HomePage from "./HomePage";
import teamLogos from "./teamLogos.ts";
import {
  loginRequest,
  registerRequest,
  getCurrentUserRequest,
  getUserPreferences,
  updateUserPreferences,
  getTeams,
  getPlayers,
  getMatches,
} from "./api";
import { translations, type Language } from "./translations.ts";
import type { Player, Match, Team } from "./types.ts";
import AccountMenu from "./AccountMenu";

const PlayersPage = lazy(() => import("./PlayersPage"));
const PlayersRankingPage = lazy(() => import("./PlayersRankingPage"));
const PlayersCompare = lazy(() => import("./PlayersCompare"));
const MyClubPage = lazy(() => import("./MyClubPage"));
const MatchesPage = lazy(() => import("./MatchesPage"));
const StandingsPage = lazy(() => import("./StandingsPage"));
const HelpPage = lazy(() => import("./HelpPage"));
const AdminPage = lazy(() => import("./AdminPage"));
const ClubsPage = lazy(() => import("./ClubsPage"));
const ClubDetailPage = lazy(() => import("./ClubDetailPage"));
const HallOfFamePage = lazy(() => import("./HallOfFamePage"));

function AppContent() {
  const location = useLocation();
  const isClubWorldActive =
    location.pathname === "/mijn-club" || location.pathname === "/hall-of-fame";

  const isCompetitieActive = [
    "/competitie/wedstrijden",
    "/competitie/stand",
    "/competitie/clubs",
  ].some(
    (path) =>
      location.pathname === path || location.pathname.startsWith(`${path}/`),
  );

  const isSpelersActive = [
    "/spelers",
    "/spelersranglijst",
    "/spelers-vergelijken",
  ].some(
    (path) =>
      location.pathname === path || location.pathname.startsWith(`${path}/`),
  );

  const [team, setTeam] = useState(() => {
    return localStorage.getItem("favoriteTeam") || "Feyenoord";
  });

  const [accountPanel, setAccountPanel] = useState<
    "settings" | "account" | null
  >(null);
  const [showCompetitieMenu, setShowCompetitieMenu] = useState(false);
  const [showSpelersMenu, setShowSpelersMenu] = useState(false);
  const [showClubMenu, setShowClubMenu] = useState(false);
  const [language, setLanguage] = useState<Language>(() => {
    const savedLanguage = localStorage.getItem("language");

    const supportedLanguages: Language[] = ["nl", "en", "de", "fr", "sp", "pt"];

    return supportedLanguages.includes(savedLanguage as Language)
      ? (savedLanguage as Language)
      : "nl";
  });

  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem("accessToken") !== null;
  });
  const [currentUser, setCurrentUser] = useState<Awaited<
    ReturnType<typeof getCurrentUserRequest>
  > | null>(null);
  const isAuthLoading = isLoggedIn && currentUser === null;
  const currentUserId = currentUser?.id;
  const [loadedPreferences, setLoadedPreferences] = useState<{
    userId: string;
    teams: Team[];
  } | null>(null);
  const [showLoginForm, setShowLoginForm] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [isRegistering, setIsRegistering] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [registrationError, setRegistrationError] = useState("");
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [isRegisterSubmitting, setIsRegisterSubmitting] = useState(false);

  const profileMenuRef = useRef<HTMLDivElement>(null);
  const competitieMenuRef = useRef<HTMLDivElement>(null);
  const spelersMenuRef = useRef<HTMLDivElement>(null);
  const clubMenuRef = useRef<HTMLDivElement>(null);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const savedTheme = localStorage.getItem("theme");
    return savedTheme === "light" ? "light" : "dark";
  });

  type DataLoadStatus = "loading" | "ready" | "error";

  const [playersStatus, setPlayersStatus] = useState<DataLoadStatus>("loading");

  const [matchesStatus, setMatchesStatus] = useState<DataLoadStatus>("loading");

  const [teamsStatus, setTeamsStatus] = useState<DataLoadStatus>("loading");

  const [playerList, setPlayerList] = useState<Player[]>([]);

  useEffect(() => {
    async function loadPlayers() {
      try {
        const data = await getPlayers();
        setPlayerList(data);
        setPlayersStatus("ready");
      } catch (error) {
        console.error("Fout bij ophalen van spelers:", error);
        setPlayersStatus("error");
      }
    }

    loadPlayers();
  }, []);

  const [matches, setMatches] = useState<Match[]>([]);

  useEffect(() => {
    async function loadMatches() {
      try {
        const data = await getMatches();
        setMatches(data);
        setMatchesStatus("ready");
      } catch (error) {
        console.error("Fout bij ophalen van wedstrijden", error);
        setMatchesStatus("error");
      }
    }

    loadMatches();
  }, []);

  const [teams, setTeams] = useState<Team[]>([]);
  const preferencesLoaded =
    isLoggedIn &&
    currentUser !== null &&
    teamsStatus === "ready" &&
    loadedPreferences?.userId === currentUserId &&
    loadedPreferences?.teams === teams;
  useEffect(() => {
    async function loadTeams() {
      try {
        const data = await getTeams();
        setTeams(data);
        setTeamsStatus("ready");
      } catch (error) {
        console.error("Fout bij ophalen van teams", error);
        setTeamsStatus("error");
      }
    }

    loadTeams();
  }, []);

  const allDataStatuses = [playersStatus, matchesStatus, teamsStatus];

  function renderDataPage(statuses: DataLoadStatus[], page: React.ReactNode) {
    if (statuses.includes("error")) {
      return (
        <p className="data-page-status" role="alert">
          {t.error}
        </p>
      );
    }

    if (statuses.includes("loading")) {
      return (
        <p className="data-page-status" role="status">
          {t.loading}
        </p>
      );
    }
    return page;
  }

  useEffect(() => {
    localStorage.setItem("favoriteTeam", team);
  }, [team]);

  useEffect(() => {
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("language", language);
  }, [language]);

  useEffect(() => {
    if (!isLoggedIn) return;

    const expiresAt = Number(localStorage.getItem("accessTokenExpiresAt"));

    if (!Number.isFinite(expiresAt) || expiresAt <= 0) return;

    const timeout = window.setTimeout(
      () => {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("accessTokenExpiresAt");

        setCurrentUser(null);
        setIsLoggedIn(false);
      },
      Math.max(0, expiresAt - Date.now()),
    );
    return () => window.clearTimeout(timeout);
  }, [isLoggedIn]);

  useEffect(() => {
    function handleSessionExpired() {
      setCurrentUser(null);
      setIsLoggedIn(false);
    }

    window.addEventListener("session-expired", handleSessionExpired);

    return () => {
      window.removeEventListener("session-expired", handleSessionExpired);
    };
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;

    let cancelled = false;

    getCurrentUserRequest()
      .then((user) => {
        if (!cancelled) {
          setCurrentUser(user);
        }
      })
      .catch((error) => {
        if (cancelled) return;

        console.error("Gebruiker ophalen mislukt:", error);
        setCurrentUser(null);
        setIsLoggedIn(false);
        localStorage.removeItem("accessToken");
        localStorage.removeItem("accessTokenExpiresAt");
      });

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn || !currentUserId || teamsStatus !== "ready") {
      return;
    }

    let cancelled = false;
    const userId = currentUserId;

    async function loadPreferences() {
      try {
        const preferences = await getUserPreferences();

        if (cancelled) return;

        if (preferences) {
          setLanguage(preferences.language);
          setTheme(preferences.theme);

          const favoriteTeam = teams.find(
            (club) => club.id === preferences.favoriteTeamId,
          );

          if (favoriteTeam) {
            setTeam(favoriteTeam.name);
          }
        }

        setLoadedPreferences({
          userId,
          teams,
        });
      } catch (error) {
        if (!cancelled) {
          console.error("Gebruikersinstellingen ophalen mislukt:", error);
        }
      }
    }

    void loadPreferences();

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, currentUserId, teamsStatus, teams]);

  useEffect(() => {
    if (
      !isLoggedIn ||
      !currentUser ||
      !preferencesLoaded ||
      teamsStatus !== "ready"
    ) {
      return;
    }

    const favoriteTeamId = teams.find((club) => club.name === team)?.id ?? null;

    const timeout = window.setTimeout(() => {
      updateUserPreferences({
        favoriteTeamId,
        language,
        theme,
      }).catch((error) => {
        console.error("Gebruikersinstellingen opslaan mislukt:", error);
      });
    }, 500);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [
    isLoggedIn,
    currentUser,
    preferencesLoaded,
    teamsStatus,
    teams,
    team,
    language,
    theme,
  ]);
  const closeNavigationMenus = () => {
    setShowMobileMenu(false);
    setAccountPanel(null);
    setShowCompetitieMenu(false);
    setShowSpelersMenu(false);
    setShowClubMenu(false);
  };

  // Sluit de navigatiedropdowns bij het wisselen van pagina.
  // Sluit de navigatiedropdowns bij een klik buiten het menu.
  useEffect(() => {
    if (
      !showMobileMenu &&
      !accountPanel &&
      !showClubMenu &&
      !showCompetitieMenu &&
      !showSpelersMenu
    )
      return;

    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as Node;
      if (
        showMobileMenu &&
        target instanceof Element &&
        !target.closest(".mobile-header, #primary-navigation")
      ) {
        setShowMobileMenu(false);
      }
      if (!profileMenuRef.current?.contains(target)) {
        setAccountPanel(null);
      }

      if (!clubMenuRef.current?.contains(target)) {
        setShowClubMenu(false);
      }

      if (!competitieMenuRef.current?.contains(target)) {
        setShowCompetitieMenu(false);
      }

      if (!spelersMenuRef.current?.contains(target)) {
        setShowSpelersMenu(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [
    showMobileMenu,
    accountPanel,
    showClubMenu,
    showCompetitieMenu,
    showSpelersMenu,
  ]);
  /*
    Als de gebruiker uitlogt terwijl de adminpagina openstaat,
    sturen we hem terug naar Home.
  */
  useEffect(() => {
    if (
      location.pathname === "/admin" &&
      (!isLoggedIn ||
        (currentUser !== null && !currentUser.roles.includes("Admin")))
    ) {
      window.history.replaceState(null, "", "/");
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
  }, [isLoggedIn, currentUser, location.pathname]);

  const isAdmin = isLoggedIn && currentUser?.roles.includes("Admin") === true;
  const t = translations[language];
  const accountName =
    currentUser?.displayName?.trim() || currentUser?.email || "";

  const nameParts = accountName.split(/\s+/);

  const accountInitials = (
    (nameParts[0]?.charAt(0) ?? "") +
    (nameParts.length > 1 ? (nameParts.at(-1)?.charAt(0) ?? "") : "")
  ).toUpperCase();

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      setLoginError("");

      const result = await loginRequest(loginEmail, loginPassword);

      localStorage.setItem("accessToken", result.accessToken);
      localStorage.setItem(
        "accessTokenExpiresAt",
        String(Date.now() + result.expiresIn * 1000),
      );

      setIsLoggedIn(true);
      setShowLoginForm(false);
      setAccountPanel(null);

      setLoginPassword("");
    } catch {
      setLoginError(t.loginFailed);
    }
  };

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isRegisterSubmitting) return;

    setRegistrationError("");
    setRegistrationSuccess(false);
    if (loginPassword.length < 8) {
      setRegistrationError(t.passwordTooShort);
      return;
    }
    if (loginPassword !== confirmPassword) {
      setRegistrationError(t.passwordMismatch);
      return;
    }

    setIsRegisterSubmitting(true);

    try {
      await registerRequest(loginEmail.trim(), loginPassword);

      setIsRegistering(false);
      setRegistrationSuccess(true);
      setLoginError("");
      setLoginPassword("");
      setConfirmPassword("");
    } catch (error) {
      const errorKey = error instanceof Error ? error.message : "";

      switch (errorKey) {
        case "registrationInvalid":
          setRegistrationError(t.registrationInvalid);
          break;

        case "registrationRateLimited":
          setRegistrationError(t.registrationRateLimited);
          break;

        default:
          setRegistrationError(t.registrationFailed);
      }
    } finally {
      setIsRegisterSubmitting(false);
    }
  };

  return (
    <div className={`app ${theme}`}>
      <header className="mobile-header">
        <div className="mobile-header-logo">
          <span className="mobile-header-logo-icon" aria-hidden="true">
            ⚽
          </span>
          <span className="mobile-header-logo-text">Football Tracker</span>
        </div>

        <button
          type="button"
          className="mobile-header-favorite"
          aria-label={t.favoriteClub}
          onClick={() => {
            setAccountPanel("settings");
            setShowClubMenu(false);
            setShowCompetitieMenu(false);
            setShowSpelersMenu(false);
            setShowMobileMenu(true);
          }}
        >
          <Star size={20} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="mobile-header-login"
          onClick={() => {
            setAccountPanel("account");
            setShowClubMenu(false);
            setShowCompetitieMenu(false);
            setShowSpelersMenu(false);
            setShowMobileMenu(true);
          }}
        >
          {isLoggedIn ? t.profile : t.signIn}
        </button>

        <button
          type="button"
          className="mobile-header-toggle"
          aria-label={showMobileMenu ? t.closeButton : t.openButton}
          aria-controls="primary-navigation"
          aria-expanded={showMobileMenu}
          onClick={() => {
            if (showMobileMenu) {
              closeNavigationMenus();
            } else {
              setShowMobileMenu(true);
              setAccountPanel(null);
              setShowClubMenu(false);
              setShowCompetitieMenu(false);
              setShowSpelersMenu(false);
            }
          }}
        >
          {showMobileMenu ? (
            <X size={24} aria-hidden="true" />
          ) : (
            <Menu size={24} aria-hidden="true" />
          )}
        </button>
      </header>

      <nav
        id="primary-navigation"
        className={`nav ${showMobileMenu ? "mobile-menu-open" : ""}`}
        aria-label={t.mainNavigationLabel}
      >
        <NavLink
          to="/"
          end
          aria-label={t.homeAriaLabel}
          onClick={closeNavigationMenus}
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <House size={20} />
          </span>
          <span className="mobile-nav-label">{t.home}</span>
        </NavLink>

        <div className="nav-dropdown" ref={clubMenuRef}>
          <button
            type="button"
            className={`nav-dropdown-trigger ${isClubWorldActive ? "active" : ""}`}
            aria-expanded={showClubMenu}
            aria-haspopup="true"
            onClick={() => {
              setShowClubMenu((open) => !open);
              setShowCompetitieMenu(false);
              setShowSpelersMenu(false);
              setAccountPanel(null);
            }}
          >
            <span className="mobile-nav-icon" aria-hidden="true">
              {teamLogos[team] ? (
                <img className="nav-club-logo" src={teamLogos[team]} alt="" />
              ) : (
                <Shield size={20} />
              )}
            </span>

            <span className="mobile-nav-label">
              {t.clubWorld}
              <ChevronDown size={16} aria-hidden="true" />
            </span>
          </button>

          {showClubMenu && (
            <div className="nav-dropdown-content">
              <NavLink to="/mijn-club" onClick={closeNavigationMenus}>
                <Shield size={18} aria-hidden="true" />
                {t.myClub}
              </NavLink>

              <NavLink to="/hall-of-fame" onClick={closeNavigationMenus}>
                <Trophy size={18} aria-hidden="true" />
                {t.hallOfFame}
              </NavLink>
            </div>
          )}
        </div>

        <div className="nav-dropdown" ref={competitieMenuRef}>
          <button
            type="button"
            className={`nav-dropdown-trigger ${isCompetitieActive ? "active" : ""}`}
            aria-expanded={showCompetitieMenu}
            aria-haspopup="true"
            onClick={() => {
              setShowCompetitieMenu((open) => !open);
              setShowClubMenu(false);
              setShowSpelersMenu(false);
              setAccountPanel(null);
            }}
          >
            <span className="mobile-nav-icon" aria-hidden="true">
              <Trophy size={20} />
            </span>

            <span className="mobile-nav-label">
              {t.competition}
              <ChevronDown size={16} aria-hidden="true" />
            </span>
          </button>

          {showCompetitieMenu && (
            <div className="nav-dropdown-content">
              <NavLink
                to="/competitie/wedstrijden"
                onClick={closeNavigationMenus}
              >
                <CalendarDays size={18} aria-hidden="true" />
                {t.matches}
              </NavLink>

              <NavLink to="/competitie/stand" onClick={closeNavigationMenus}>
                <Trophy size={18} aria-hidden="true" />
                {t.standings}
              </NavLink>

              <NavLink to="/competitie/clubs" onClick={closeNavigationMenus}>
                <Shield size={18} aria-hidden="true" />
                {t.clubsLabel}
              </NavLink>
            </div>
          )}
        </div>

        <div className="nav-dropdown" ref={spelersMenuRef}>
          <button
            type="button"
            className={`nav-dropdown-trigger ${isSpelersActive ? "active" : ""}`}
            aria-expanded={showSpelersMenu}
            aria-haspopup="true"
            onClick={() => {
              setShowSpelersMenu((open) => !open);
              setShowClubMenu(false);
              setShowCompetitieMenu(false);
              setAccountPanel(null);
            }}
          >
            <span className="mobile-nav-icon" aria-hidden="true">
              <Users size={20} />
            </span>

            <span className="mobile-nav-label">
              {t.players}
              <ChevronDown size={16} aria-hidden="true" />
            </span>
          </button>

          {showSpelersMenu && (
            <div className="nav-dropdown-content">
              <NavLink to="/spelers" onClick={closeNavigationMenus}>
                <UserRound size={18} aria-hidden="true" />
                {t.playerStatistics}
              </NavLink>

              <NavLink to="/spelersranglijst" onClick={closeNavigationMenus}>
                <ChartNoAxesColumn size={18} aria-hidden="true" />
                {t.playersRankingTitle}
              </NavLink>

              <NavLink to="/spelers-vergelijken" onClick={closeNavigationMenus}>
                <Scale size={18} aria-hidden="true" />
                {t.playersCompareTitle}
              </NavLink>
            </div>
          )}
        </div>

        <NavLink
          className="mobile-menu-help"
          to="/help"
          onClick={closeNavigationMenus}
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <CircleHelp size={20} />
          </span>
          <span className="mobile-nav-label">{t.help}</span>
        </NavLink>

        {isAdmin && (
          <NavLink
            to="/admin"
            aria-label={t.adminAriaLabel}
            onClick={closeNavigationMenus}
          >
            <span className="mobile-nav-icon" aria-hidden="true">
              <ShieldCheck size={20} />
            </span>
            <span className="mobile-nav-label">{t.admin}</span>
          </NavLink>
        )}

        <div
          className="profile-menu"
          ref={profileMenuRef}
          onKeyDown={(event) => {
            if (event.key === "Escape" && accountPanel) {
              event.stopPropagation();

              const trigger =
                profileMenuRef.current?.querySelector<HTMLButtonElement>(
                  accountPanel === "settings"
                    ? ".settings-trigger"
                    : ".account-trigger",
                );

              setAccountPanel(null);
              trigger?.focus();
            }
          }}
        >
          <div className="account-navigation">
            <button
              type="button"
              className="settings-trigger"
              aria-label={t.settings}
              title={t.settings}
              aria-expanded={accountPanel === "settings"}
              onClick={() => {
                setAccountPanel((previous) =>
                  previous === "settings" ? null : "settings",
                );
                setShowClubMenu(false);
                setShowCompetitieMenu(false);
                setShowSpelersMenu(false);
              }}
            >
              <Settings size={21} aria-hidden="true" />
              <span className="account-navigation-label">{t.settings}</span>
            </button>

            <button
              type="button"
              className="account-trigger"
              aria-label={isLoggedIn ? t.profile : t.signIn}
              aria-expanded={accountPanel === "account"}
              onClick={() => {
                setAccountPanel((previous) =>
                  previous === "account" ? null : "account",
                );
                setShowClubMenu(false);
                setShowCompetitieMenu(false);
                setShowSpelersMenu(false);
              }}
            >
              <span className="account-trigger-avatar" aria-hidden="true">
                {isLoggedIn && accountInitials ? (
                  accountInitials
                ) : (
                  <UserRound size={20} />
                )}
              </span>

              <span className="account-navigation-label">
                {isLoggedIn ? t.profile : t.signIn}
              </span>

              <ChevronDown size={16} aria-hidden="true" />
            </button>
          </div>

          {accountPanel === "account" && (
            <div className="profile-menu-dropdown account-dropdown">
              <div className="profile-menu-section">
                {isLoggedIn ? (
                  currentUser ? (
                    <AccountMenu
                      key={currentUser.id}
                      user={currentUser}
                      initials={accountInitials}
                      language={language}
                      onLogout={() => {
                        localStorage.removeItem("accessToken");
                        localStorage.removeItem("accessTokenExpiresAt");
                        setIsLoggedIn(false);
                        setLoadedPreferences(null);
                        setCurrentUser(null);
                        closeNavigationMenus();
                      }}
                      onProfileUpdated={(profile) => {
                        setCurrentUser((previous) =>
                          previous?.id === currentUser.id
                            ? { ...previous, ...profile }
                            : previous,
                        );
                      }}
                    />
                  ) : (
                    <p role="status">{t.loading}</p>
                  )
                ) : (
                  <>
                    <span>{t.notLoggedIn}</span>

                    {showLoginForm ? (
                      <form
                        onSubmit={isRegistering ? handleRegister : handleLogin}
                      >
                        {isRegistering && <strong>{t.createAccount}</strong>}

                        <input
                          type="email"
                          placeholder={t.emailAddress}
                          aria-label={t.emailAddress}
                          autoComplete="email"
                          value={loginEmail}
                          onChange={(event) =>
                            setLoginEmail(event.target.value)
                          }
                          disabled={isRegisterSubmitting}
                          required
                        />

                        <input
                          type="password"
                          placeholder={t.password}
                          aria-label={t.password}
                          autoComplete={
                            isRegistering ? "new-password" : "current-password"
                          }
                          value={loginPassword}
                          onChange={(event) =>
                            setLoginPassword(event.target.value)
                          }
                          disabled={isRegisterSubmitting}
                          required
                        />

                        {isRegistering && (
                          <input
                            type="password"
                            placeholder={t.confirmPassword}
                            aria-label={t.confirmPassword}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(event) =>
                              setConfirmPassword(event.target.value)
                            }
                            disabled={isRegisterSubmitting}
                            required
                          />
                        )}

                        {isRegistering
                          ? registrationError && (
                              <p role="alert">{registrationError}</p>
                            )
                          : loginError && <p role="alert">{loginError}</p>}

                        {!isRegistering && registrationSuccess && (
                          <p role="status">{t.registrationSuccess}</p>
                        )}

                        <button type="submit" disabled={isRegisterSubmitting}>
                          {isRegistering ? t.register : t.signIn}
                        </button>

                        <button
                          type="button"
                          disabled={isRegisterSubmitting}
                          onClick={() => {
                            setIsRegistering(!isRegistering);
                            setLoginError("");
                            setRegistrationError("");
                            setRegistrationSuccess(false);
                            setLoginPassword("");
                            setConfirmPassword("");
                          }}
                        >
                          {isRegistering ? t.alreadyHaveAccount : t.noAccount}
                        </button>

                        <button
                          type="button"
                          disabled={isRegisterSubmitting}
                          onClick={() => {
                            setShowLoginForm(false);
                            setIsRegistering(false);
                            setLoginPassword("");
                            setConfirmPassword("");
                            setLoginError("");
                            setRegistrationError("");
                            setRegistrationSuccess(false);
                          }}
                        >
                          {t.cancel}
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowLoginForm(true)}
                      >
                        {t.signIn}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {accountPanel === "settings" && (
            <div className="profile-menu-dropdown settings-dropdown">
              <div className="settings-menu-header">
                <Settings size={21} aria-hidden="true" />
                <h3>{t.settings}</h3>
              </div>

              <div className="settings-menu-section">
                <label htmlFor="settings-team">
                  <Star size={17} aria-hidden="true" />
                  {t.favoriteClub}
                </label>

                <div className="settings-team-selector">
                  {teamLogos[team] && (
                    <img
                      src={teamLogos[team]}
                      alt=""
                      className="settings-team-logo"
                    />
                  )}

                  <select
                    id="settings-team"
                    value={team}
                    disabled={teamsStatus !== "ready" || !teams.length}
                    onChange={(event) => setTeam(event.target.value)}
                  >
                    {!teams.some((club) => club.name === team) && (
                      <option value={team} disabled>
                        {team || "—"}
                      </option>
                    )}

                    {[...teams]
                      .sort((a, b) => a.name.localeCompare(b.name, "nl"))
                      .map((club) => (
                        <option key={club.id} value={club.name}>
                          {club.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="settings-menu-section">
                <label htmlFor="settings-language">
                  <Languages size={17} aria-hidden="true" />
                  {t.language}
                </label>

                <select
                  id="settings-language"
                  value={language}
                  onChange={(event) =>
                    setLanguage(event.target.value as Language)
                  }
                >
                  <option value="nl">🇳🇱 {t.languageDutch}</option>
                  <option value="en">🇬🇧 {t.languageEnglish}</option>
                  <option value="de">🇩🇪 {t.languageGerman}</option>
                  <option value="fr">🇫🇷 {t.languageFrench}</option>
                  <option value="sp">🇪🇸 {t.languageSpanish}</option>
                  <option value="pt">🇵🇹 {t.languagesPortuguese}</option>
                </select>
              </div>

              <div className="settings-menu-section">
                <span className="settings-menu-label">{t.theme}</span>

                <div
                  className="settings-theme-selector"
                  role="group"
                  aria-label={t.theme}
                >
                  <button
                    type="button"
                    className={theme === "light" ? "active" : ""}
                    aria-pressed={theme === "light"}
                    onClick={() => setTheme("light")}
                  >
                    <Sun size={18} aria-hidden="true" />
                    {t.light}
                  </button>

                  <button
                    type="button"
                    className={theme === "dark" ? "active" : ""}
                    aria-pressed={theme === "dark"}
                    onClick={() => setTheme("dark")}
                  >
                    <Moon size={18} aria-hidden="true" />
                    {t.dark}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>
      <Suspense
        fallback={
          <p className="data-page-status" role="status">
            {t.loading}
          </p>
        }
      >
        <Routes>
          <Route
            path="/"
            element={renderDataPage(
              [matchesStatus, playersStatus],
              <HomePage
                matches={matches}
                playerList={playerList}
                team={team}
                language={language}
              />,
            )}
          />

          <Route
            path="/mijn-club"
            element={renderDataPage(
              [teamsStatus],
              <MyClubPage team={team} language={language} teams={teams} />,
            )}
          />

          <Route
            path="/hall-of-fame"
            element={renderDataPage(
              [teamsStatus],
              <HallOfFamePage team={team} teams={teams} language={language} />,
            )}
          />

          <Route
            path="/dashboard"
            element={<Navigate to="/mijn-club" replace />}
          />

          <Route
            path="/competitie/wedstrijden"
            element={renderDataPage(
              [matchesStatus],
              <MatchesPage matches={matches} team={team} language={language} />,
            )}
          />

          <Route
            path="/competitie/stand"
            element={renderDataPage(
              [teamsStatus, matchesStatus],
              <StandingsPage
                teams={teams}
                matches={matches}
                team={team}
                language={language}
              />,
            )}
          />

          <Route
            path="/spelers"
            element={renderDataPage(
              [playersStatus, teamsStatus],
              <PlayersPage
                playerList={playerList}
                teams={teams}
                language={language}
              />,
            )}
          />

          <Route
            path="/spelersranglijst"
            element={renderDataPage(
              [playersStatus, teamsStatus],
              <PlayersRankingPage
                playerList={playerList}
                teams={teams}
                language={language}
              />,
            )}
          />

          <Route
            path="/spelers-vergelijken"
            element={renderDataPage(
              [playersStatus, teamsStatus],
              <PlayersCompare
                playerList={playerList}
                teams={teams}
                language={language}
              />,
            )}
          />

          <Route
            path="/admin"
            element={
              isAuthLoading ? (
                <p className="data-page-status" role="status">
                  {t.loading}
                </p>
              ) : isAdmin ? (
                renderDataPage(
                  allDataStatuses,
                  <AdminPage
                    role="admin"
                    language={language}
                    playersCount={playerList.length}
                    matchesCount={matches.length}
                    teamsCount={teams.length}
                    playerList={playerList}
                    setPlayerList={setPlayerList}
                    matches={matches}
                    setMatches={setMatches}
                    team={team}
                    teams={teams}
                    setTeams={setTeams}
                  />,
                )
              ) : (
                <Navigate to="/" replace />
              )
            }
          />

          <Route
            path="/help"
            element={<HelpPage isAdmin={isAdmin} language={language} />}
          />

          <Route
            path="/competitie/clubs"
            element={renderDataPage(
              [teamsStatus],
              <ClubsPage
                teams={teams}
                favoriteTeam={team}
                onSetFavorite={setTeam}
                language={language}
              />,
            )}
          />

          <Route
            path="/competitie/clubs/:clubId"
            element={renderDataPage(
              allDataStatuses,
              <ClubDetailPage
                teams={teams}
                matches={matches}
                playerList={playerList}
                favoriteTeam={team}
                onSetFavorite={setTeam}
                language={language}
              />,
            )}
          />
        </Routes>
      </Suspense>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
