import { get, put } from '@/utils/request';

export interface UserProfile {
  id: string;
  email: string;
  nickname?: string;
  levelEstimate?: string;
  prefs?: any;
}

export interface UpdateProfileParams {
  nickname?: string;
  levelEstimate?: string;
  prefs?: any;
}

/**
 * 获取用户资料
 */
export function getProfile() {
  return get<UserProfile>('/user/profile');
}

/**
 * 更新用户资料
 */
export function updateProfile(params: UpdateProfileParams) {
  return put<UserProfile>('/user/profile', params);
}