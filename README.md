# 产品经理职业模拟器

从 pm_career_simulator_web.zip 导入的原始 demo，入口为 `index.html`。

## 本地运行

在项目目录执行：

```sh
python3 -m http.server 8000
```

浏览器打开 http://localhost:8000 。无需 npm 安装或构建；Tailwind、Chart.js 和字体依赖外部 CDN，需要联网。

## 继续开发

团队成员可以使用各自习惯的 AI 工具或编辑器，在自己的本地仓库中开发。通过 GitHub 的 Issue、分支和 Pull Request 同步需求、代码和验收结果，无需使用相同的 AI。协作流程见 CONTRIBUTING.md；项目约定见 AGENTS.md，使用不同工具时也应阅读并遵循这些约定。

## 当前结构

- `index.html`：页面、样式、剧情数据与交互逻辑。
- 当前为前端 demo，尚未配置后端、自动部署或自动化测试。

不要将真实 API Key、个人数据或本地配置提交到仓库。
