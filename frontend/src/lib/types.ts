export type Community = {
  id: number;
  name: string;
  city: string;
  state: string;
  latitude: number | null;
  longitude: number | null;
  member_count: number;
  post_count: number;
  created_at: string;
};

export type CommunityMember = {
  id: number;
  display_name: string;
  latitude: number | null;
  longitude: number | null;
};

export type Profile = {
  id: number;
  user: { id: number; username: string };
  display_name: string;
  skill_description: string;
  city: string;
  state: string;
  latitude: number | null;
  longitude: number | null;
  community: Community | null;
  profile_picture: string | null;
  profile_picture_url: string | null;
  average_rating?: number | null;
  review_count?: number;
  created_at: string;
  updated_at?: string;
};

export type Post = {
  id: number;
  author: Profile;
  community: Community;
  content: string;
  created_at: string;
  comments: Comment[];
};

export type Thread = {
  id: number;
  a: Profile;
  b: Profile;
  messages: { id: number; sender: Profile; body: string; created_at: string }[];
  created_at: string;
};

export type SkillAlert = {
  id: number;
  query: string;
  created_at: string;
};

export type SkillAlertMatch = {
  alert: SkillAlert;
  profiles: Profile[];
};

export type Comment = {
  id: number;
  author: Profile;
  content: string;
  created_at: string;
};

export type Review = {
  id: number;
  reviewer: Profile;
  reviewee: number;
  rating: string | number;
  comment: string;
  created_at: string;
};

export type ReviewHighlight = {
  id: number;
  reviewer: Profile;
  reviewee: Profile;
  rating: string | number;
  comment: string;
  created_at: string;
};
