export interface Article {
  id: number;
  title: string;
  status: 'draft' | 'published' | 'archived';
  author: string;
  createdAt: string;
  featured: boolean;

   // ⚠ facultatif
  views?: number;
  likes?: number;
  comments?: number;
}