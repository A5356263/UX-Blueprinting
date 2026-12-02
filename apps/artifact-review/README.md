# DSH 产物评审服务

V0 接收工作台选中发布的一份 Markdown 页面规格。访客通过链接阅读固定版本，并在同一页实时评论和回复。发布版本保存在 SQLite，评论保存在该版本对应的 Liveblocks 私有房间。

## 本地运行

需要 Node.js 24 和 Liveblocks 测试项目。复制 `.env.example` 为 `.env.local`，并填入：

| 配置 | 用途 |
| --- | --- |
| `REVIEW_PUBLIC_BASE_URL` | 浏览器访问使用的站点源。开发时可使用例子里的环回地址，跨设备联调使用固定 HTTPS 源。 |
| `REVIEW_PUBLISH_KEY` | 可信发布端的 API 密钥。与 DSH 的 `UXBP_REVIEW_PUBLISH_KEY` 一致。 |
| `REVIEW_GUEST_SIGNING_KEY` | 独立随机密钥，用于签名匿名访客 cookie。浏览器仅接收签名 cookie。 |
| `REVIEW_DB_PATH` | SQLite 文件绝对路径。跨重启验收时使用持续可写的磁盘。 |
| `LIVEBLOCKS_SECRET_KEY` | 测试项目服务端密钥。勿用浏览器公开密钥代替。 |

从本目录运行：

```sh
npm ci
npm test
npm run build
npm start
```

开发时可运行 `npm run dev`。先配置 DSH 宿主的 `UXBP_REVIEW_BASE_URL`、`UXBP_REVIEW_PUBLISH_KEY` 和独立且稳定的 `UXBP_REVIEW_IDEMPOTENCY_SECRET`，再重启宿主。从插件「产物」页进入任务并选中页面规格，确认发布后复制链接。旧链接可在「产物」页的「已发布」中管理。

测试使用模拟 Liveblocks 适配器验证版本隔离、权限、重复提交、重试和撤回。真实评论验收使用脱敏规格和两个互相独立的浏览器会话，检查是否能实时回复、访问是否按版本隔离，以及撤回后新访问是否被拒绝。

## 部署边界

以一个 Node.js 进程部署该应用，SQLite 放在同一宿主的持久化磁盘。作者端和访客能访问评审站点，访客浏览器也能连接 Liveblocks。部署入口的日志需省略完整链接、分享凭据、请求正文和授权头。免登录链接适用于可转发的脱敏材料。撤回会阻断新访问和新授权；已经加载内容不做远程回收。

集成目标与验收见 [V0 实施规范](../../spec/2026-12-02/产物共享与协同评审优化V0实施文档.md)。
