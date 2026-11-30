# 产品经理职业模拟器

从 pm_career_simulator_web.zip 导入的原始 demo，入口为 `index.html`。

## 本地运行

在项目目录执行：

```sh
python3 -m http.server 8000
```

浏览器打开 http://localhost:8000 。无需 npm 安装或构建；Tailwind、Chart.js 和字体依赖外部 CDN，需要联网。

## 在 Codex 迭代

将本仓库目录作为 Codex 项目打开。描述本次目标、预期效果与验收条件，让 Codex 修改并验证后提交。团队约定见 AGENTS.md 和 CONTRIBUTING.md。

## 当前结构

- `index.html`：页面、样式、剧情数据与交互逻辑。
- 当前为前端 demo，尚未配置后端、自动部署或自动化测试。

不要将真实 API Key、个人数据或本地配置提交到仓库。
