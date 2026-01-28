import { get, post } from '@/utils/request';
import type { Item } from './items';

export interface RecommendationsResponse {
  items: Item[];
  rationale: string;
}

export interface MiniPracticeResponse {
  session_id: string;
  items: Item[];
  description?: string;
}

/**
 * 获取推荐题目
 */
export function getRecommendations(limit = 5) {
  return get<RecommendationsResponse>('/recommendations', { limit });
}

/**
 * 创建迷你练习
 */
export function createMiniPractice(size = 5, source?: string) {
  return post<MiniPracticeResponse>('/practice/mini', { size, source });
}