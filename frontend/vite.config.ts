import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [uni()],
  server: {
    host: '0.0.0.0', // 允许 Docker 容器访问
    port: 5173,
    strictPort: true,
    watch: {
      usePolling: true, // Docker 中需要启用轮询
    },
  },
});
