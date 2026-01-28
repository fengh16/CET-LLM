import { post } from '@/utils/request';

export interface CreateAttemptParams {
  item_id: string;
  user_answer: string;
  latency_ms?: number;
}

export interface ErrorAnalysis {
  error_type: string;
  evidence: string;
  explanation: string;
  knowledge_tags: string[];
}

export interface AttemptResponse {
  attempt_id: string;
  is_correct: boolean;
  correct_answer: string;
  score?: number;
  analysis?: ErrorAnalysis;
}

/**
 * 提交答题
 */
export function submitAttempt(params: CreateAttemptParams) {
  return post<AttemptResponse>('/attempts', params);
}

/**
 * 生成或重新生成错因分析
 */
export function generateAnalysis(attemptId: string) {
  return post<ErrorAnalysis>(`/attempts/${attemptId}/analyze`, {});
}