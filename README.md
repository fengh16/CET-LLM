# CET-LLM 学习系统

基于大模型的 CET-4/6 错题分析与针对性练习系统。

## 核心特性

- 📝 **智能错因分析**：利用 LLM 分析错题原因，提取知识点标签
- 🔍 **向量检索推荐**：基于知识点进行相似题目检索
- 🎯 **针对性练习**：根据掌握度生成个性化练习
- 📊 **掌握度看板**：可视化展示学习进度和薄弱环节
- 📚 **错题本管理**：按知识点分类管理错题

## 技术栈

### 前端
- uni-app + Vue 3 + TypeScript
- Pinia (状态管理)
- Vite (构建工具)

### 后端
- Node.js + NestJS
- Prisma ORM + PostgreSQL
- pgvector (向量检索)
- Redis (缓存)

### 测试
- Vitest / Jest (单元测试)
- Playwright (E2E 测试)

## 本地启动

见`QUICKSTART-`开头的`.md`文件。

## Linux服务器docker

（之前没安装docker）

安装依赖与密钥

```
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/$(. /etc/os-release; echo "$ID")/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
```

添加 Docker 源

```
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
https://download.docker.com/linux/$(. /etc/os-release; echo "$ID") \
$(. /etc/os-release; echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
```

安装

```
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

设置代理

编辑`/etc/docker/daemon.json`
```
(base) root@my_server:~/CET-LLM# cat /etc/docker/daemon.json
{ "registry-mirrors": ["https://docker.1ms.run"] }
```

设置docker-compose

```
sudo apt-get update
sudo apt-get install -y docker-compose-plugin
```

重启

```
systemctl daemon-reload
systemctl restart docker
```

设置网址

`docker-compose.yml`里面：

```
- VITE_API_BASE_URL=${VITE_API_BASE_URL:-https://www.cetllm.top/api/v1}
```

启动

`docker compose build --no-cache`
`docker compose up`

数据还原

来自QUICKSTART文件里面，数据还原部分：

```
(base) root@my_server:~/CET-LLM# docker cp backend/cetllm_2025-11-02_070711.dump cet-llm-postgres:/tmp/backup.dump
Successfully copied 37.4kB to cet-llm-postgres:/tmp/backup.dump
(base) root@my_server:~/CET-LLM# docker exec cet-llm-postgres pg_restore -U cetllm -d cetllm --clean --if-exists /tmp/backup.dump
```

nginx设置见对应的文件。域名要和上面的VITE_API_BASE_URL匹配。


## 小程序版本

https://ask.dcloud.net.cn/article/35878

用 HBuilderX 打开 frontend 文件夹。但是不能直接用小程序。评论区有人说，【解决方式：Hbuiler中 右击根目录文件 选择 “重新识别项目类型” 右小角提示识别后 再运行就可以了】。

小程序账号：直接在 mp.weixin.qq.com 用微信扫码登录就行。

但是需要配置一下appid之类的。还没弄。


## 项目结构

```
CET-LLM/
├── backend/              # NestJS 后端
│   ├── src/
│   │   ├── auth/        # 认证模块
│   │   ├── users/       # 用户模块
│   │   ├── items/       # 题目模块
│   │   ├── attempts/    # 做题记录模块
│   │   ├── recommendations/ # 推荐模块
│   │   ├── dashboard/   # 看板模块
│   │   ├── llm/         # LLM 服务
│   │   └── search/      # 检索模块
│   ├── prisma/          # 数据库 schema 和迁移
│   └── test/            # 测试文件
├── frontend/            # uni-app 前端
│   ├── src/
│   │   ├── pages/       # 页面
│   │   ├── components/  # 组件
│   │   ├── stores/      # Pinia stores
│   │   └── utils/       # 工具函数
├── e2e/                 # Playwright E2E 测试
├── docker-compose.yml   # Docker 编排
└── .github/workflows/   # CI/CD 配置
```

## API 文档

详细的 API 文档请访问 Swagger UI: http://localhost:3000/docs

## 数据库数据导出

```
C:\Users\Henry>docker exec -it cet-llm-postgres bash
root@95196c9280ee:/# pg_dump -U cetllm -d cetllm -F c -Z 9 -f /tmp/cetllm_$(date +%F_%H%M%S).dump
root@95196c9280ee:/# ls tmp
cetllm_2025-11-02_060934.dump  cetllm_2025-11-02_070711.dump
root@95196c9280ee:/# exit
exit

# 之后导出到本地
docker cp cet-llm-postgres:/tmp/cetllm_2025-11-02_070711.dump .
```