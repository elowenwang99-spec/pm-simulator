# 协作流程

1. 仓库所有者在 GitHub Settings → Collaborators 中邀请伙伴，各自使用自己的账号。
2. 每个人 clone 仓库，使用自己习惯的 AI 工具或编辑器打开本地目录，并阅读 README.md、CONTRIBUTING.md 和 AGENTS.md。
3. 每项需求先建 Issue，写清目标、负责人和验收条件。
4. 开工前更新 main，再创建功能分支，例如 `feat/onboarding` 或 `fix/score`。

```sh
git switch main
git pull --ff-only
git switch -c feat/onboarding
```

5. 完成后本地预览，检查主要交互和浏览器控制台，提交并推送自己的分支，向 main 发起 Pull Request。
6. PR 说明改了什么、如何验证，界面改动附截图；由另一人检查后合并。
7. 下一次任务前更新 main。不要强制推送 main，不要互相覆盖分支。

目前逻辑集中在 app.js，同一时间尽量由一人修改同一区域；另一人可负责需求、测试或不同区域。样式位于 style.css，页面结构位于 index.html。

GitHub 同步代码与文档。关键决策、验收结果应写进 Issue、PR 或仓库文档，方便其他成员及其使用的 AI 工具获取上下文。AI 对话中的重要结论需要主动整理到这些共享位置。
