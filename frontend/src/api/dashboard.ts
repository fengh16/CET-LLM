import { get } from '@/utils/request';
import type { Item } from './items';
import type { ErrorAnalysis } from './attempts';

export interface KnowledgeMastery {
  tag: string;
  score: number;
  last_seen_at: string;
}

export interface Trend {
  date: string;
  correct_rate: number;
}

export interface MasteryResponse {
  mastery: KnowledgeMastery[];
  top_weak: string[];
  trend: Trend[];
}

export interface ErrorBookItem {
  attempt_id: string;
  item: Item;
  user_answer: string;
  analysis: ErrorAnalysis | null;
}

export interface ErrorBookResponse {
  items: ErrorBookItem[];
  meta: {
    page: number;
    page_size: number;
    total: number;
    totalPages: number;
  };
}

/**
 * 获取掌握度数据
 */
export function getMastery() {
  return get<MasteryResponse>('/dashboard/mastery');
}

/**
 * 获取错题本
 */
export function getErrorBook(tag?: string, page = 1, pageSize = 20) {
  return get<ErrorBookResponse>('/dashboard/errors/book', { tag, page, page_size: pageSize });
}