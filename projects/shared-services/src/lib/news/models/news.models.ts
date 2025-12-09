

export interface NewsArticle {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  coverImage?: {
    url: string;
    publicId?: string;
  };
  category?: string;
  tags: string[];
  status: 'draft' | 'published' | 'archived';
  featured: boolean;
  stats: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
  };
  author: {
    id: number;
    name: string;
    avatar?: string;
  };
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  // Client-side state
  isLiked?: boolean;
}

export interface NewsCategory {
  category: string;
  count: number;
}

export interface NewsQueryParams {
  page?: number;
  limit?: number;
  category?: string;
  featured?: boolean;
  search?: string;
  sortBy?: 'published_at' | 'created_at' | 'view_count' | 'like_count';
  sortOrder?: 'asc' | 'desc';
}

export interface NewsPaginatedResponse {
  success: boolean;
  data: NewsArticle[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface NewsLikeResponse {
  success: boolean;
  data: {
    liked: boolean;
    like_count: number;
  };
}
