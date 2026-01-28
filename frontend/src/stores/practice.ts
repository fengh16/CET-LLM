import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { Item } from '@/api/items';
import type { AttemptResponse } from '@/api/attempts';

export const usePracticeStore = defineStore('practice', () => {
  const currentItem = ref<Item | null>(null);
  const currentIndex = ref(0);
  const items = ref<Item[]>([]);
  const results = ref<AttemptResponse[]>([]);
  const startTime = ref(0);

  /**
   * 设置练习题目列表
   */
  function setItems(newItems: Item[]) {
    items.value = newItems;
    currentIndex.value = 0;
    results.value = [];
    if (newItems.length > 0) {
      currentItem.value = newItems[0];
      startTime.value = Date.now();
    }
  }

  /**
   * 提交当前题目答案
   */
  function submitAnswer(result: AttemptResponse) {
    results.value.push(result);
  }

  /**
   * 更新最后一次答题的结果（用于更新错因分析）
   */
  function updateLastResult(analysis: any) {
    if (results.value.length > 0) {
      results.value[results.value.length - 1].analysis = analysis;
    }
  }

  /**
   * 下一题
   */
  function nextItem() {
    if (currentIndex.value < items.value.length - 1) {
      currentIndex.value++;
      currentItem.value = items.value[currentIndex.value];
      startTime.value = Date.now();
      return true;
    }
    return false;
  }

  /**
   * 上一题
   */
  function previousItem() {
    if (currentIndex.value > 0) {
      currentIndex.value--;
      currentItem.value = items.value[currentIndex.value];
      startTime.value = Date.now();
      return true;
    }
    return false;
  }

  /**
   * 计算答题耗时
   */
  function getLatency() {
    return Date.now() - startTime.value;
  }

  /**
   * 重置状态
   */
  function reset() {
    currentItem.value = null;
    currentIndex.value = 0;
    items.value = [];
    results.value = [];
    startTime.value = 0;
  }

  return {
    currentItem,
    currentIndex,
    items,
    results,
    setItems,
    submitAnswer,
    updateLastResult,
    nextItem,
    previousItem,
    getLatency,
    reset,
  };
});