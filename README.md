# 产品经理模拟器

> **飞鼠 · 四周转正对话版**
>
> [在线游玩](https://elowenwang99-spec.github.io/pm-simulator/) · [查看引导截图](docs/onboarding-guide.png) · [下载入口文件](index.html)
>
> 离线试玩请打开上方入口文件，点击「下载原始文件」，再用浏览器打开下载的 HTML。
>
> 从「欢迎来到飞鼠」开始，使用虚拟资料注册，选择头像或上传照片，再选一句工牌签名。进入飞鼠后，看看同事的私信，跟随飞鼠小助手完成入职打卡。领取电脑时会沿用注册时生成的工牌。
>
> 新员工指引会用蓝白描边标出当前要操作的区域。可以直接点高亮控件，或用旁边的浮卡继续。注册时点「上一步」可返回修改资料。点「跳过」后，可从注册页或消息顶部的「新员工指引」恢复。
>
> 已有账号可以在登录卡上点「重看指引」，再点「重看注册指引」走完注册流程。重看时可以试填资料、换头像或改签名，这些操作不会覆盖原角色。
>
> 手机上，点[消息列表](docs/mobile-messages.png)里的联系人进入[独立会话](docs/mobile-chat.png)，点左上角返回键回到列表。底部可切换消息、日历、云文档、心脏圈和工作台，收件箱、搜索和新建在列表右上角。
>
> 领完电脑后，打开陈默的会话，跟着浮卡找到项目背景。电脑上点左侧「云文档」，手机上先返回列表，再点[底部「云文档」](docs/mentor-cloud-docs-mobile.png)。关闭这份文档后会返回会话。
>
> 飞鼠会在首次使用时介绍心脏圈、收件箱、日历、工作台、搜索和新建菜单。单张「飞鼠使用指引」可以跳过。当前标签页会记住这个角色已经看过的提示。
>
> 飞鼠标志可单独下载为 [SVG 矢量图](assets/feishu-logo.svg) 或 [透明 PNG](assets/feishu-logo-1024.png)。图标已经内嵌到游戏里，离线试玩仍然只需下载 HTML。
>
> 这是游戏内的模拟账号。照片在浏览器本地裁剪，角色资料仅在当前标签页的会话中保存。刷新后可用同一角色从序幕重新开始。序幕中点个人头像可重选签名或退出登录。

[旧版离线包（2026-12-14）](https://github.com/elowenwang99-spec/pm-simulator/releases/download/stage4-b-20261214/pm-simulator-stage4-B.zip)

当前版本包含序幕和四周完整试用期。第四关《风平浪静的上线日》中，你将跟进灰度上线、处理用户反馈与需求排期，自主准备转正答辩，并生成可分享的 SMTI 职场人格报告。

第一周在陈默的会话中点「找张三对稿」，就能在[张三的聊天窗口](docs/prototype-chat.png)对比小美的设计稿和研发交付。你有六次回复机会，可以选一句，也能自己写。试过争执、挡字、静音和生日场景后，把新版发到群里评审。第三、四周沿用多栏界面，建议在电脑上体验。

解压后双击 index.html 即可游玩。无需构建或配置 API Key。可从设置中的「调试与章节直达」切换关卡。

GitHub Pages 从 main 分支根目录发布，游戏代码和样式均内嵌于 index.html。

## 单个 HTML 直接游玩

直接发送 `index.html` 给别人即可，双击打开能用本地规则完整游玩，无需安装 Node.js、配置 Key 或联网。前端样式、剧情和脚本仍全部内嵌，AI 服务单独运行。

部署 AI 服务后，有两种方式连接：

- 打开 HTML 右上角设置，选择「自有后端 AI 代理接口」，将后端 POST 地址填为 `https://你的域名/api/ai/act`，保存即可。该地址会保存在当前浏览器，密钥不用填写到 HTML。
- 想让别人打开 HTML 就自动连接，在 `index.html` 的 `APP_DEPLOY_CONFIG` 中将 `prodBackendEndpoint` 改成上述完整 HTTPS 地址后发送文件。使用绝对地址时自动选择后端；AI 不可用时仍回退到本地规则。

GitHub Pages 只能托管前端，AI 代理需部署在支持 Node.js 的服务器上。

## DeepSeek AI 服务

需要 Node.js **22.6 或更新版本**，无第三方依赖，也无需执行 `npm install`。

1. 本地 `.env` 已准备好；新克隆仓库时执行 `cp .env.example .env`。
2. 在 `.env` 填写 `DEEPSEEK_API_KEY`，保留 `DEEPSEEK_MODEL=deepseek-flash`。
3. 执行 `npm start`，打开 `http://127.0.0.1:8000`，网页会自动使用 AI 代理。修改 `.env` 后需重启服务。

```sh
npm start
npm test
npm run check:ai
```

`npm test` 使用本机模拟上游验证代理、流式输出、判定字段、超时和密钥隔离，不调用付费 API。`npm run check:ai` 在 Key 填好后调用真实 DeepSeek 五次，分别打印首字时间和完整回复时间；Key 未填时明确输出 `NOT_RUN`。

服务从 `.env` 读取 Key，浏览器只请求游戏上下文与回复。服务只开放游戏页面、公开配置、健康检查和 AI 接口，`.env`、源码和 Git 文件均不对外提供。上传或提交时只包含 `.env.example`，`.env` 已被 Git 忽略。

## 响应时间与部署

接入采用 `deepseek-flash`、显式关闭思考模式、流式输出、较短历史和简短回复，并去掉 AI 对话后的额外演出等待。普通聊天收到首段文本即展示；影响通关的 JSON 判定须等完整回复校验通过后才生效。

**约 1 秒是首字响应目标，不能保证每次完整回复都在 1 秒内。** 实际速度由网络、服务负载和回复长度决定；以填入 Key 后的 `check:ai` 和设置中「全场景 AI 埋点监控」为准。默认超时为 5 秒，失败或超时使用本地规则，不把本地回复算成 AI 命中。

在服务器上填写 `.env` 并运行 `npm start`。需要直接对外监听时设置 `HOST=0.0.0.0`；通过反向代理提供 HTTPS 时，将 `/api/ai/act` 转发到本服务并关闭流式响应缓冲（例如 Nginx 的 `proxy_buffering off;`），正确传递 Host 和 `X-Forwarded-Proto`。

`AI_ALLOWED_ORIGINS=null` 默认允许双击打开的 `file://` HTML 调用代理，并支持 OPTIONS 预检。若前端同时托管在网站上，将它的完整来源追加到该配置，例如 `null,https://你的前端域名`；同源请求自动允许。部分浏览器对本地文件联网有额外限制时，可通过网站打开同一 HTML。

官方协议：[模型与价格](https://api-docs.deepseek.com/quick_start/pricing)、[Chat Completions](https://api-docs.deepseek.com/api/create-chat-completion)。
