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
export type ClubTrophy = {
  type: TrophyType;
  years: number[];
};

export type ClubHistory = {
  founded: string;
  city: string;
  stadium: string;
  trophies: ClubTrophy[];
};

export const clubHistory: Partial<Record<string, ClubHistory>> = {
  Feyenoord: {
    founded: "1908-07-19",
    city: "Rotterdam",
    stadium: "De Kuip",

    trophies: [
      {
        type: "leagueTitle",
        years: [
          1924, 1928, 1936, 1938,
          1940, 1961, 1962, 1965,
          1969, 1971, 1974, 1984,
          1993, 1999, 2017, 2023,
        ],
      },
      {
        type: "knvbCup",
        years: [
          1930, 1935, 1965, 1969,
          1980, 1984, 1991, 1992,
          1994, 1995, 2008, 2016,
          2018, 2024,
        ],
      },
      {
        type: "dutchSuperCup",
        years: [1991, 1999, 2017, 2018, 2024],
      },
      {
        type: "europeanCup",
        years: [1970],
      },
      {
        type: "uefaCup",
        years: [1974, 2002],
      },
      {
        type: "intercontinentalCup",
        years: [1970],
      },
    ],
  },
};