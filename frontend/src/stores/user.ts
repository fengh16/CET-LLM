import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { UserProfile } from '@/api/user';

export const useUserStore = defineStore('user', () => {
  const token = ref<string>('');
  const userId = ref<string>('');
  const profile = ref<UserProfile | null>(null);

  const isLoggedIn = computed(() => !!token.value);

  /**
   * 设置 token
   */
  function setToken(newToken: string) {
    token.value = newToken;
    uni.setStorageSync('token', newToken);
  }

  /**
   * 设置用户 ID
   */
  function setUserId(id: string) {
    userId.value = id;
    uni.setStorageSync('userId', id);
  }

  /**
   * 设置用户资料
   */
  function setProfile(data: UserProfile) {
    profile.value = data;
  }

  /**
   * 登录
   */
  function login(data: { user_id: string; token: string }) {
    setUserId(data.user_id);
    setToken(data.token);
  }

  /**
   * 退出登录
   */
  function logout() {
    token.value = '';
    userId.value = '';
    profile.value = null;
    uni.removeStorageSync('token');
    uni.removeStorageSync('userId');
  }

  /**
   * 初始化（从本地存储恢复）
   */
  function init() {
    const savedToken = uni.getStorageSync('token');
    const savedUserId = uni.getStorageSync('userId');
    if (savedToken) {
      token.value = savedToken;
    }
    if (savedUserId) {
      userId.value = savedUserId;
    }
  }

  return {
    token,
    userId,
    profile,
    isLoggedIn,
    setToken,
    setUserId,
    setProfile,
    login,
    logout,
    init,
  };
});