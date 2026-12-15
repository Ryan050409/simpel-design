import { useEffect, useRef, useState } from "react";
import { getAuditLogs } from "./api";
import type { AuditLog, Team } from "./types";
import { translations, type Language } from "./translations";
import { getLocale } from "./matchUtils";
const PAGE_SIZE = 15;


function parseValues(value: string | null): Record<string, unknown> {
  if (!value) return {};

  try {
    const parsed = JSON.parse(value);

    return parsed && typeof parsed === "object" ? parsed : { Gegevens: parsed };
  } catch {
    return { Gegevens: value };
  }
}

function formatValue(value: unknown, language: Language): string {
  const t = translations[language];

  if (value === null || value === undefined) return "—";
  if (value === "") return `(${t.auditLogEmpty})`;
  if (typeof value === "boolean") {
    return value ? t.auditLogYes : t.auditLogNo;
  }
  if (typeof value === "object") return JSON.stringify(value);

  return String(value);
}

function formatDate(value: string, language: Language) {
  const utcValue = /Z$|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}Z`;

  const date = new Date(utcValue);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(getLocale(language));
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function getTrophyLabel(value: string, language: Language): string {
  const t = translations[language];
  const labels: Record<string, string> = {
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
    secondDivision: t.trophySecondDivision,
    regionalTitle: t.trophyRegionalTitle,
    intertotoCup: t.trophyIntertotoCup,
  };

  return Object.prototype.hasOwnProperty.call(labels, value)
    ? labels[value]
    : value;
}

function getChanges(log: AuditLog, language: Language) {
  const t = translations[language];

  const fieldLabels: Record<string, string> = {
    Id: "ID",
    Name: t.auditLogName,
    Firstname: t.playerFirstName,
    Lastname: t.playerLastName,
    Team: t.rankingClubLabel,
    Position: t.playerPosition,
    Number: t.playerNumber,
    Home: t.matchHomeTeam,
    Away: t.matchAwayTeam,
    HomeGoals: t.homeGoals,
    AwayGoals: t.awayGoals,
    Date: t.dateLabel,
    Matchday: t.matchdayLabel,
    Goals: t.goalsStat,
    Assists: t.assistsStat,
    Matches: t.matchesStat,
    MinutesPlayed: t.minutesStat,
    Tackles: t.tacklesStat,
    Interceptions: t.interceptionsStat,
    Blocks: t.blocksStat,
    Clearances: t.clearancesStat,
    DuelsWon: t.duelsWonStat,
    Fouls: t.foulsStat,
    CleanSheets: t.cleanSheetsStat,
    Saves: t.savesStat,
    OneVSOneSaves: t.oneVsOneSavesStat,
    PenaltySaves: t.penaltySavesStat,
    GoalsConceded: t.goalsConcededStat,
    Venue: t.auditLogVenue,
    City: t.auditLogCity,
    Attendance: t.auditLogAttendance,
    LogoPath: t.auditLogLogo,
    ExternalGameId: t.auditLogExternalId,
    HomeLineup: t.auditLogHomeLineup,
    AwayLineup: t.auditLogAwayLineup,
    TeamId: `${t.rankingClubLabel} (ID)`,
    FoundedDate: t.clubFoundedDate,
    Stadium: t.clubStadium,
    StadiumImagePath: t.clubStadiumImage,
    StadiumCapacity: t.clubStadiumCapacity,
    StadiumOpenedYear: t.clubStadiumOpenedYear,
    Nickname: t.clubNickname,
    ClubColors: t.clubColors,
    WebsiteUrl: t.clubWebsite,
    TrophyType: t.clubTrophyType,
    Year: t.clubTrophyYear,
    SourceUrl: t.clubTrophySource,
    FirstYear: t.clubLegendFirstYear,
    LastYear: t.clubLegendLastYear,
    ImagePath: t.clubLegendImage,
    Gegevens: t.auditLogData,
  };

  const languageLabels: Record<string, string> = {
    nl: t.languageDutch,
    en: t.languageEnglish,
    de: t.languageGerman,
    fr: t.languageFrench,
    sp: t.languageSpanish,
    pt: t.languagesPortuguese,
  };

  const translationFields = {
    History: t.clubHistory,
    Culture: t.clubCulture,
    HistorySourceUrl: `${t.clubHistory} – ${t.clubTrophySource}`,
    CultureSourceUrl: `${t.clubCulture} – ${t.clubTrophySource}`,
    Title: t.clubMilestoneTitle,
    Description: t.clubMilestoneDescription,
    Role: t.clubLegendRole,
  };

  function flattenTranslations(values: Record<string, unknown>) {
    const result = { ...values };

    if (!Array.isArray(values.Translations)) {
      return result;
    }

    delete result.Translations;

    for (const item of values.Translations) {
      if (!item || typeof item.Language !== "string") continue;

      const languageCode = item.Language;

      const languageLabel =
        languageLabels[languageCode]?.trim() ?? languageCode;

      for (const [field, label] of Object.entries(translationFields)) {
        const key = `Translations ${languageCode} ${field}`;

        fieldLabels[key] = `${label} (${languageLabel})`;

        if (item[field] != null) {
          result[key] = item[field];
        }
      }
    }

    return result;
  }

  const oldValues = flattenTranslations(parseValues(log.oldValues));
  const newValues = flattenTranslations(parseValues(log.newValues));

  const keys = [
    ...new Set([...Object.keys(oldValues), ...Object.keys(newValues)]),
  ];

  function formatFieldValue(key: string, value: unknown) {
    if (key === "TrophyType" && typeof value === "string" && value !== "") {
      return getTrophyLabel(value, language);
    }

    return formatValue(value, language);
  }

  return keys
    .filter(
      (key) =>
        JSON.stringify(oldValues[key]) !== JSON.stringify(newValues[key]),
    )
    .map((key) => ({
      key,
      label: fieldLabels[key] ?? key,
      oldValue: formatFieldValue(key, oldValues[key]),
      newValue: formatFieldValue(key, newValues[key]),
    }));
}

type AuditLogPanelProps = {
  refreshKey: number;
  language: Language;
  teams: Team[];
};

export default function AuditLogPanel({
  refreshKey,
  language,
  teams,
}: AuditLogPanelProps) {
  const t = translations[language];

  function getEntityName(log: AuditLog): string {
    const values = parseValues(log.newValues ?? log.oldValues);

    switch (log.entityType) {
      case "Team":
        return String(values.Name ?? `#${log.entityId}`);

      case "Player":
        return (
          `${values.Firstname ?? ""} ${values.Lastname ?? ""}`.trim() ||
          `#${log.entityId}`
        );

      case "Match":
        return `${values.Home ?? "?"} - ${values.Away ?? "?"}`;
        case "ClubLegend": {
  const clubName =
    teams.find((team) => team.id === values.TeamId)?.name ??
    `#${values.TeamId ?? "—"}`;

  return `${clubName} - ${values.Name ?? `#${log.entityId}`}`;
}
      case "ClubMilestone": {
        const clubName =
          teams.find((team) => team.id === values.TeamId)?.name ??
          `#${values.TeamId ?? "—"}`;

        const items = Array.isArray(values.Translations)
          ? values.Translations
          : [];

        const title =
          items.find((item) => item?.Language === language)?.Title ??
          items[0]?.Title ??
          t.clubTimeline;

        return `${clubName} - ${title} (${values.Year ?? "—"})`;
      }
      case "ClubProfile":
      case "ClubTrophy": {
        const teamId =
          values.TeamId ??
          (log.entityType === "ClubProfile" ? log.entityId : null);
        const clubName =
          teams.find((team) => team.id === teamId)?.name ??
          (teamId === null ? "—" : `#${teamId}`);

        if (log.entityType === "ClubProfile") return clubName;

        const trophy = getTrophyLabel(
          String(values.TrophyType ?? "—"),
          language,
        );

        return `${clubName} - ${trophy} (${values.Year ?? "—"})`;
      }

      default:
        return `#${log.entityId}`;
    }
  }

  const actionLabels: Record<string, string> = {
    Create: t.auditLogCreated,
    Update: t.auditLogUpdated,
    Delete: t.auditLogDeleted,
    BulkCreate: t.auditLogBulkCreated,
    BulkUpdate: t.auditLogBulkUpdated,
    Sync: t.auditLogSynced,
    Rollback: t.auditLogRestored,
  };

  const entityLabels: Record<string, string> = {
    Match: capitalize(t.dashboardMatchSingular),
    Player: capitalize(t.player),
    Team: t.rankingClubLabel,
    ClubProfile: capitalize(t.clubProfile.toLowerCase()),
    ClubMilestone: t.clubTimeline,
    ClubLegend: t.clubLegends,
    ClubTrophy: t.clubTrophies,

  };

  const [logs, setLogs] = useState<AuditLog[]>([]);
