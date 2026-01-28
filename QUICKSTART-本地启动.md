# 快速开始指南

## Windows 环境快速启动

### 1. 安装依赖

```powershell
# 安装后端依赖
cd backend
npm install
cd ..

# 安装前端依赖
cd frontend
npm install --legacy-peer-deps
cd ..

# 安装测试依赖
cd e2e
npm install
cd ..
```

### 2. 启动数据库

安装好docker desktop之后：

```powershell
docker-compose build --no-cache
docker-compose up postgres redis
```

我还修改了密码。如果之前创建过pg的容器的话，直接`docker-compose up postgres redis`是不会重启的。这时候需要手动修改密码，具体操作是：`docker exec -it cet-llm-postgres bash`，然后`psql -U cetllm -d cetllm`，再`ALTER USER cetllm WITH PASSWORD 'cetllmqwe4pzui';`。

数据还原：`docker cp backend\cetllm_2025-11-02_070711.dump cet-llm-postgres:/tmp/backup.dump`之后`docker exec cet-llm-postgres pg_restore -U cetllm -d cetllm --clean --if-exists /tmp/backup.dump`。

### 3. 配置环境变量

直接修改`backend/.env`

### 4. （如果还原了数据，就不用做这一步）初始化数据库

```
cd backend

# 生成 Prisma Client
npx prisma generate

# 运行迁移
npx prisma migrate dev --name init

# 导入种子数据
npx prisma db seed

cd ..
```

### 5. 启动服务

终端1（后端）：
```powershell
cd backend
npm run start:dev
```

终端2（前端）：
```powershell
cd frontend
npm run dev:h5
```

### 6. 访问应用

- **前端 H5**: http://localhost:5173
- **后端 API**: http://localhost:3000
- **API 文档**: http://localhost:3000/docs
- **健康检查**: http://localhost:3000/healthz

### 7. 测试账号

- 邮箱: `test@example.com`
- 密码: `password123`

### 代码检查

```powershell
# 后端 Lint
cd backend
npm run lint

# 前端 Lint
cd frontend
npm run lint

# 格式化所有代码
npm run format
```

### 运行测试

```powershell
# 后端测试
cd e2e
npm test
```
