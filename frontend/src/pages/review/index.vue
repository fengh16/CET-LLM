<template>
  <view class="review-page">
    <view class="header">
      <text class="title">错题本</text>
      <view class="refresh-btn" @click="loadErrorBook">
        <text class="refresh-text">刷新</text>
      </view>
    </view>

    <view v-if="errorItems.length > 0" class="error-list">
      <view
        v-for="item in errorItems"
        :key="item.attempt_id"
        class="error-card"
        @click="showDetail(item)"
      >
        <view class="card-header">
          <view 
            v-if="item.item.source === 'generated'" 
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

        <view class="question-stem">{{ item.item.stem }}</view>

        <!-- 显示选项 -->
        <view v-if="item.item.optionsJson" class="options">
          <view
            v-for="(option, key) in item.item.optionsJson"
            :key="key"
            class="option-item"
            :class="{ 
              'is-correct': key === item.item.answer,
              'is-wrong': key === item.user_answer && key !== item.item.answer
            }"
          >
            <text class="option-label">{{ key }}.</text>
            <text class="option-text">{{ option }}</text>
            <text v-if="key === item.item.answer" class="option-badge correct">✓ 正确答案</text>
            <text v-else-if="key === item.user_answer" class="option-badge wrong">✗ 你的答案</text>
          </view>
        </view>

        <view v-if="item.analysis" class="tags">
          <text
            v-for="tag in item.analysis.knowledge_tags"
            :key="tag"
            class="tag"
          >
            {{ tag }}
          </text>
        </view>

        <view class="analysis-section">
          <button 
            class="analysis-btn" 
            :class="{ 'has-analysis': item.analysis }"
            @click.stop="handleAnalysis(item)"
          >
            {{ item.analysis ? '查看错因分析' : '生成错因分析' }}
          </button>
        </view>
      </view>
    </view>

    <view v-else-if="!loading" class="empty">
      <text>暂无错题记录</text>
      <text class="empty-tip">开始练习来积累错题吧！</text>
    </view>

    <view v-if="loading" class="loading">
      <text>加载中...</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { getErrorBook } from '@/api/dashboard';
import type { ErrorBookItem } from '@/api/dashboard';
import { generateAnalysis } from '@/api/attempts';

const errorItems = ref<ErrorBookItem[]>([]);
const loading = ref(false);
const page = ref(1);
const analyzingId = ref<string>('');

onMounted(() => {
  loadErrorBook();
});

// 页面显示时刷新错题本（从其他页面返回时）
onShow(() => {
  loadErrorBook();
});

async function loadErrorBook() {
  loading.value = true;
  try {
    console.log('[错题本] 开始加载，page:', page.value);
    const res = await getErrorBook(undefined, page.value);
    console.log('[错题本] API响应:', res);
    console.log('[错题本] res.data:', res.data);
    console.log('[错题本] res.data.items:', res.data?.items);
    console.log('[错题本] items数量:', res.data?.items?.length);
    
    if (res.data && res.data.items) {
      errorItems.value = res.data.items;
      console.log('[错题本] 已设置errorItems，数量:', errorItems.value.length);
    } else {
      errorItems.value = [];
      console.log('[错题本] 没有items数据，设置为空数组');
    }
  } catch (error) {
    console.error('加载错题本失败:', error);
    uni.showToast({
      title: '加载错题本失败，请重试',
      icon: 'none',
    });
  } finally {
    loading.value = false;
  }
}

async function handleAnalysis(item: ErrorBookItem) {
  if (item.analysis) {
    // 如果已有分析，显示分析并询问是否重新生成
    uni.showModal({
      title: '错因分析',
      content: `错误类型：${item.analysis.error_type}\n\n证据：${item.analysis.evidence}\n\n解释：${item.analysis.explanation}`,
      confirmText: '重新生成',
      cancelText: '关闭',
      success: async (res) => {
        if (res.confirm) {
          await generateNewAnalysis(item);
        }
      },
    });
  } else {
    // 如果没有分析，直接生成
    await generateNewAnalysis(item);
  }
}

