# AGENTS.md · only-plugin

适用于本工作树中的 AI 编程助手。安装和使用说明见 [README.md](README.md)。

## 判断与执行

- 开始前明确任务范围、关键歧义和可验证的完成条件。事实以本轮授权材料和可定位的正式来源为准，区分事实、推断和待确认事项。
- 先找最小可行改法，只修改与任务直接相关的内容，匹配现有风格。能用测试复现问题时先复现，完成后运行相关构建和测试，说明实际验证结果及限制。
- 涉及路径、编码、脚本或权限行为的改动，应考虑 Windows、macOS、Linux。只在实际验证过的环境上报告通过。

## 沟通

- 使用简体中文说明命令目的、文件改动、原因和影响范围。代码、路径、字段、日志和专有名词可保留原文。
- 回复先给结果和依据，写清尚未确认或无法验证的事项。

## Git 操作

- 先核对当前分支及其工作树，在本分支目录完成任务。提交只纳入当前任务范围内已核对的文件，检查暂存区，避免带入遗留改动。
- 用户要求「提交 GitHub」时，提交并推送当前分支。涉及危险的删除或回退操作时，先说明影响并获得确认。

## 插件维护边界

- 变更任务、产物或工作台界面时，核对 `index.js`、`runtime/` 与 `client.js` 的现有依赖关系，保留调用方依赖的行为。
- 在宿主任务执行中，使用本轮明确材料和任务上下文。正式产物通过 `submit_design_artifact` 按有效 `taskId` 登记，任务须为进行中。保留审核记录和正式基线的不同产物身份。禁止直接往 `spark-output/` 根目录写正式产物。
- 修改随包 Skill 时核对插件提供的任务上下文、产物路径和发布清单。不能把其他分支的产物路径直接套入插件。
- 只检查发布范围时使用打包预演。需要生成验收包且无需调整版本时使用 `--no-bump`。涉及宿主任务或保存行为的改动，应验证实际 Harness 路径并报告未覆盖的场景。

## 临时评审服务操作

适用于本机使用 Serveo 临时隧道做当天外部评审。用户只说「启动评审服务和临时隧道」时，不能只启动进程，必须同时完成地址同步、DSH 重启提示和重新发布提示。

### 用户可直接发送的完整指令

```text
启动评审服务（带系统代理环境）和临时隧道，
更新评审服务与 DSH 的公网地址，
重启评审服务，完成后告诉我新的公网地址，
并提醒我重启 DSH、重新发布评审链接。
```

### 启动评审服务

评审服务是 Node 进程，必须让 Node 使用系统代理；仅浏览器使用代理不够。

```powershell
$env:HTTPS_PROXY='http://127.0.0.1:7890'
$env:HTTP_PROXY='http://127.0.0.1:7890'
$env:NODE_USE_ENV_PROXY='1'
$env:NO_PROXY='127.0.0.1,localhost'
cd apps/artifact-review
npm start
```

`127.0.0.1:7890` 是当前机器的系统代理地址；代理端口不同时替换为实际值。

### 启动临时隧道

```powershell
ssh -T -p 443 -o StrictHostKeyChecking=no -o UserKnownHostsFile=NUL -o ServerAliveInterval=30 -R 80:localhost:3000 serveo.net
```

输出中的地址是新的公网地址，例如：

```text
https://<随机标识>-<公网标识>.serveousercontent.com
```

### 同步地址

把评审服务 `.env.local` 的两个地址都改成新地址：

```text
REVIEW_PUBLIC_BASE_URL=https://<新的公网地址>
UXBP_REVIEW_BASE_URL=https://<新的公网地址>
```

重启评审服务：

```powershell
cd apps/artifact-review
npm start
```

更新 DSH 用户环境变量：

```powershell
[Environment]::SetEnvironmentVariable('UXBP_REVIEW_BASE_URL','https://<新的公网地址>','User')
```

### 重启 DSH 和重新发布

1. 完全退出 DSH 客户端；
2. 重新打开 DSH；
3. 打开任务详情，点击「评审」；
4. 确认发布；
5. 复制新生成的公网链接发给同事。

旧临时隧道地址不会自动恢复，必须重新发布新链接。

### 检查项

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen
Get-Process ssh
curl.exe -sS -o NUL -w "%{http_code}" --max-time 15 https://api.liveblocks.io
```

`api.liveblocks.io` 超时时先检查系统代理和 Node 代理环境变量，再发布。页面能打开不代表评论区已经连通；Serveo 首次访问需点击 **Continue to Site**。
