<template>
  <view class="dashboard-page">
    <view class="header">
      <text class="title">学习看板</text>
      <view class="header-actions">
        <view class="refresh-btn" @click="loadMastery">
          <text class="refresh-text">刷新</text>
        </view>
        <view class="logout-btn" @click="handleLogout">
          <text class="logout-text">退出登录</text>
        </view>
      </view>
    </view>

    <view v-if="mastery" class="content">
      <!-- 薄弱知识点 -->
      <view class="section">
        <view class="section-title">薄弱知识点</view>
        <view v-if="mastery.top_weak.length > 0" class="weak-tags">
          <view
            v-for="tag in mastery.top_weak"
            :key="tag"
            class="weak-tag-item"
          >
            {{ tag }}
          </view>
        </view>
        <view v-else class="empty-text">暂无薄弱知识点</view>
      </view>

      <!-- 知识点掌握度 -->
      <view class="section">
        <view class="section-title">知识点掌握度</view>
        <view v-if="mastery.mastery.length > 0" class="mastery-list">
          <view
            v-for="item in mastery.mastery.slice(0, 10)"
            :key="item.tag"
            class="mastery-item"
          >
            <text class="mastery-tag">{{ item.tag }}</text>
            <view class="mastery-bar">
              <view
                class="mastery-progress"
                :style="{ width: (item.score * 100) + '%' }"
                :class="getScoreClass(item.score)"
              />
            </view>
            <text class="mastery-score">{{ (item.score * 100).toFixed(0) }}%</text>
          </view>
        </view>
        <view v-else class="empty-text">暂无数据</view>
      </view>

      <!-- 正确率趋势 -->
      <view class="section">
        <view class="section-title">最近正确率</view>
        <view v-if="mastery.trend.length > 0" class="trend-chart">
          <view
            v-for="(point, index) in mastery.trend.slice(-7)"
            :key="index"
            class="trend-bar"
          >
            <view class="bar-fill" :style="{ height: (point.correct_rate * 100) + '%' }" />
            <text class="bar-label">{{ formatDate(point.date) }}</text>
          </view>
        </view>
        <view v-else class="empty-text">暂无数据</view>
      </view>
    </view>

    <view v-else-if="loading" class="loading">
      <text>加载中...</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getMastery } from '@/api/dashboard';
import type { MasteryResponse } from '@/api/dashboard';
import { useUserStore } from '@/stores/user';
import { usePracticeStore } from '@/stores/practice';

const mastery = ref<MasteryResponse | null>(null);
const loading = ref(false);
const userStore = useUserStore();
const practiceStore = usePracticeStore();

onMounted(() => {
  loadMastery();
});

async function loadMastery() {
  loading.value = true;
  try {
    const res = await getMastery();
    if (res.data) {
      mastery.value = res.data;
    } else {
      uni.showToast({
        title: '加载看板数据失败',
        icon: 'none',
      });
    }
  } catch (error) {
    console.error('加载看板数据失败:', error);
    uni.showToast({
      title: '加载看板数据失败，请重试',
      icon: 'none',
    });
  } finally {
    loading.value = false;
  }
}

function getScoreClass(score: number) {
  if (score >= 0.7) return 'high';
  if (score >= 0.4) return 'medium';
  return 'low';
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function handleLogout() {
  uni.showModal({
    title: '确认退出',
    content: '确定要退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        // 清除用户状态
        userStore.logout();
        // 清除练习状态
        practiceStore.reset();
        // 跳转到登录页
        uni.reLaunch({
          url: '/pages/login/index',
        });
      }
    },
  });
}
</script>

<style scoped>
.dashboard-page {
  min-height: 100vh;
  background: #f5f5f5;
}

.header {
  background: #fff;
  padding: 32rpx 40rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}

.header-actions {
  display: flex;
  gap: 16rpx;
}

.refresh-btn {
  padding: 12rpx 24rpx;
  background: #1890ff;
  border-radius: 8rpx;
  cursor: pointer;
}

.refresh-text {
  font-size: 24rpx;
  color: #fff;
}

.logout-btn {
  padding: 12rpx 24rpx;
  background: #f5f5f5;
  border-radius: 8rpx;
  cursor: pointer;
}

.logout-text {
  font-size: 24rpx;
  color: #666;
}

.content {
  padding: 32rpx;
}

.section {
  background: #fff;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 24rpx;
}

.weak-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.weak-tag-item {
  padding: 16rpx 32rpx;
  background: #fff2e8;
  color: #fa541c;
  border-radius: 12rpx;
  font-size: 28rpx;
}

.mastery-list {
  /* styles */
}

.mastery-item {
  display: flex;
  align-items: center;
  margin-bottom: 24rpx;
}

.mastery-tag {
  width: 240rpx;
  font-size: 24rpx;
  color: #666;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mastery-bar {
  flex: 1;
  height: 16rpx;
  background: #f0f0f0;
  border-radius: 8rpx;
  overflow: hidden;
  margin: 0 16rpx;
}

.mastery-progress {
  height: 100%;
  transition: width 0.3s;
}

.mastery-progress.high {
  background: linear-gradient(90deg, #52c41a 0%, #73d13d 100%);
}

.mastery-progress.medium {
  background: linear-gradient(90deg, #faad14 0%, #ffc53d 100%);
}

.mastery-progress.low {
  background: linear-gradient(90deg, #ff4d4f 0%, #ff7875 100%);
}

.mastery-score {
  width: 80rpx;
  text-align: right;
  font-size: 24rpx;
  color: #666;
}

.trend-chart {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  height: 300rpx;
  padding-top: 32rpx;
}

.trend-bar {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
}

.bar-fill {
  width: 60rpx;
  background: linear-gradient(180deg, #1890ff 0%, #40a9ff 100%);
  border-radius: 8rpx 8rpx 0 0;
  transition: height 0.3s;
  margin-bottom: 16rpx;
}

.bar-label {
  font-size: 20rpx;
  color: #999;
  transform: rotate(-45deg);
  white-space: nowrap;
}

.empty-text {
  text-align: center;
  color: #999;
  font-size: 24rpx;
  padding: 40rpx 0;
}

.loading {
  padding-top: 300rpx;
  text-align: center;
  color: #999;
  font-size: 28rpx;
}
</style>

