import type { Language } from "./translations";

export type PlayerPosition =
  | "GK"
  | "CB"
  | "LB"
  | "RB"
  | "LWB"
  | "RWB"
  | "CDM"
  | "CM"
  | "CAM"
  | "LM"
  | "RM"
  | "LW"
  | "RW"
  | "CF"
  | "ST";
export type Player = {
  id: number;
  firstname: string;
  lastname: string;
  team: string;
  position: PlayerPosition;
  number: number;

  goals: number | null;
  assists: number | null;
  matches: number | null;
  minutesPlayed: number | null;

  tackles: number | null;
  interceptions: number | null;
  blocks: number | null;
  clearances: number | null;
  duelsWon: number | null;
  fouls: number | null;

  cleanSheets: number | null;
  saves: number | null;
  oneVSOneSaves: number | null;
  penaltySaves: number | null;
  goalsConceded: number | null;
};

export type Match = {
  id: number;
  home: string;
  away: string;
  homeGoals: number | null;
  awayGoals: number | null;
  date: string;
  matchday: number;
  venue?: string | null;
  city?: string | null;
  attendance?: number | null;
  homeLineup: string | null;
  awayLineup: string | null;
};

export type Team = {
  id: number;
  name: string;
};
export type LineupPlayer = {
  player_id: string;
  name: string;
  jersey: number | null;
  position?: string | null;
  formation_place?: number | null;
  minute_on?: number | null;
  minute_off?: number | null;
  goals?: number;
  assists?: number;
  yellow_cards?: number;
  red_cards?: number;
};

export type TeamLineup = {
  team_id: string;
  abbrev: string;
  formation: string;
  starting_xi: LineupPlayer[];
  substitutes_used: LineupPlayer[];
  unused_substitutes: LineupPlayer[];
};
export type AuditLog = {
  id: number;
  userId: string;
  userEmail: string;
  action: string;
  entityType: string;
  entityId: number;
  oldValues: string | null;
  newValues: string | null;
  createdAt: string;
};
export type ClubProfileTranslation = { 
  language: Language; 
  history: string | null;
  culture: string | null; 
  historySourceUrl: string | null;
  cultureSourceUrl: string | null;
};
export type ClubProfile = {
  teamId: number;
  foundedDate: string | null;
  city: string | null;
  stadium: string | null;
  stadiumImagePath: string | null;
  stadiumCapacity: number | null;
  stadiumOpenedYear: number | null;
  nickname: string | null;
  clubColors: string | null;
  websiteUrl: string | null;
  translations: ClubProfileTranslation[];
};

export type ClubTrophy = {
  id: number;
  teamId: number;
  trophyType: string;
  year: number;
  sourceUrl: string | null;
};
export type ClubMilestoneTranslation = {
  language: Language;
  title: string;
  description: string | null;
};

export type ClubMilestone = {
  id: number;
  teamId: number;
  year: number;
  sourceUrl: string | null;
  translations: ClubMilestoneTranslation[];
};

export type ClubMilestoneInput = Omit<
  ClubMilestone,
  "id" | "teamId"
>;
export type ClubLegendTranslation = {
  language: Language;
  role: string | null;
  description: string;
};

export type ClubLegend = {
  id: number;
  teamId: number;
  name: string;
  firstYear: number | null;
  lastYear: number | null;
  imagePath: string | null;
  sourceUrl: string | null;
  translations: ClubLegendTranslation[];
};

export type ClubLegendInput = Omit<
  ClubLegend,
  "id" | "teamId"
>;
export type ClubHistory = {
  teamId: number;
  profile: ClubProfile | null;
  trophies: ClubTrophy[];
  milestones: ClubMilestone[];
  legends: ClubLegend[];
};

export type ClubProfileInput = Omit<ClubProfile, "teamId">;

export type ClubTrophyInput = Omit<ClubTrophy, "id" | "teamId">;