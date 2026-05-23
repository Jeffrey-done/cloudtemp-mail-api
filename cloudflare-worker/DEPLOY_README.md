# 🍬 糖果临时域名邮箱 —— Cloudflare 部署指南

这是一份为你量身定制的完整 Cloudflare 部署文档。只需简单 3 步，你就可以利用 Cloudflare 的免费计划（Workers + D1 + Email Routing）搭建属于你自己的免费临时域名邮箱后台，并配合前端完美实时收信！

---

## 📂 项目结构

在你的项目根目录下，我们为你生成了专门的 `cloudflare-worker` 部署文件夹：
- `src/index.js` — 核心高性能 Cloudflare Worker 脚本。完美连接 Cloudflare D1 数据库、解析传入邮件，并提供 `/api/` 路由。
- `wrangler.toml` — Cloudflare 部署配置文件（绑定 D1 及配置域名）。
- `schema.sql` — Cloudflare D1 数据库初始化脚本。

---

## 🛠️ 第一步：初始化 D1 数据库与密钥配置

1. 打开并登录 [Cloudflare 控制台](https://dash.cloudflare.com/)。
2. 在左侧选择 **KV & D1** -> **D1**。
3. 点击 **Create database** (创建数据库)，命名为 `temp_email_db`，然后创建。
4. 创建成功后，你将看到两行关键信息：`database_name` 和 `database_id` (一个 UUID)。
5. 打开 `/cloudflare-worker/wrangler.toml` 文件：
   - 将 `database_id` 替换为你刚刚创建的数据库的 UUID。
   - 在 `[vars]` 中：
     - `DOMAINS` 修改为你要绑定的域名列表（例如：`calc-mail.top,ommmo.eu.cc`），用英文逗号分隔。
     - `JWT_SECRET` 修改为一个随机的强安全密钥。

---

## ⚡ 第二步：部署 Worker 并导入数据库表

请确保你已经安装了 `nodejs` 环境，在本地打开终端：

1. 进入 `cloudflare-worker` 目录：
   ```bash
   cd cloudflare-worker
   ```

2. 安装邮件解析依赖包 `postal-mime` (这能极速又完美地解析包括中文、附件在内的多格式电子邮件)：
   ```bash
   npm install postal-mime
   ```

3. 登录你的 Cloudflare 账户：
   ```bash
   npx wrangler login
   ```

4. 执行数据库初始化脚本，快速在 Cloudflare 云上构建邮件历史表：
   ```bash
   npx wrangler d1 execute temp_email_db --remote --file=schema.sql
   ```

5. 发布你的 Worker 脚本：
   ```bash
   npx wrangler deploy
   ```

发布完成后，终端会打印出你专门的 Worker 地址，形式形如：`https://cloudflare-temp-email-backend.<your-subdomain>.workers.dev`。

---

## 📬 第三步：绑定临时域名路由到 Worker (最关键的一步)

为了让外部发来的电子邮件能自动投递到我们的 Worker，请进行如下设置：

1. 登录 Cloudflare 后台，点击你所配置的**自定义域名**（你的邮箱后缀域名）。
2. 在左侧导航菜单，点击 **Email** (电子邮件) -> **Email Routing** (电子邮件路由)。
3. 如果尚未启用 Email Routing，请点击启用，并在 DNS 设置一键添加 Cloudflare 提示的 MX 记录。
4. 在下面的 **Routing Rules** (路由规则) 页面下：
   - 点击 **Create Rule** (创建规则)。
   - **Custom address** (自定义地址)：选择 **Catch-all** (捕获所有邮箱)，表示只要是发往你这个域名的任何前缀（如: sweet, abc, system），都会自动被捕获。
   - **Action** (操作)：选择 **Send to Worker** (发送至 Worker)。
   - **Destination** (目的地)：选择第二步中部署的 Worker 名（即: `cloudflare-temp-email-backend`）。
5. 保存！现在，任何发到这域名的后缀邮件都会被瞬间拦截，并通过 `postal-mime` 毫秒级解析保存在你的 D1 数据库中了。

---

## 🎨 第四步：将网页前端连接到你的 Cloudflare Worker

你的网页客户端现在可以直接读取你专属的数据。

1. 打开本前端应用的运行环境配置（例如本系统的 Secrets 或环境变量）。
2. 在环境变量中添加：
   - `CLOUDFLARE_WORKER_URL` = `你的 Worker 部署网址` (例如: `https://cloudflare-temp-email-backend.<your-subdomain>.workers.dev`)
3. 重启服务器或刷新前端，应用便会自动改为请求你专属的 Cloudflare 后台数据库，实现 100% 的真实托管！

---

### 🎉 祝贺！你的顶级免费临时域名邮箱平台建设完毕！
现在，用你优雅的网页端一触即达去摇号、接验证码、管理信箱吧！
🍭 吃颗糖，收封信 — 属于你自己的私域邮箱。
