# DSH 产物评审服务

服务接收工作台确认发布的单份页面规格或整项任务。访客打开链接查看固定版本，任务链接先显示产物目录，点开某项后加载对应正文或交互 HTML。发布快照保存在 SQLite，每个发布版本对应一个 Liveblocks 私有房间，提供实时评论和回复。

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

开发时可运行 `npm run dev`。先配置 DSH 宿主的 `UXBP_REVIEW_BASE_URL`、`UXBP_REVIEW_PUBLISH_KEY` 和独立且稳定的 `UXBP_REVIEW_IDEMPOTENCY_SECRET`，再重启宿主。从插件任务详情顶部的「评审」确认发布名单并复制链接。「产物」页的「评审列表」提供复制和撤回。

测试使用模拟 Liveblocks 适配器验证版本隔离、权限、重复提交、重试和撤回。真实评论验收使用脱敏规格和两个互相独立的浏览器会话，检查是否能实时回复、访问是否按版本隔离，以及撤回后新访问是否被拒绝。

## 部署边界

以一个 Node.js 进程部署该应用，SQLite 放在同一宿主的持久化磁盘。作者端和访客能访问评审站点，访客浏览器也能连接 Liveblocks。部署入口的日志需省略完整链接、分享凭据、请求正文和授权头。免登录链接适用于可转发的脱敏材料。撤回会阻断新访问和新授权；已经加载内容不做远程回收。

升级时先备份数据库，再启动新版评审服务。服务首次读取时会增加任务内容表并兼容已有快照、链接和评论房间。确认单份评审回归后更新 DSH 插件。回退到旧版服务前，先决定如何保留本次升级后创建的任务链接。旧版页面无法读取新增的任务快照。

单件交互 HTML 上限为 16 MiB，每次任务发布最多 32 项，正文合计最多 32 MiB，单份 Markdown 沿用 320,000 字节上限。代理要允许任务 multipart 请求超过 32 MiB，发布适配器的任务请求等待上限为 45 秒。限制由 [任务发布合同](lib/task-contract.mjs) 与两端代码共同执行。

集成目标与验收见 [实施规范](../../spec/2026-12-02/产物共享与协同评审优化V0实施文档.md)。
