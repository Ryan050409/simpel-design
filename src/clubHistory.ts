export const trophyTypes = [
  "leagueTitle",
  "knvbCup",
  "dutchSuperCup",
  "firstDivision",
  "europeanCup",
  "cupWinnersCup",
  "uefaCup",
  "conferenceLeague",
  "uefaSuperCup",
  "intercontinentalCup",
  "clubWorldCup",
] as const;

export type TrophyType = (typeof trophyTypes)[number];