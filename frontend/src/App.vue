<script setup lang="ts">
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";
import { useUserStore } from "@/stores/user";

const userStore = useUserStore();

onLaunch(() => {
  console.log("App Launch");
  // 初始化用户状态
  userStore.init();
  
  // 检查是否已登录，未登录则跳转到登录页
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  const route = currentPage?.route || '';
  
  // 如果不是登录页且未登录，跳转到登录页
  if (route !== 'pages/login/index' && !userStore.isLoggedIn) {
    setTimeout(() => {
      uni.reLaunch({
        url: '/pages/login/index',
      });
    }, 100);
  }
});

onShow(() => {
  console.log("App Show");
});

onHide(() => {
  console.log("App Hide");
});
</script>

<style>
/* 全局样式 */
page {
  background-color: #f5f5f5;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial,
    sans-serif;
}

.container {
  padding: 20rpx;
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
  text-align: center;
}

.btn-secondary {
  width: 100%;
  height: 88rpx;
  line-height: 88rpx;
  background: #fff;
  color: #007aff;
  border: 2rpx solid #007aff;
  border-radius: 12rpx;
  font-size: 32rpx;
  text-align: center;
}
</style>