const [manualRefresh, setManualRefresh] = useState(0);

const [loadResult, setLoadResult] = useState<{
  refreshKey: number;
  manualRefresh: number;
  error: boolean;
} | null>(null);

const loading =
  loadResult?.refreshKey !== refreshKey ||
  loadResult?.manualRefresh !== manualRefresh;

const error = !loading && loadResult?.error === true;

  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [entityFilter, setEntityFilter] = useState("");
  const [page, setPage] = useState(1);

  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let cancelled = false;
  async function loadAuditLogs() {
      try {
      const data = await getAuditLogs();

      if (cancelled) return;

      setLogs(data);
      setPage(1);
      setLoadResult({ 
        refreshKey,
        manualRefresh,
        error: false,
      });
    } catch (err) {
      if (cancelled) return;

      console.error(err);

      setLoadResult ({ 
        refreshKey,
        manualRefresh,
        error: true,
      });
    }
  }

  void loadAuditLogs();

  return () => { 
    cancelled = true;
  };
}, [refreshKey, manualRefresh]);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (selectedLog && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [selectedLog]);

  const filteredLogs = logs.filter((log) => {
    const query = search.trim().toLowerCase();

    const matchesSearch = [
      log.userEmail,
      log.action,
      actionLabels[log.action],
      log.entityType,
      entityLabels[log.entityType],
      String(log.entityId),
      getEntityName(log),
    ].some((value) => value?.toLowerCase().includes(query));

    return (
      matchesSearch &&
      (!actionFilter || log.action === actionFilter) &&
      (!entityFilter || log.entityType === entityFilter)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));

  const currentPage = Math.min(page, totalPages);

  const visibleLogs = filteredLogs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const changes = selectedLog ? getChanges(selectedLog, language) : [];

  return (
    <section className="audit-log-panel">
      <div className="audit-log-header">
        <div>
          <h2>{t.auditLogTitle}</h2>
          <p>{t.auditLogDescription}</p>
        </div>

        <button
          type="button"
          className="admin-primary-button"
          onClick={() => setManualRefresh((previous) => previous + 1)}
          disabled={loading}
        >
          {t.auditLogRefresh}
        </button>
      </div>

      <div className="audit-log-filters">
        <label>
          {t.search}
          <input
            type="search"
            placeholder={t.auditLogSearchPlaceholder}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </label>

        <label>
          {t.auditLogAction}
          <select
            value={actionFilter}
            onChange={(event) => {
              setActionFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="">{t.auditLogAllActions}</option>

            {Object.entries(actionLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label>
          {t.auditLogEntity}
          <select
            value={entityFilter}
            onChange={(event) => {
              setEntityFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="">{t.auditLogAllEntities}</option>

            {Object.entries(entityLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="audit-log-button"
          onClick={() => {
            setSearch("");
            setActionFilter("");
            setEntityFilter("");
            setPage(1);
          }}
        >
          {t.auditLogClearFilters}
        </button>
      </div>

      {loading && <p role="status">{t.auditLogLoading}</p>}
      {error && <p role="alert">{t.auditLogError}</p>}

      {!loading && !error && (
        <>
          <p className="audit-log-count" aria-live="polite">
            {filteredLogs.length} {t.ofMatches} {logs.length}{" "}
            {t.auditLogActivities}
          </p>

          {filteredLogs.length === 0 ? (
            <div className="admin-empty-state">
              <strong>{t.auditLogNoResults}</strong>
              <p>{t.auditLogNoResultsDescription}</p>
            </div>
          ) : (
            <>
              <div className="audit-log-table-wrapper">
                <table className="audit-log-table">
                  <thead>
                    <tr>
                      <th scope="col">{t.auditLogDateTime}</th>
                      <th scope="col">{t.auditLogUser}</th>
                      <th scope="col">{t.auditLogAction}</th>
                      <th scope="col">{t.auditLogEntity}</th>
                      <th scope="col">{t.auditLogName}</th>
                      <th scope="col">{t.auditLogDetails}</th>
                    </tr>
                  </thead>

                  <tbody>
                    {visibleLogs.map((log) => (
                      <tr key={log.id}>
                        <td>{formatDate(log.createdAt, language)}</td>
                        <td>{log.userEmail || log.userId || "—"}</td>

                        <td>
                          <span
                            className={`audit-action audit-action-${log.action.toLowerCase()}`}
                          >
                            {actionLabels[log.action] ?? log.action}
                          </span>
                        </td>

                        <td>
                          {entityLabels[log.entityType] ?? log.entityType}
                        </td>

                        <td>{getEntityName(log)}</td>

                        <td>
                          <button
                            type="button"
                            className="audit-log-button"
                            aria-label={`${t.auditLogViewChange} ${getEntityName(log)}`}
                            onClick={() => setSelectedLog(log)}
                          >
                            {t.auditLogView}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="audit-log-pagination">
                <button
                  type="button"
                  className="audit-log-button"
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  {t.previous}
                </button>

                <span>
                  {t.auditLogPage} {currentPage} {t.ofMatches} {totalPages}
                </span>

                <button
                  type="button"
                  className="audit-log-button"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  {t.next}
                </button>
              </div>
            </>
          )}
        </>
      )}

      <dialog
        ref={dialogRef}
        className="audit-log-modal"
        aria-labelledby="audit-log-modal-title"
        onClose={() => setSelectedLog(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            dialogRef.current?.close();
          }
        }}
      >
        {selectedLog && (
          <div className="audit-log-modal-content">
            <div className="audit-log-modal-header">
              <div>
                <h2 id="audit-log-modal-title">{t.auditLogChangeDetails}</h2>
                <p>{getEntityName(selectedLog)}</p>
              </div>

              <button
                type="button"
                className="audit-log-modal-close"
                aria-label={t.close}
                onClick={() => dialogRef.current?.close()}
              >
                ×
              </button>
            </div>

            <div className="audit-log-modal-info">
              <p>
                <strong>{t.auditLogUser}:</strong>{" "}
                {selectedLog.userEmail || selectedLog.userId || "—"}
              </p>

              <p>
                <strong>{t.dateLabel}:</strong>{" "}
                {formatDate(selectedLog.createdAt, language)}
              </p>

              <p>
                <strong>{t.auditLogAction}:</strong>{" "}
                {actionLabels[selectedLog.action] ?? selectedLog.action}
              </p>

              <p>
                <strong>ID:</strong> {selectedLog.entityId}
              </p>
            </div>

            <h3>
              {t.auditLogChangedFields} ({changes.length})
            </h3>

            <div className="audit-log-table-wrapper">
              <table className="audit-log-table audit-changes-table">
                <thead>
                  <tr>
                    <th scope="col">{t.auditLogField}</th>
                    <th scope="col">{t.auditLogOldValue}</th>
                    <th scope="col">{t.auditLogNewValue}</th>
                  </tr>
                </thead>

                <tbody>
                  {changes.map((change) => (
                    <tr key={change.key}>
                      <th scope="row">{change.label}</th>

                      <td className="audit-old-value">{change.oldValue}</td>

                      <td className="audit-new-value">{change.newValue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
