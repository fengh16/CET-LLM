<template>
  <view class="practice-page">
    <view v-if="!practiceStarted" class="start-container">
      <view class="welcome">
        <text class="welcome-title">准备开始练习</text>
        <text class="welcome-subtitle">根据您的学习情况推荐题目</text>
      </view>

      <!-- 题目来源选择器 -->
      <view class="source-selector">
        <view class="source-label">题目来源：</view>
        <view class="source-options">
          <view 
            class="source-option" 
            :class="{ active: selectedSource === 'all' }"
            @click="selectedSource = 'all'"
          >
            全部题目
          </view>
          <view 
            class="source-option" 
            :class="{ active: selectedSource === 'imported' }"
            @click="selectedSource = 'imported'"
          >
            题库题目
          </view>
          <view 
            class="source-option generated" 
            :class="{ active: selectedSource === 'generated' }"
            @click="selectedSource = 'generated'"
          >
            AI生成
          </view>
        </view>
      </view>

      <button class="btn-primary" :loading="loading" @click="startPractice">
        开始练习
      </button>

      <button class="btn-secondary" style="margin-top: 20rpx" @click="startMiniPractice">
        快速练习（5题）
      </button>
    </view>

    <view v-else-if="currentItem" class="question-container">
      <view class="progress">
        题目 {{ currentIndex + 1 }} / {{ items.length }}
      </view>
      
      <view class="navigation-bar">
        <button 
          class="nav-btn" 
          :disabled="currentIndex === 0"
          @click="goToPrevious"
        >
          上一题
        </button>
        <button 
          class="nav-btn" 
          :disabled="currentIndex === items.length - 1"
          @click="goToNext"
        >
          下一题
        </button>
      </view>

      <view class="question-card">
        <view class="question-header">
          <view class="question-type">{{ getQuestionType(currentItem.type) }}</view>
          <view 
            v-if="currentItem.source === 'generated'" 
            class="source-badge generated"
          >
            🤖 AI生成
          </view>
          <view 
            v-else 
            class="source-badge imported"
          >
            📚 题库
          </view>
        </view>
        <view class="question-stem">{{ currentItem.stem }}</view>

        <view v-if="currentItem.optionsJson" class="options">
          <view
            v-for="(option, key) in currentItem.optionsJson"
            :key="key"
            class="option-item"
            :class="{ selected: selectedAnswer === key }"
            @click="selectAnswer(key)"
          >
            <text class="option-label">{{ key }}.</text>
            <text class="option-text">{{ option }}</text>
          </view>
        </view>

        <button
          class="btn-primary"
          :disabled="!selectedAnswer"
          :loading="submitting"
          @click="submitAnswer"
        >
          提交答案
        </button>
      </view>
    </view>

    <view v-else class="empty">
      <text>暂无题目</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { getItems } from '@/api/items';
import { submitAttempt } from '@/api/attempts';
import { createMiniPractice } from '@/api/recommendations';
import { usePracticeStore } from '@/stores/practice';

const practiceStore = usePracticeStore();

const practiceStarted = ref(false);
const selectedAnswer = ref('');
const selectedSource = ref<'all' | 'imported' | 'generated'>('all');
const loading = ref(false);
const submitting = ref(false);

const currentItem = computed(() => practiceStore.currentItem);
const currentIndex = computed(() => practiceStore.currentIndex);
const items = computed(() => practiceStore.items);

// 检查练习状态，如果完成练习后返回，重置状态
function checkPracticeState() {
  // 如果store中没有题目但practiceStarted是true，说明练习已完成，需要重置
  if (practiceStarted.value && items.value.length === 0) {
    practiceStarted.value = false;
    selectedAnswer.value = '';
  }
}

onMounted(() => {
  checkPracticeState();
});

onShow(() => {
  // 页面显示时检查状态
  checkPracticeState();
});

function getQuestionType(type: string) {
  const typeMap: Record<string, string> = {
    vocab: '词汇题',
    reading: '阅读题',
    cloze: '完形填空',
    listening: '听力题',
  };
  return typeMap[type] || type;
}

async function startPractice() {
  loading.value = true;
  try {
    const params: any = { page_size: 10 };
    if (selectedSource.value !== 'all') {
      params.source = selectedSource.value;
    }
    const res = await getItems(params);
    console.log('获取题目响应:', res);
    
    // 检查响应格式
    if (!res || !res.data) {
      throw new Error('响应数据格式错误');
    }
    
    // 检查是否有题目
    if (!res.data.items || res.data.items.length === 0) {
      uni.showToast({
        title: '暂无可用题目，请先导入题目',
        icon: 'none',
        duration: 2000,
      });
      return;
    }
    
    // 设置题目并开始练习
    practiceStore.setItems(res.data.items);
    practiceStarted.value = true;
    selectedAnswer.value = ''; // 重置答案选择
  } catch (error: any) {
    console.error('获取题目失败:', error);
    uni.showToast({
      title: error.message || '获取题目失败，请重试',
      icon: 'none',
      duration: 2000,
    });
  } finally {
    loading.value = false;
  }
}

