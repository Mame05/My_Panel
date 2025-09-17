// projects/shared-models/src/lib/social.models.ts
export interface Comment {
  id: number;
  content: string;
  targetType: string;
  targetId: number;
  userId: number;
  user: {
    id: number;
    firstname: string;
    lastname: string;
    level: number;
    profilePicture?: string;
  };
  likesCount: number;
  isLiked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Like {
  id: number;
  targetType: string;
  targetId: number;
  userId: number;
  createdAt: string;
}

export interface SocialActivity {
  id: string;
  type: 'comment' | 'like' | 'survey_completion' | 'badge_earned';
  actor: {
    id: number;
    name: string;
    level: number;
    profilePicture?: string;
  };
  target: {
    type: string;
    id: number;
    title: string;
  };
  createdAt: string;
}
