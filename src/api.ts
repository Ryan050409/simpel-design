import type {
  Team,
  Player,
  Match,
  AuditLog,
  ClubHistory,
  ClubProfile,
  ClubTrophy,
  ClubProfileInput,
  ClubTrophyInput,
  ClubMilestone,
  ClubMilestoneInput,
  ClubLegend,
  ClubLegendInput,
} from "./types";
import type { Language } from "./translations";

const API_URL = 
import.meta.env.VITE_API_URL || "http://localhost:5001/api";
async function  apiFetch(url: string, options?: RequestInit) {
  const response = await fetch(url, options);

  const token = localStorage.getItem("accessToken");
  const authorization = new Headers(options?.headers)
    .get("Authorization");

  if (
    response.status === 401 &&
    token &&
    authorization === `Bearer ${token}`
  ) {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("accessTokenExpiresAt");

    window.dispatchEvent(new Event("session-expired"));
  }

  return response;
}
//Teams ophalen uit database //
export async function getTeams(): Promise<Team[]> {
  const response = await apiFetch(`${API_URL}/Teams`);

  if (!response.ok) {
    throw new Error("Teams ophalen is mislukt");
  }

  return response.json();
}
//Team aanmaken //
export async function createTeamRequest(name: string): Promise<Team> {
  const token = localStorage.getItem("accessToken");

  const response = await apiFetch(`${API_URL}/Teams`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    throw new Error(`Team toevoegen is mislukt (${response.status}).`);
  }
  return response.json();
}
//Teams verwijderen //

export async function deleteTeamRequest(id: number): Promise<void> {
  const token = localStorage.getItem("accessToken");

  const response = await apiFetch(`${API_URL}/Teams/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Team verwijderen is mislukt.");
  }
}

//Spelers ophalen uit database //
export async function getPlayers(): Promise<Player[]> {
  const response = await apiFetch(`${API_URL}/Players`);

  if (!response.ok) {
    throw new Error("Spelers ophalen is mislukt.");
  }

  return response.json();
}
//Spelers aanmaken //

export async function createPlayerRequest(
  player: Omit<Player, "id">,
): Promise<Player> {
  const token = localStorage.getItem("accessToken");

  const response = await apiFetch(`${API_URL}/Players`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(player),
  });

  if (!response.ok) {
    throw new Error("Speler toevoegen is mislukt.");
  }

  return response.json();
}

//Spelers verwijderen //

export async function deletePlayerRequest(id: number): Promise<void> {
  const token = localStorage.getItem("accessToken");

  const response = await apiFetch(`${API_URL}/Players/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Speler verwijderen is mislukt.");
  }
}

//Spelers updaten //

export async function updatePlayerRequest(
  id: number,
  player: Omit<Player, "id">,
): Promise<Player> {
  const token = localStorage.getItem("accessToken");

  const response = await apiFetch(`${API_URL}/Players/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(player),
  });

  if (!response.ok) {
    throw new Error("Speler aanpassen is mislukt.");
  }

  return response.json();
}

// Wedstrijden ophalen uit database
export async function getMatches(): Promise<Match[]> {
  const response = await apiFetch(`${API_URL}/Matches`);

  if (!response.ok) {
    throw new Error("Wedstrijden ophalen is mislukt.");
  }

  return response.json();
}

async function handleMatchError(response: Response) {
  if (response.status === 409) { 
    const data = await response.json().catch(() => null);

    if ( 
      data?.code === "matchDuplicate" || 
      data?.code === "matchRoundOccupied"
    ) { 
      throw new Error(data.code);
    }
  }

  throw new Error("matchSaveError");
}

//Wedstrijd aanmaken //
export async function createMatchRequest(
  match: Omit<Match, "id">,
): Promise<Match> {
  const token = localStorage.getItem("accessToken");

  const response = await apiFetch(`${API_URL}/Matches`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(match),
  });

  if (!response.ok) {
  await handleMatchError(response);
}

  return response.json();
}
// Wedstrijd updaten //
export async function updateMatchRequest(
  id: number,
  match: Omit<Match, "id">,
): Promise<void> {
  const token = localStorage.getItem("accessToken");

  const response = await apiFetch(`${API_URL}/Matches/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      id,
      ...match,
    }),
  });

  if (!response.ok) {
  await handleMatchError(response);
}
}
// Wedstrijd verwijderen //
export async function deleteMatchRequest(id: number): Promise<void> {
  const token = localStorage.getItem("accessToken");

  const response = await apiFetch(`${API_URL}/Matches/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Wedstrijd verwijderen is mislukt.");
  }
}
export async function registerRequest(
  email: string,
  password: string,
): Promise<void> {
  const response = await apiFetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error("registrationRateLimited");
    }

    throw new Error(
      response.status === 400 ? "registrationInvalid" : "registrationFailed",
    );
  }
}
export type LoginResponse = {
  tokenType: string;
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
};

export async function loginRequest(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const response = await apiFetch(`${API_URL}/auth/login?useCookies=false`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    throw new Error("loginFailed");
  }

  return response.json();
}
export type CurrentUser = {
  id: string;
  email: string;
  roles: string[];
  displayName: string | null; 
  registeredAt: string | null;
};

export async function getCurrentUserRequest(): Promise<CurrentUser> {
  const token = localStorage.getItem("accessToken");

  const response = await apiFetch(`${API_URL}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Gebruikersgegevens ophalen mislukt.");
  }
  return response.json();
}

export async function updateUserProfile( 
  displayName: string,
): Promise<Pick<CurrentUser, "displayName" | "registeredAt">> {
  const token = localStorage.getItem("accessToken");

  const response = await apiFetch (`${API_URL}/auth/profile`, { 
    method: "PUT",
    headers: { 
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ displayName}),
  }); 

  if (!response.ok) { 
    throw new Error ( 
      response.status === 400 
      ? "invalidDisplayName"
      : "profileUpdateFailed",
    );
  }
  return response.json();
}

