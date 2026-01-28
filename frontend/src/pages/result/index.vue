<template>
  <view class="result-page">
    <view v-if="result" class="result-container">
      <!-- 结果状态 -->
      <view class="result-status" :class="result.is_correct ? 'correct' : 'wrong'">
        <text class="status-icon">{{ result.is_correct ? '✓' : '✗' }}</text>
        <text class="status-text">{{ result.is_correct ? '回答正确' : '回答错误' }}</text>
      </view>

      <!-- 答案信息 -->
      <view class="answer-info">
        <view class="info-item">
          <text class="info-label">正确答案：</text>
          <text class="info-value">{{ result.correct_answer }}</text>
        </view>
      </view>

      <!-- 错因分析（仅错题） -->
      <view v-if="!result.is_correct" class="analysis-card">
        <view class="card-title">错因分析</view>

        <view v-if="result.analysis">
          <view class="analysis-item">
            <text class="analysis-label">错误类型：</text>
            <text class="analysis-value">{{ result.analysis.error_type }}</text>
          </view>

          <view class="analysis-item">
            <text class="analysis-label">证据：</text>
            <text class="analysis-value">{{ result.analysis.evidence }}</text>
          </view>

          <view class="analysis-item">
            <text class="analysis-label">解释：</text>
            <text class="analysis-value">{{ result.analysis.explanation }}</text>
          </view>

          <view class="tags">
            <text class="tags-label">知识点：</text>
            <view class="tag-list">
              <text
                v-for="tag in result.analysis.knowledge_tags"
                :key="tag"
                class="tag"
              >
                {{ tag }}
              </text>
            </view>
          </view>

          <button class="btn-regenerate" @click="regenerateAnalysis" :loading="analyzing">
            重新生成
          </button>
        </view>

        <view v-else class="no-analysis">
          <text class="no-analysis-text">暂无错因分析</text>
          <button class="btn-generate" @click="generateNewAnalysis" :loading="analyzing">
            生成错因分析
          </button>
        </view>
      </view>

      <!-- 操作按钮 -->
      <view class="actions">
        <button class="btn-primary" @click="nextQuestion">
          {{ hasNext ? '下一题' : '完成练习' }}
        </button>
        <button class="btn-secondary" @click="retryPractice">
          再练一下
        </button>
      </view>
    </view>

    <view v-else class="loading">
      <text>加载中...</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import type { AttemptResponse } from '@/api/attempts';
import { usePracticeStore } from '@/stores/practice';
import { createMiniPractice } from '@/api/recommendations';
import { generateAnalysis } from '@/api/attempts';

const practiceStore = usePracticeStore();

const result = ref<AttemptResponse | null>(null);
const analyzing = ref(false);

const hasNext = computed(() => {
  return practiceStore.currentIndex < practiceStore.items.length - 1;
});

onLoad((options: any) => {
  // 从练习 store 获取最后一次的结果
  const results = practiceStore.results;
  if (results.length > 0) {
    result.value = results[results.length - 1];
  }
});

function nextQuestion() {
  if (hasNext.value) {
    // 还有下一题，返回练习页
    practiceStore.nextItem();
    uni.navigateBack();
  } else {
    // 练习完成，返回首页
    practiceStore.reset();
    uni.switchTab({
      url: '/pages/practice/index',
    });
  }
}

async function retryPractice() {
  // 显示加载提示
  uni.showLoading({
    title: '正在生成题目...',
    mask: true,
  });

  try {
    // 再练一下时，如果当前题目是AI生成的，也使用AI生成新题目
    const currentItem = practiceStore.items[practiceStore.currentIndex];
    const source = currentItem?.source === 'generated' ? 'generated' : undefined;
    
    const res = await createMiniPractice(5, source);
    
    uni.hideLoading();
    
    if (res.data && res.data.items && res.data.items.length > 0) {
      // 如果有描述信息，显示给用户
      if (res.data.description) {
        uni.showToast({
          title: res.data.description,
          icon: 'none',
          duration: 2000,
        });
        // 等待提示显示完成后再跳转
        setTimeout(() => {
          if (res.data) {
            practiceStore.setItems(res.data.items);
          }
          uni.navigateBack();
        }, 2000);
      } else {
        practiceStore.setItems(res.data.items);
        uni.navigateBack();
      }
    } else {
      uni.showToast({
        title: '暂无可用题目',
        icon: 'none',
      });
    }
  } catch (error) {
    console.error('创建练习失败:', error);
    uni.hideLoading();
    uni.showToast({
      title: '创建练习失败，请重试',
      icon: 'none',
    });
  }
}

