import type { Match, Team } from "./types";
import type { Language } from "./translations";

export function hasValidScore(match: Match): match is Match & {
  homeGoals: number;
  awayGoals: number;
} {
  return (
    match.homeGoals !== null &&
    match.awayGoals !== null &&
    Number.isInteger(match.homeGoals) &&
    Number.isInteger(match.awayGoals) &&
    match.homeGoals >= 0 &&
    match.awayGoals >= 0
  );
}

export function isUpcomingMatch(match: Match, now: Date): boolean {
  const timestamp = Date.parse(match.date);

  if (
    !Number.isFinite(timestamp) ||
    match.homeGoals !== null ||
    match.awayGoals !== null
  ) {
    return false;
  }

  const matchDate = new Date(timestamp);
  const today = new Date(now);

  today.setHours(0, 0, 0, 0);

  const hasKickoffTime =
    matchDate.getHours() !== 0 || matchDate.getMinutes() !== 0;

  return timestamp >= (hasKickoffTime ? now.getTime() : today.getTime());
}
type Standing = {
  id: number,
  name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
};

export function createStandings(teams: Team[], matches: Match[]): Standing[] {
  const standings = new Map<string, Standing>();

  teams.forEach((team) => {
    standings.set(team.name, {
      id: team.id,
      name: team.name,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
    });
  });

  matches.filter(hasValidScore).forEach((match) => {
    const home = standings.get(match.home);
    const away = standings.get(match.away);

    if (!home || !away || home.name === away.name) return;

    home.played += 1;
    away.played += 1;

    home.goalsFor += match.homeGoals;
    home.goalsAgainst += match.awayGoals;

    away.goalsFor += match.awayGoals;
    away.goalsAgainst += match.homeGoals;

    if (match.homeGoals > match.awayGoals) {
      home.won += 1;
      away.lost += 1;
      home.points += 3;
    } else if (match.homeGoals < match.awayGoals) {
      away.won += 1;
      home.lost += 1;
      away.points += 3;
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.points += 1;
      away.points += 1;
    }
  });

  return Array.from(standings.values())
    .map((club) => ({
      ...club,
      goalDifference: club.goalsFor - club.goalsAgainst,
    }))
    .sort(
      (a, b) =>
        b.points - a.points ||
        a.played - b.played ||
        b.goalDifference - a.goalDifference ||
        b.goalsFor - a.goalsFor ||
        a.name.localeCompare(b.name),
    );
}
export function getLocale(language: Language) {
  const locales: Record<Language, string> = {
    nl: "nl-NL",
    en: "en-GB",
    de: "de-DE",
    fr: "fr-FR",
    sp: "es-ES",
    pt: "pt-PT",
  };

  return locales[language];
}

export function formatMatchDate(
  date: string,
  language: Language,
  compact = false,
) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "—";
  }

  const hasKickoffTime =
    parsedDate.getHours() !== 0 || parsedDate.getMinutes() !== 0;

  return new Intl.DateTimeFormat(getLocale(language), {
    ...(compact ? {} : { weekday: "short" }),
    day: "numeric",
    month: compact ? "short" : "long",
    year: "numeric",
    ...(hasKickoffTime && {
      hour: "2-digit",
      minute: "2-digit",
    }),
  }).format(parsedDate);
}
