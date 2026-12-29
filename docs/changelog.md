# 版本历史

## v0.9.0 — 初始可运行版本

- 完成三幕叙事、17 个过程场景、5 个结局、6 件证物和全部节点文本。
- 完成证物袋、证物模态、键盘 1–5、焦点管理、Escape 关闭与证据导航。
- 完成原创 SVG、响应式样式、无依赖静态服务与 CDP 录制工具。
- 已知缺陷 BUG-001：场景切换后没有输入锁，键盘快速连续输入会跳过新场景；`event.repeat` 未过滤。
- 该版本故意保留为缺陷复现基线，证据见 `evidence/v0.9.0-key-repeat-bug/`。

## v1.0.0 — 输入与阅读位置修复

- 修复 BUG-001：`INPUT_LOCK_MS = 300`，并在键盘处理中忽略 `event.repeat`。同路线复核见 `evidence/v1.0.0-key-repeat-fixed/`。
- 场景/结局切换时执行 `window.scrollTo(0, 0)`，避免从页面下方选择后新场景标题落在视口外。
- 更新 `src/main.js` 与 `package.json` 的版本号。
- 用 v1.0.0 重录 `truth`、`silence` 与 `bug` 回归三条证据。
- 新增故事图校验 `tools/story-check.mjs`，确认五个结局均可达、所有跳转与证物引用有效。

## 证据与标签

- `v0.9.0` 对应缺陷基线；`v1.0.0` 对应修复后版本。
- 评审发现、修复状态和证据路径见 `docs/review-index.json`。
- 重新采集命令见 `README.md` 与 `docs/playtest-review.md`。
