import { get } from '@/utils/request';

export interface Item {
  id: string;
  type: string;
  stem: string;
  optionsJson?: Record<string, string>;
  answer: string;
  tags: string[];
  source?: string;
  difficulty?: number;
  createdAt: string;
}

export interface QueryItemsParams {
  type?: string;
  tags?: string | string[];
  source?: string;
  page?: number;
  page_size?: number;
}

export interface ItemsResponse {
  items: Item[];
  meta: {
    page: number;
    page_size: number;
    total: number;
    totalPages: number;
  };
}

/**
 * 获取题目列表
 */
export function getItems(params?: QueryItemsParams) {
  return get<ItemsResponse>('/items', params);
}

/**
 * 获取单个题目
 */
export function getItem(id: string) {
  return get<Item>(`/items/${id}`);
}