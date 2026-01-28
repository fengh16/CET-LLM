<template>
  <view class="login-page">
    <view class="header">
      <text class="title">CET-LLM</text>
      <text class="subtitle">智能英语学习系统</text>
    </view>

    <view class="form">
      <view class="form-item">
        <input
          v-model="email"
          type="text"
          placeholder="请输入邮箱"
          class="input"
        />
      </view>

      <view class="form-item">
        <input
          v-model="password"
          type="password"
          placeholder="请输入密码"
          class="input"
        />
      </view>

      <view v-if="isRegisterMode" class="form-item">
        <input
          v-model="nickname"
          type="text"
          placeholder="请输入昵称（可选）"
          class="input"
        />
      </view>

      <button class="btn-primary" :loading="loading" @click="handleSubmit">
        {{ isRegisterMode ? '注册' : '登录' }}
      </button>

      <view class="toggle-mode" @click="toggleMode">
        {{ isRegisterMode ? '已有账号？去登录' : '没有账号？去注册' }}
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { login, register } from '@/api/auth';
import { useUserStore } from '@/stores/user';

const userStore = useUserStore();

const email = ref('');
const password = ref('');
const nickname = ref('');
const isRegisterMode = ref(false);
const loading = ref(false);

function toggleMode() {
  isRegisterMode.value = !isRegisterMode.value;
  nickname.value = '';
}

async function handleSubmit() {
  if (!email.value || !password.value) {
    uni.showToast({
      title: '请填写完整信息',
      icon: 'none',
    });
    return;
  }

  loading.value = true;

  try {
    let res;
    if (isRegisterMode.value) {
      res = await register({
        email: email.value,
        password: password.value,
        nickname: nickname.value,
      });
    } else {
      res = await login({
        email: email.value,
        password: password.value,
      });
    }

    console.log('登录响应:', res);
    
    // 检查响应格式
    if (!res || !res.data) {
      throw new Error('响应数据格式错误');
    }

    // 保存登录信息
    userStore.login(res.data);

    uni.showToast({
      title: '登录成功',
      icon: 'success',
    });

    // 跳转到 tabBar 页面
    setTimeout(() => {
      uni.switchTab({
        url: '/pages/practice/index',
      });
    }, 1000);
  } catch (error: any) {
    console.error('登录/注册失败:', error);
    uni.showToast({
      title: error.message || '登录失败，请重试',
      icon: 'none',
      duration: 2000,
    });
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 100rpx 60rpx;
}

.header {
  text-align: center;
  margin-bottom: 100rpx;
}

.title {
  display: block;
  font-size: 72rpx;
  font-weight: bold;
  color: #fff;
  margin-bottom: 20rpx;
}

.subtitle {
  display: block;
  font-size: 28rpx;
  color: rgba(255, 255, 255, 0.8);
}

.form {
  background: #fff;
  border-radius: 24rpx;
  padding: 60rpx 40rpx;
  box-shadow: 0 10rpx 40rpx rgba(0, 0, 0, 0.1);
}

.form-item {
  margin-bottom: 32rpx;
}

.input {
  width: 100%;
  height: 88rpx;
  padding: 0 32rpx;
  background: #f5f5f5;
  border-radius: 12rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.btn-primary {
  width: 100%;
  height: 88rpx;
  line-height: 88rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border-radius: 12rpx;
  border: none;
  font-size: 32rpx;
  margin-top: 20rpx;
}

.toggle-mode {
  text-align: center;
  margin-top: 40rpx;
  color: #666;
  font-size: 28rpx;
}
</style>