async function startMiniPractice() {
  loading.value = true;
  try {
    // 如果选择了AI生成，传递source参数
    const source = selectedSource.value === 'generated' ? 'generated' : undefined;
    const res = await createMiniPractice(5, source);
    console.log('创建迷你练习响应:', res);
    
    // 检查响应格式
    if (!res || !res.data) {
      throw new Error('响应数据格式错误');
    }
    
    // 检查是否有题目
    if (!res.data.items || res.data.items.length === 0) {
      uni.showToast({
        title: '暂无可用题目，请先导入题目',
        icon: 'none',
        duration: 2000,
      });
      return;
    }
    
    // 设置题目并开始练习
    practiceStore.setItems(res.data.items);
    practiceStarted.value = true;
    selectedAnswer.value = ''; // 重置答案选择
  } catch (error: any) {
    console.error('创建练习失败:', error);
    uni.showToast({
      title: error.message || '创建练习失败，请重试',
      icon: 'none',
      duration: 2000,
    });
  } finally {
    loading.value = false;
  }
}

function selectAnswer(answer: string) {
  selectedAnswer.value = answer;
}

function goToPrevious() {
  if (currentIndex.value > 0) {
    practiceStore.previousItem();
    selectedAnswer.value = '';
  }
}

function goToNext() {
  if (currentIndex.value < items.value.length - 1) {
    practiceStore.nextItem();
    selectedAnswer.value = '';
  }
}

async function submitAnswer() {
  if (!selectedAnswer.value || !currentItem.value) return;

  submitting.value = true;
  try {
    const latency = practiceStore.getLatency();
    const res = await submitAttempt({
      item_id: currentItem.value.id,
      user_answer: selectedAnswer.value,
      latency_ms: latency,
    });

    if (res.data) {
      practiceStore.submitAnswer(res.data);

      // 跳转到结果页
      uni.navigateTo({
        url: `/pages/result/index?attemptId=${res.data.attempt_id}`,
      });

      selectedAnswer.value = '';
    } else {
      uni.showToast({
        title: '提交失败，请重试',
        icon: 'none',
      });
    }
  } catch (error) {
    console.error('提交答案失败:', error);
    uni.showToast({
      title: '提交答案失败，请重试',
      icon: 'none',
    });
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.practice-page {
  min-height: 100vh;
  padding: 40rpx;
}

.start-container {
  padding-top: 200rpx;
  text-align: center;
}

.welcome {
  margin-bottom: 100rpx;
}

.welcome-title {
  display: block;
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
}

.welcome-subtitle {
  display: block;
  font-size: 28rpx;
  color: #999;
}

.source-selector {
  margin-bottom: 60rpx;
  padding: 40rpx;
  background: #fff;
  border-radius: 16rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.source-label {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 24rpx;
  font-weight: 500;
}

.source-options {
  display: flex;
  gap: 16rpx;
}

.source-option {
  flex: 1;
  padding: 20rpx;
  text-align: center;
  background: #f5f5f5;
  color: #666;
  border-radius: 12rpx;
  font-size: 26rpx;
  border: 2rpx solid transparent;
  transition: all 0.3s;
}

.source-option.active {
  background: #e6f7ff;
  color: #1890ff;
  border-color: #1890ff;
  font-weight: 500;
}

.source-option.generated.active {
  background: #f6ffed;
  color: #52c41a;
  border-color: #52c41a;
}

.question-container {
  max-width: 1000rpx;
  margin: 0 auto;
}

.progress {
  text-align: center;
  font-size: 28rpx;
  color: #666;
  margin-bottom: 20rpx;
}

.navigation-bar {
  display: flex;
  justify-content: space-between;
  margin-bottom: 40rpx;
  gap: 20rpx;
}

.nav-btn {
  flex: 1;
  height: 60rpx;
  line-height: 60rpx;
  background: #f5f5f5;
  color: #333;
  border-radius: 8rpx;
  border: none;
  font-size: 24rpx;
}

.nav-btn:disabled {
  opacity: 0.5;
  background: #e0e0e0;
}

.question-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 40rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
}

.question-header {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 32rpx;
  flex-wrap: wrap;
}

.question-type {
  display: inline-block;
  padding: 8rpx 20rpx;
  background: #e6f7ff;
  color: #1890ff;
  border-radius: 8rpx;
  font-size: 24rpx;
}

.source-badge {
  display: inline-block;
  padding: 8rpx 20rpx;
  border-radius: 8rpx;
  font-size: 22rpx;
  font-weight: 500;
}

.source-badge.generated {
  background: #f6ffed;
  color: #52c41a;
  border: 1rpx solid #b7eb8f;
}

.source-badge.imported {
  background: #fff7e6;
  color: #fa8c16;
  border: 1rpx solid #ffd591;
}

.question-stem {
  font-size: 32rpx;
  color: #333;
  line-height: 1.8;
  margin-bottom: 40rpx;
  white-space: pre-wrap;
}

.options {
  margin-bottom: 40rpx;
}

.option-item {
  display: flex;
  align-items: flex-start;
  padding: 24rpx;
  background: #f5f5f5;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  border: 2rpx solid transparent;
  transition: all 0.3s;
}

.option-item.selected {
  background: #e6f7ff;
  border-color: #1890ff;
}

.option-label {
  font-weight: bold;
  color: #1890ff;
  margin-right: 16rpx;
  font-size: 28rpx;
}

.option-text {
  flex: 1;
  font-size: 28rpx;
  color: #333;
  line-height: 1.6;
}

.empty {
  padding-top: 300rpx;
  text-align: center;
  color: #999;
  font-size: 28rpx;
}
</style>

