import { post } from '@/utils/request';

export interface RegisterParams {
  email: string;
  password: string;
  nickname?: string;
}

export interface LoginParams {
  email: string;
  password: string;
}

export interface AuthResponse {
  user_id: string;
  token: string;
}

/**
 * 用户注册
 */
export function register(params: RegisterParams) {
  return post<AuthResponse>('/auth/register', params, false);
}

/**
 * 用户登录
 */
export function login(params: LoginParams) {
  return post<AuthResponse>('/auth/login', params, false);
}