export type UserPreferences = {
  favoriteTeamId: number | null;
  language: Language;
  theme: "light" | "dark";
};
export async function getUserPreferences(): Promise<UserPreferences | null> {
  const token = localStorage.getItem("accessToken");

  const response = await apiFetch(`${API_URL}/auth/preferences`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("preferencesLoadFailed");
  }

  const body = await response.text();

  return body.trim() ? JSON.parse(body) : null;
}

export async function updateUserPreferences(
  preferences: UserPreferences,
): Promise<void> {
  const token = localStorage.getItem("accessToken");

  const response = await apiFetch(`${API_URL}/auth/preferences`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(preferences),
  });

  if (!response.ok) {
    throw new Error("preferencesSaveFailed");
  }
}

export async function getAuditLogs(): Promise<AuditLog[]> {
  const token = localStorage.getItem("accessToken");

  const response = await apiFetch(`${API_URL}/AuditLogs`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Activiteitenlogboek ophalen mislukt (${response.status}).`,
    );
  }

  return response.json();
}
// CLUBHISTORIE

// Alle historische clubinformatie ophalen
export async function getClubHistory(teamId: number): Promise<ClubHistory> {
  const response = await apiFetch(`${API_URL}/ClubHistory/${teamId}`);

  if (!response.ok) {
    throw new Error(
      response.status === 404
        ? "clubHistoryNotFound"
        : "clubHistoryRequestFailed",
    );
  }

  return response.json();
}

// Centrale functie voor het wijzigen van clubhistorie
async function clubHistoryWriteRequest(
  path: string,
  method: "POST" | "PUT" | "DELETE",
  body?:
    | ClubProfileInput
    | ClubTrophyInput
    | ClubMilestoneInput
    | ClubLegendInput,
): Promise<Response> {
  const token = localStorage.getItem("accessToken");

  if (!token) {
    throw new Error("clubHistoryUnauthorized");
  }

  const response = await apiFetch(`${API_URL}/ClubHistory/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    switch (response.status) {
      case 400:
        throw new Error("clubHistoryInvalidInput");
      case 401:
        throw new Error("clubHistoryUnauthorized");
      case 403:
        throw new Error("clubHistoryForbidden");
      case 404:
        throw new Error("clubHistoryNotFound");
      case 409:
        throw new Error(
          path.endsWith("/profile")
            ? "clubProfileAlreadyExists"
            : "clubTrophyAlreadyExists",
        );
      default:
        throw new Error("clubHistoryRequestFailed");
    }
  }

  return response;
}

// Clubprofiel aanmaken of aanpassen
export async function saveClubProfileRequest(
  teamId: number,
  profile: ClubProfileInput,
): Promise<ClubProfile> {
  const response = await clubHistoryWriteRequest(
    `${teamId}/profile`,
    "PUT",
    profile,
  );

  return response.json();
}

// Trofee toevoegen
export async function createClubTrophyRequest(
  teamId: number,
  trophy: ClubTrophyInput,
): Promise<ClubTrophy> {
  const response = await clubHistoryWriteRequest(
    `${teamId}/trophies`,
    "POST",
    trophy,
  );

  return response.json();
}

// Trofee aanpassen
export async function updateClubTrophyRequest(
  teamId: number,
  id: number,
  trophy: ClubTrophyInput,
): Promise<ClubTrophy> {
  const response = await clubHistoryWriteRequest(
    `${teamId}/trophies/${id}`,
    "PUT",
    trophy,
  );

  return response.json();
}

// Trofee verwijderen
export async function deleteClubTrophyRequest(
  teamId: number,
  id: number,
): Promise<void> {
  await clubHistoryWriteRequest(`${teamId}/trophies/${id}`, "DELETE");
}
// Historische gebeurtenis toevoegen
export async function createClubMilestoneRequest(
  teamId: number,
  milestone: ClubMilestoneInput,
): Promise<ClubMilestone> {
  const response = await clubHistoryWriteRequest(
    `${teamId}/milestones`,
    "POST",
    milestone,
  );

  return response.json();
}

// Historische gebeurtenis aanpassen
export async function updateClubMilestoneRequest(
  teamId: number,
  id: number,
  milestone: ClubMilestoneInput,
): Promise<ClubMilestone> {
  const response = await clubHistoryWriteRequest(
    `${teamId}/milestones/${id}`,
    "PUT",
    milestone,
  );

  return response.json();
}

// Historische gebeurtenis verwijderen
export async function deleteClubMilestoneRequest(
  teamId: number,
  id: number,
): Promise<void> {
  await clubHistoryWriteRequest(`${teamId}/milestones/${id}`, "DELETE");
}

// Clublegende toevoegen
export async function createClubLegendRequest(
  teamId: number,
  legend: ClubLegendInput,
): Promise<ClubLegend> {
  const response = await clubHistoryWriteRequest(
    `${teamId}/legends`,
    "POST",
    legend,
  );

  return response.json();
}

// Clublegende aanpassen
export async function updateClubLegendRequest(
  teamId: number,
  id: number,
  legend: ClubLegendInput,
): Promise<ClubLegend> {
  const response = await clubHistoryWriteRequest(
    `${teamId}/legends/${id}`,
    "PUT",
    legend,
  );

  return response.json();
}

// Clublegende verwijderen
export async function deleteClubLegendRequest(
  teamId: number,
  id: number,
): Promise<void> {
  await clubHistoryWriteRequest(`${teamId}/legends/${id}`, "DELETE");
}
