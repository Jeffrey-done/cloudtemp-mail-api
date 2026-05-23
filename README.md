# 🍬 临时域名邮箱系统 (Temporary Email System)

一个基于 Cloudflare Worker + D1 的免费临时邮箱系统，支持自定义域名、实时收信。

## 架构

```
[React 前端] → [Express 代理服务器] → [Cloudflare Worker] → [D1 数据库]
                                              ↑
                              Cloudflare Email Routing 投递邮件
```

## 快速开始

### 1. 部署 Cloudflare Worker（邮件后端）

详细步骤见 [`cloudflare-worker/DEPLOY_README.md`](./cloudflare-worker/DEPLOY_README.md)

简要流程：
1. 在 Cloudflare 创建 D1 数据库 `temp_email_db`
2. 编辑 `cloudflare-worker/wrangler.toml`，填入你的域名、密钥和数据库 ID
3. 执行 `npx wrangler d1 execute temp_email_db --remote --file=schema.sql` 初始化表
4. 执行 `npx wrangler deploy` 部署 Worker
5. 在 Cloudflare 控制台为你的域名开启 **Email Routing**，设置 Catch-all 规则指向该 Worker

### 2. 运行前端

```bash
npm install
cp .env.example .env.local
```

编辑 `.env.local`，填入：
- `CLOUDFLARE_WORKER_URL` — 你部署的 Worker 地址
- `GEMINI_API_KEY` — (可选) Gemini API 密钥

```bash
npm run dev
```

访问 `http://localhost:3000` 即可使用。

### 3. 生产部署

```bash
npm run build
npm start
```

## 绑定自己的域名

1. 在域名注册商处将域名 DNS 托管到 Cloudflare
2. 在 `cloudflare-worker/wrangler.toml` 的 `DOMAINS` 中添加你的域名（多个用逗号分隔）
3. 在 Cloudflare 控制台 → 你的域名 → Email → Email Routing：
   - 启用 Email Routing，按提示添加 MX 记录
   - 创建 Catch-all 规则 → Send to Worker → 选择你的 Worker
4. 重新部署 Worker：`npx wrangler deploy`

支持同时绑定多个域名，只需在 `DOMAINS` 中逗号分隔即可。

## 技术栈

- **前端**: React 19 + TypeScript + Tailwind CSS + Vite
- **代理层**: Express (Node.js)
- **邮件后端**: Cloudflare Worker + D1 + Email Routing
- **邮件解析**: postal-mime
