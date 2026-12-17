# 项目协作约定

- 项目是单文件静态前端 demo，主入口为 index.html。
- 默认以中文沟通；根据明确需求做范围内修改，避免无关重构。
- 预览命令：python3 -m http.server 8000。
- 单文件离线预览仍可直接打开 index.html；AI 联调使用 npm start，后端为零依赖 server.mjs，Node.js >=22.6。
- 界面修改后检查相关交互、布局与浏览器控制台；未做的验证应明确说明。
- 不提交密钥、.env、个人数据或本地工具目录。
- 团队开发使用功能分支和 Pull Request；不强推 main。
- 无构建步骤；npm test 验证 AI 代理，npm run check:ai 验证真实 DeepSeek 延迟。单元验证不等于真实 API 验证，不要宣称未执行的测试已通过。
