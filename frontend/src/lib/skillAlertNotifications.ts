import type { Profile, SkillAlertMatch } from "./types";

const STORAGE_KEY = "community-share-notified-skill-alert-matches";

type NotifiedSkillAlertMap = Record<string, string>;

export type NewSkillAlertMatch = {
  alertId: number;
  query: string;
  profile: Profile;
  version: string;
};

function readNotifiedMap(): NotifiedSkillAlertMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

function writeNotifiedMap(notifiedMap: NotifiedSkillAlertMap) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notifiedMap));
}

function matchKey(alertId: number, profileId: number) {
  return `${alertId}:${profileId}`;
}

function matchVersion(profile: Profile) {
  return profile.updated_at || profile.created_at;
}

export function getNewSkillAlertMatches(matches: SkillAlertMatch[]) {
  const notifiedMap = readNotifiedMap();
  const newMatches: NewSkillAlertMatch[] = [];

  matches.forEach((match) => {
    match.profiles.forEach((profile) => {
      const version = matchVersion(profile);
      if (notifiedMap[matchKey(match.alert.id, profile.id)] === version) return;

      newMatches.push({
        alertId: match.alert.id,
        query: match.alert.query,
        profile,
        version,
      });
    });
  });

  return newMatches;
}

export function markSkillAlertMatchNotified(match: NewSkillAlertMatch) {
  const notifiedMap = readNotifiedMap();
  notifiedMap[matchKey(match.alertId, match.profile.id)] = match.version;
  writeNotifiedMap(notifiedMap);
}