async function generateNewAnalysis() {
  if (!result.value) return;
  
  analyzing.value = true;
  uni.showLoading({
    title: '正在生成分析...',
    mask: true,
  });
  
  try {
    const res = await generateAnalysis(result.value.attempt_id);
    uni.hideLoading();
    
    if (res.data) {
      // 更新结果中的分析
      result.value.analysis = res.data;
      
      // 同步更新store中的结果
      practiceStore.updateLastResult(res.data);
      
      uni.showToast({
        title: '分析生成成功',
        icon: 'success',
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
    analyzing.value = false;
  }
}

async function regenerateAnalysis() {
  await generateNewAnalysis();
}
</script>

<style scoped>
.result-page {
  min-height: 100vh;
  padding: 40rpx;
  background: #f5f5f5;
}

.result-container {
  max-width: 1000rpx;
  margin: 0 auto;
}

.result-status {
  background: #fff;
  border-radius: 24rpx;
  padding: 60rpx;
  text-align: center;
  margin-bottom: 32rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
}

.result-status.correct {
  background: linear-gradient(135deg, #52c41a 0%, #73d13d 100%);
  color: #fff;
}

.result-status.wrong {
  background: linear-gradient(135deg, #ff4d4f 0%, #ff7875 100%);
  color: #fff;
}

.status-icon {
  display: block;
  font-size: 100rpx;
  margin-bottom: 20rpx;
}

.status-text {
  display: block;
  font-size: 40rpx;
  font-weight: bold;
}

.answer-info {
  background: #fff;
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
}

.info-item {
  margin-bottom: 16rpx;
}

.info-label {
  color: #666;
  font-size: 28rpx;
}

.info-value {
  color: #333;
  font-size: 32rpx;
  font-weight: bold;
  margin-left: 16rpx;
}

.analysis-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
}

.card-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 32rpx;
}

.analysis-item {
  margin-bottom: 24rpx;
}

.analysis-label {
  display: block;
  color: #666;
  font-size: 24rpx;
  margin-bottom: 8rpx;
}

.analysis-value {
  display: block;
  color: #333;
  font-size: 28rpx;
  line-height: 1.6;
}

.tags {
  margin-top: 32rpx;
  padding-top: 32rpx;
  border-top: 1rpx solid #f0f0f0;
}

.tags-label {
  display: block;
  color: #666;
  font-size: 24rpx;
  margin-bottom: 16rpx;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.tag {
  display: inline-block;
  padding: 8rpx 20rpx;
  background: #e6f7ff;
  color: #1890ff;
  border-radius: 8rpx;
  font-size: 24rpx;
}

.no-analysis {
  text-align: center;
  padding: 40rpx 0;
}

.no-analysis-text {
  display: block;
  color: #999;
  font-size: 28rpx;
  margin-bottom: 32rpx;
}

.btn-generate {
  width: 100%;
  height: 80rpx;
  line-height: 80rpx;
  background: linear-gradient(135deg, #1890ff 0%, #36cfc9 100%);
  color: #fff;
  border-radius: 12rpx;
  border: none;
  font-size: 28rpx;
  font-weight: bold;
}

.btn-regenerate {
  width: 100%;
  height: 70rpx;
  line-height: 70rpx;
  background: #f5f5f5;
  color: #666;
  border-radius: 12rpx;
  border: 1rpx solid #d9d9d9;
  margin-top: 24rpx;
  font-size: 26rpx;
}

.actions {
  margin-top: 40rpx;
}

.actions button {
  margin-bottom: 20rpx;
}

.loading {
  padding-top: 300rpx;
  text-align: center;
  color: #999;
  font-size: 28rpx;
}
</style>

