# 后端 Dockerfile
FROM node:20-alpine

# 安装 openssl 和其他必要的依赖
RUN apk add --no-cache openssl

# 设置工作目录
WORKDIR /app

# 复制 package 文件
COPY package*.json ./

# 安装依赖
RUN npm ci

# 复制 Prisma schema
COPY prisma ./prisma/

# 生成 Prisma Client
RUN npx prisma generate

# 复制源代码
COPY . .

# 暴露端口
EXPOSE 3000

# 启动命令（在 docker-compose 中覆盖）
CMD ["npm", "run", "start:dev"]

