# 交付说明 — 退潮档案 / The Ebb File

## 1. 交付结构

本样例按“可运行工程 + 轨迹 + 评审 + 来源/许可”四组组织；正式中标后按同一结构打包，不把本地路径或内部说明发给买家。

```text
project/
├─ index.html                    # H5 入口，直接打开或静态服务
├─ src/
│  ├─ story.js                   # 叙事条/证物/场景/分支
│  ├─ main.js                    # 无依赖引擎
│  ├─ style.css                  # 原创界面
│  └─ assets/harbor.svg          # 原创矢量图
├─ docs/
│  ├─ design-draft.md            # 设计草案
│  ├─ delivery-spec.md           # 本文件
│  ├─ playtest-review.md         # 玩家评价/问题/BUG 复现
│  ├─ rights-and-sources.md      # 来源与授权
│  ├─ review-index.json          # 机器可读索引
│  ├─ changelog.md               # 版本历史
│  └─ source-manifest.json       # 文件级 SHA-256
├─ evidence/
│  ├─ v1.0.0-truth/              # 完整路线 A
│  ├─ v1.0.0-silence/            # 完整路线 D
│  ├─ v0.9.0-key-repeat-bug/     # 缺陷复现
│  ├─ v1.0.0-key-repeat-fixed/   # 同路线修复回归
│  ├─ story-graph.json           # 故事图可达性
│  └─ verification.json          # 总校验结果
├─ tools/                        # 采集、故事图校验、总校验
├─ LICENSES/                     # CC BY 4.0 正文与 NOTICE
├─ LICENSE                       # MIT
├─ README.md
└─ package.json
```

## 2. 格式

| 交付物 | 格式 | 粒度/说明 |
| --- | --- | --- |
| 可运行工程 | HTML + CSS + 原生 JavaScript | 无构建步骤；直接打开 `index.html` 或 `node tools/server.mjs`；无 npm 运行时依赖 |
| 视觉素材 | SVG | 原创矢量；不引用外部图片、字体或脚本 |
| 叙事与设计 | Markdown / JS 数据 | 17 个过程场景、5 个结局、6 件证物；数据与引擎分离 |
| 游玩轨迹 | MP4（H.264 / yuv420p / 30fps） | 1280×800；画面从标题到结算 |
| 时间线 | JSONL | 每 150ms 一条状态快照；每次输入含 `before`/`after` 状态、墙钟与动作 |
| 采集摘要 | JSON | 路线、版本、最终状态、输入数、视频时长、错误列表、输入相对首帧的偏移 |
| 帧元数据 | JSON | 采集帧序号、文件、墙钟/元数据时间戳；用于核对视频重采样 |
| 关键截图 | PNG | 菜单、开箱、结局、回归等；与轨迹目录同放 |
| 试玩评审 | Markdown + JSON | 评价、问题、BUG 版本/场景、复现步骤、期望/实际、修复与证据 |
| 来源台账 | Markdown + JSON | 文件级来源、许可证、SHA-256、授权范围与排除项 |

## 3. 逐条验收映射

| 客户验收原文 | 交付物 | 怎么检查 | 预期结果 |
| --- | --- | --- | --- |
| 1. 交付一套“叙事向·试玩评审”材料并附结构/格式说明 | 本包 + `README.md` + 本文件 | 按第 1、2 节核对目录；从 `index.html` 启动 | 可直接打开；17 个过程场景/5 个结局/6 件证物；结构与格式在本文件写明 |
| 2. 工程能运行 / 轨迹三要素可对齐 / 评审可定位到版本场景（按类别取用） | `index.html`、`tools/playtest.mjs`、`evidence/v1.0.0-truth`、`evidence/v1.0.0-silence`、`playtest-review.md`、`review-index.json` | 运行记录并查看 `trajectory.mp4`、`timeline.jsonl`、`summary.json`；对照输入 `n`、`wallMs`、`before/after` 与 `inputVideoOffsets`；按 BUG-001 的版本/场景复现 | 两个完整结局；17/7 次输入；所有输入有 before/after；视频时长与 30fps 帧数在 1 帧内；BUG-001 在 v0.9.0 复现、v1.0.0 修复 |
| 3. 写明可供量 | 本文件第 5 节、`README.md` | 查“可供量”段 | 本单 1 套；本单之外可追加数量、工期与边界均写明，不把计划当现货 |
| 4. 附来源与授权说明 | `LICENSES/`、`LICENSE`、`rights-and-sources.md`、`source-manifest.json` | 查每类文件的许可证、AI 训练/评测/改写授权、排除项；运行 `tools/check.mjs` | 代码 MIT；内容 CC BY 4.0；无第三方运行时素材/字体/网络；无真实生产数据/凭证/隐私；AI 训练与改写许可明确 |

## 4. 运行与校验命令

```powershell
# 直接打开（无需安装）
start index.html

# 或本地静态服务
npm start

# 重录两条完整路线
node tools/playtest.mjs --route truth --out evidence/v1.0.0-truth --label v1.0.0-truth --dwell 1400
node tools/playtest.mjs --route silence --out evidence/v1.0.0-silence --label v1.0.0-silence --dwell 1400

# 故事图与总校验
node tools/story-check.mjs
node tools/check.mjs
```

`tools/check.mjs` 会重新核对版本标签、运行时无外部请求、证据中的输入/状态/视频时长、页面截图、许可证与来源清单；结果写入 `evidence/verification.json`。

## 5. 可供量

- **本单**：1 套（当前目录中的这一套；一条完整叙事链 + 两条完整轨迹 + 一条缺陷复现/回归 + 版本历史 + 设计与来源文档）。
- **本单之外的现货**：0 套。不把计划、草案或旧投标记录当成现货。
- **同类追加**：同一难度、同一交付结构，中标后 72 小时内可再完成 **1 套**；若连续下单，之后按 **1 套/周** 排期。每套需要重新确认题目、场景和验收意见，不用本样例的不同改色/换字冒充新作。
- **可扩展项**：若客户需要更多路线、更多结局、真人试玩、配音、移动端真机验证或特定引擎移植，需另列范围与工期；不在本单内默认为包含。

## 6. 不在本样例范围内

- 真人玩家样本、心理学/可用性统计、人口统计结论。
- 配音、音乐、音效、语音识别或听觉体验评价。
- 存档、设置、多语言、手柄、联网/排行榜、云端同步。
- iOS/Android 真机、Safari/部分 WebView、屏幕阅读器实机长测、帧率与长时间稳定性分布。
- 正式发行级美术、商业级校对、版权登记或第三方素材采购。
- 将“代理玩家评审”表述为真实用户调研；本包明确披露自动化身份。

## 7. 中标后的交付方式

- 通过平台提交正文说明、公开 GitHub 仓库链接与提交号；仓库内含工程、版本文档、轨迹和评审，不把内部定价/中控材料放到仓库。
- 若平台允许附件，可再附同内容的 ZIP 与文件清单；附件不是本投标阶段的前提。
- 交付前复跑 `tools/check.mjs`，保留实际运行环境、Chrome/Node/FFmpeg 版本和结果；如客户环境不同，在交付说明中标注差异。
- 首轮交付后，按验收意见在约定范围内做必要更正；新增玩法、换题或扩量另议。
