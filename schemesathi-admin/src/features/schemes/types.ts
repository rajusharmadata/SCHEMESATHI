export interface Scheme {
  id: string;
  name: string;
  category: string | null;
  /** null means the scheme is available in every state */
  state: string | null;
  description: string | null;
  sourceUrl: string | null;
  createdAt: string;
}

export interface SchemePage {
  items: Scheme[];
  totalItems: number;
  /** first page is 0 */
  page: number;
  size: number;
  totalPages: number;
}

export interface SchemeFilter {
  category?: string;
  state?: string;
  search?: string;
}

export interface SchemeFormValues {
  name: string;
  category: string;
  state: string;
  description: string;
  sourceUrl: string;
}
