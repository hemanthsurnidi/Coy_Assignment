export type SwipeDirection = "like" | "pass";

export interface PublicProfile {
  id: string;
  name: string;
  age: number;
  photo: string;
  bio: string;
  cityOrCollege: string;
  interests: string[];
}

export interface SeedProfile extends PublicProfile {
  /** Private backend-only flag. Never expose to the frontend or public APIs. */
  hasLikedCurrentUser: boolean;
}

export interface MatchRecord {
  id: string;
  profile: PublicProfile;
}

export interface FeedResponse {
  profiles: PublicProfile[];
}

export interface SwipeResponse {
  success: boolean;
  matched: boolean;
  message?: string;
  match?: MatchRecord;
}

export interface MatchesResponse {
  matches: MatchRecord[];
}