async function generateNewAnalysis(item: ErrorBookItem) {
  analyzingId.value = item.attempt_id;
  uni.showLoading({
    title: '正在生成分析...',
    mask: true,
  });
  
  try {
    const res = await generateAnalysis(item.attempt_id);
    uni.hideLoading();
    
    if (res.data) {
      // 更新本地数据
      const index = errorItems.value.findIndex(i => i.attempt_id === item.attempt_id);
      if (index !== -1) {
        errorItems.value[index].analysis = res.data;
      }
      
      // 显示分析结果
      uni.showModal({
        title: '错因分析',
        content: `错误类型：${res.data.error_type}\n\n证据：${res.data.evidence}\n\n解释：${res.data.explanation}`,
        showCancel: false,
      });
    } else {
      uni.showToast({
        title: '生成失败，请重试',
        icon: 'none',
      });
    }
  } catch (error) {
    console.error('生成错因分析失败:', error);
    uni.hideLoading();
    uni.showToast({
      title: '生成失败，请重试',
      icon: 'none',
    });
  } finally {
    analyzingId.value = '';
  }
}

function showDetail(item: ErrorBookItem) {
  if (!item.analysis) {
    uni.showModal({
      title: '错题详情',
      content: '暂无错题分析',
      showCancel: false,
    });
    return;
  }
  
  uni.showModal({
    title: '错题详情',
    content: `错误类型：${item.analysis.error_type}\n\n证据：${item.analysis.evidence}\n\n解释：${item.analysis.explanation}`,
    showCancel: false,
  });
}
</script>

<style scoped>
.review-page {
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

.refresh-btn {
  padding: 12rpx 24rpx;
  background: #f5f5f5;
  border-radius: 8rpx;
  cursor: pointer;
}

.refresh-text {
  font-size: 24rpx;
  color: #666;
}

.error-list {
  padding: 32rpx;
}

.error-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.card-header {
  margin-bottom: 16rpx;
}

.source-badge {
  display: inline-block;
  padding: 6rpx 16rpx;
  border-radius: 6rpx;
  font-size: 20rpx;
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
  font-size: 28rpx;
  color: #333;
  line-height: 1.6;
  margin-bottom: 24rpx;
}

.options {
  margin-bottom: 24rpx;
}

.option-item {
  display: flex;
  align-items: flex-start;
  padding: 20rpx;
  background: #f5f5f5;
  border-radius: 12rpx;
  margin-bottom: 16rpx;
  border: 2rpx solid transparent;
  position: relative;
}

.option-item.is-correct {
  background: #f6ffed;
  border-color: #52c41a;
}

.option-item.is-wrong {
  background: #fff1f0;
  border-color: #ff4d4f;
}

.option-label {
  font-weight: bold;
  color: #333;
  margin-right: 12rpx;
  font-size: 26rpx;
  flex-shrink: 0;
}

.option-text {
  flex: 1;
  font-size: 26rpx;
  color: #333;
  line-height: 1.6;
}

.option-badge {
  margin-left: 12rpx;
  padding: 4rpx 12rpx;
  border-radius: 6rpx;
  font-size: 20rpx;
  white-space: nowrap;
  flex-shrink: 0;
}

.option-badge.correct {
  background: #52c41a;
  color: #fff;
}

.option-badge.wrong {
  background: #ff4d4f;
  color: #fff;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 16rpx;
}

.tag {
  display: inline-block;
  padding: 6rpx 16rpx;
  background: #fff7e6;
  color: #fa8c16;
  border-radius: 6rpx;
  font-size: 22rpx;
}

.analysis-section {
  margin-top: 16rpx;
}

.analysis-btn {
  width: 100%;
  padding: 16rpx;
  background: #f0f0f0;
  color: #666;
  border: none;
  border-radius: 8rpx;
  font-size: 24rpx;
}

.analysis-btn.has-analysis {
  background: #e6f7ff;
  color: #1890ff;
}

.error-type {
  color: #ff4d4f;
  font-size: 24rpx;
}

.empty {
  padding-top: 300rpx;
  text-align: center;
}

.empty text {
  display: block;
  color: #999;
  font-size: 28rpx;
}

.empty-tip {
  margin-top: 16rpx;
  font-size: 24rpx !important;
  color: #ccc !important;
}

.loading {
  padding-top: 300rpx;
  text-align: center;
  color: #999;
  font-size: 28rpx;
}
</style>

