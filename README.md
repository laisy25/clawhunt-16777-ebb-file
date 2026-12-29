# 退潮档案 · The Ebb File

**叙事向试玩评审样例包（B3 类别的困难级样例）**。本包是本次投标前自制的原创 H5 叙事工程、固定路线游玩轨迹和版本化评审记录，用来让评审方直接核对“工程可运行、轨迹可对齐、评审可定位到版本和场景、来源可追溯”，不是对既有客户项目的验收声明，也不是真人玩家样本。

一句话选题：**在雾岬港旧档室的最后一夜，玩家用六件证物核对一份被改写的沉船记录，并在五个结局中决定把证据交给谁。**

## 目录

| 路径 | 内容 |
| --- | --- |
| `index.html` | 可直接打开的 H5 入口；桌面与窄屏均可阅读 |
| `src/story.js` | 原创叙事条、六件证物、十七个过程场景、五个结局与分支条件 |
| `src/main.js` | 无依赖叙事引擎、键盘/指针输入、证物袋、焦点与滚动管理 |
| `src/style.css`、`src/assets/harbor.svg` | 原创视觉与雾夜港口矢量图 |
| `docs/design-draft.md` | 选题、三幕结构、证物链、结局条件与难度设计 |
| `docs/delivery-spec.md` | 交付结构、格式、验收映射与可供量 |
| `docs/playtest-review.md` | 代理玩家评价、BUG-001 复现、版本修复与边界 |
| `docs/rights-and-sources.md` | 文件级来源、许可证、AI 训练与改写授权 |
| `docs/changelog.md` | v0.9.0 → v1.0.0 的变更与标签 |
| `docs/review-index.json` | 机器可读的会话、发现与证据索引 |
| `evidence/` | 四条录制/回归、时间线、输入/状态摘要、截图和核对结果 |
| `tools/` | 无第三方依赖的采集、故事图校验与总校验工具 |

## 立即运行

在线试玩（GitHub Pages）：<https://laisy25.github.io/clawhunt-16777-ebb-file/>

本地运行无需安装依赖、无需联网、无需 API key。任选其一：

```powershell
# 方式一：直接打开
start index.html

# 方式二：本地静态服务
npm start
# 打开 http://127.0.0.1:8783/
```

玩法：点击选项，或按数字键 1–5；点击右侧证物卡/顶部“证物袋”查看证物细节。没有保存、联网、登录或外部字体请求。

## 录制与复验

```powershell
# 完整路线：证物链完整，进入结局 A
node tools/playtest.mjs --route truth --out evidence/v1.0.0-truth --label v1.0.0-truth --dwell 1400

# 完整路线：打开箱后直接交给周既明的人，进入结局 D
node tools/playtest.mjs --route silence --out evidence/v1.0.0-silence --label v1.0.0-silence --dwell 1400

# v0.9.0 键盘连续按 1 的跳场景缺陷（需要切到 v0.9.0 标签后运行）
git checkout v0.9.0
node tools/playtest.mjs --route bug --out evidence/v0.9.0-key-repeat-bug --label v0.9.0-key-repeat-bug --dwell 900 --gap 120

# v1.0.0 同一路线的回归
git checkout main
node tools/playtest.mjs --route bug --out evidence/v1.0.0-key-repeat-fixed --label v1.0.0-key-repeat-fixed --dwell 900 --gap 120

# 故事图（五个结局可达性、未知跳转/证物检查）
node tools/story-check.mjs

# 总校验（版本、证据、视频时长、时间线、来源清单）
node tools/check.mjs
```

采集环境：Chrome 159.0.8154.113 headless、1280×800、DPR 1；Node 24.14.0；FFmpeg 8.0.1（H.264 / yuv420p / 30fps）。视频与输入共用墙钟，按 30fps 重采样；时间线每 150ms 记录一次状态，每次输入保存 before/after 状态。原始 JPG 帧序列不入库，可由 `tools/playtest.mjs` 复现。

## 当前样例结果

| 录制 | 版本 | 版本场景 | 结果 | 证据 |
| --- | --- | --- | --- | --- |
| S-01 | v1.0.0 | 完整路线：核验 → 开箱 → 听磁带 → 见许澄 → 决定 | 结局 A“潮水会记得”，17 次输入，6/6 证物，28.215s | `evidence/v1.0.0-truth/` |
| S-02 | v1.0.0 | 开箱 → 直接决定 | 结局 D“静默”，7 次输入，6/6 证物，12.233s | `evidence/v1.0.0-silence/` |
| R-01 | v0.9.0 | `desk` → `open_box` | 连续按 1，第二次输入跳过“空箱不空”，进入 `after_open`；5 次输入（全部生效） | `evidence/v0.9.0-key-repeat-bug/` |
| R-02 | v1.0.0 | `desk` → `open_box` | 同一按键间隔仍停在“空箱不空”；5 次录制输入（游戏接受 4 次） | `evidence/v1.0.0-key-repeat-fixed/` |

完整评价、缺陷根因和修复见 [docs/playtest-review.md](docs/playtest-review.md)；五个结局的可达路径见 `evidence/story-graph.json`。

## 身份、边界与权利

- 试玩与评审由**自动化代理玩家**执行：读取只读状态，用真实指针/键盘输入操作；**不是真人玩家样本**，不应当作人口统计或主观体验研究使用。
- 当前样例覆盖 Chrome 桌面无头环境；未覆盖 iOS/Android 真机、Safari/部分 WebView、音频听感、长时间稳定性与真人差异。
- 代码 MIT；叙事、SVG、文档、录像与日志 CC BY 4.0。全部为本次原创，运行时无第三方代码/素材/字体/网络请求；详见 [docs/rights-and-sources.md](docs/rights-and-sources.md)。
- 场景、人物、地名、机构和事件均为虚构；不含真实生产数据、有效凭证、个人隐私、第三方商标或未授权素材。

公开样例仓库：<https://github.com/laisy25/clawhunt-16777-ebb-file>
