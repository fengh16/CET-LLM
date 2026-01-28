# 前端 Dockerfile
# 使用完整的 Node 镜像而不是 alpine，避免原生模块兼容问题
FROM node:20

# 设置工作目录
WORKDIR /app

# 复制 package 文件
COPY package*.json ./

# 安装依赖并强制安装 rollup 的原生依赖
RUN npm install --legacy-peer-deps && \
    npm install --no-save --legacy-peer-deps @rollup/rollup-linux-x64-gnu

# 复制源代码
COPY . .

# 暴露端口
EXPOSE 5173

# 启动命令（在 docker-compose 中覆盖）
CMD ["npm", "run", "dev:h5"]

