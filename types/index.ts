export interface Comment {
  id: number | string;
  name: string;
  handle: string;
  time: string;
  text: string;
  avatarColor: string;
  likes?: number;
  parentId?: number | null;
}

export interface Video {
  id: number;
  title: string;
  description: string;
  thumbnail: string;
  profile: string;
  views: string;
  time: string;
  author: string;
  followChannelName: string;
  followerCount: string;
  channelId: number;
  likes: number;
  dislikes: number;
  commentCount?: number;
  comments: Comment[];
}

export interface Playlist {
  id: string | number;
  name: string;
  videoIds: string[];
}

export interface AuthUser {
  id: number;
  email: string;
  displayName: string;
  handle: string;
  avatarUrl: string | null;
}

export interface ApiEnvelope<T> {
  data: T;
  nextCursor?: number | null;
}
