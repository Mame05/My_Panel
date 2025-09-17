// ================================================================
// INTERFACES (basées sur vos DTOs backend)
// ================================================================
import {SortOrder, TargetType} from '@services/social/enums/social.enums';

export interface Author {
  id: number;
  name: string;
  level: number;
  avatar?: string;
}

export interface Comment {
  id: number;
  content: string;
  targetType: string;
  targetId: number;
  author: Author;
  likeCount: number;
  replyCount: number;
  isLikedByUser: boolean;
  canEdit: boolean;
  canDelete: boolean;
  createdAt: string;
  updatedAt: string;
  replies?: Comment[];
}

export interface CommentsResponse {
  comments: Comment[];
  total: number;
  hasMore: boolean;
  pagination: {
    limit: number;
    offset: number;
    totalPages: number;
    currentPage: number;
  };
}

export interface CreateCommentDto {
  content: string;
  targetType: TargetType;
  targetId: number;
  parentId?: number;
}

export interface UpdateCommentDto {
  content: string;
}

export interface CreateLikeDto {
  targetType: TargetType;
  targetId: number;
}

export interface LikeResponse {
  liked: boolean;
  likeCount: number;
  message?: string;
}

export interface SocialStats {
  totalComments: number;
  totalLikes: number;
  userComments: number;
  userLikes: number;
  avgCommentsPerDay: number;
  topContributors: Array<{
    user: Author;
    commentCount: number;
    likeCount: number;
    totalEngagement: number;
  }>;
  popularContent: Array<{
    id: number;
    type: string;
    title: string;
    commentCount: number;
    likeCount: number;
    engagementScore: number;
  }>;
}

export interface GetCommentsQuery {
  sort?: SortOrder;
  limit?: number;
  offset?: number;
  includeReplies?: boolean;
}

export interface EngagementTrend {
  date: string;
  comments: number;
  likes: number;
  engagement: number;
}

export interface PopularContent {
  id: number;
  type: string;
  title: string;
  description?: string;
  commentCount: number;
  likeCount: number;
  engagementScore: number;
  createdAt: string;
  author?: Author;
}

export interface UserFeedActivity {
  id: number;
  type: 'comment' | 'like' | 'survey_created' | 'analysis_published';
  title: string;
  description: string;
  user: Author;
  target: {
    id: number;
    type: string;
    title: string;
  };
  createdAt: string;
  metadata?: any;
}

export interface UserFeedResponse {
  activities: UserFeedActivity[];
  hasMore: boolean;
}
