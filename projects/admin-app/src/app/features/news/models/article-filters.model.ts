export interface ArticleFilter {
  search?: string;
  status?: 'draft' | 'published' | 'archived';
  authorId?: number;
  fromDate?: string;
  toDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}