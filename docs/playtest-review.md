# 试玩评审 — 退潮档案 / The Ebb File

- 评审对象：原创 H5 叙事推理原型《退潮档案》
- 评审版本：v1.0.0（对照 v0.9.0 的缺陷复现）
- 评审执行：自动化代理玩家；读取只读状态并用真实指针/键盘事件操作。**不是真人玩家样本**。
- 评审日期：2026-12-30（Asia/Shanghai）
- 采集环境：Windows，Chrome 159.0.8154.113 headless，1280×800，DPR 1；Node 24.14.0；FFmpeg 8.0.1
- 采集方式：页面截屏 screencast → 30fps H.264；时间线每 150ms 一条状态；每次输入保存 before/after 状态
- 结论：两条完整路线（结局 A、D）正常结束，0 控制台错误；BUG-001 在 v0.9.0 复现、在 v1.0.0 修复；另有 1 项交互观察已处理，不作为版本级缺陷。

## 1. 会话与回归

| 编号 | 版本 | 路线 | 版本场景 | 时长 | 输入 | 证物 | 结果 | 目录 |
| --- | --- | --- | --- | ---: | ---: | ---: | --- | --- |
| S-01 | v1.0.0 | `truth` | `verify_stub` → `open_box` → `tape` → `journalist_tape` → `decision` | 28.215s | 17 | 6/6 | 结局 A“潮水会记得” | `evidence/v1.0.0-truth/` |
| S-02 | v1.0.0 | `silence` | `verify_stub` → `open_box` → `decision` | 12.233s | 7 | 6/6 | 结局 D“静默” | `evidence/v1.0.0-silence/` |
| R-01 | v0.9.0 | `bug` | `desk` → `open_box`，连续按 1 | 3.133s | 5（全部生效） | 6/6 | 第二次输入跳到 `after_open` | `evidence/v0.9.0-key-repeat-bug/` |
| R-02 | v1.0.0 | `bug` | 同 R-01，同按键方式 | 3.083s | 5（游戏接受 4） | 6/6 | 停在 `open_box` | `evidence/v1.0.0-key-repeat-fixed/` |

- 四条会话的 `summary.json` 均记录 `consoleErrors: []`；`abortReason` 为空。
- “输入”在 `summary.counts.inputs` 中指录制到的输入事件；`finalState.inputs` 指游戏实际接受的输入。R-02 的第二次键盘事件被输入锁拦截，因此录制 5 次、接受 4 次。
- 每个输入条目的 `wallMs` 与视频帧时间戳共用同一台机器的墙钟；`summary.alignment.inputVideoOffsets` 给出相对首帧的秒数。
- 视频时长与 30fps 帧数、`frames.json` 首尾时间戳的核对结果在 `evidence/verification.json`。
- 截图：S-01 的 `menu.png`、`step-verify.png`、`step-after-open.png`、`ending-A.png`；S-02 的 `menu.png`、`step-verify.png`、`ending-D.png`。

## 2. 代理玩家评价

### S-01：完整证据链（结局 A）

- 路线：接存根 → 核对登记簿 → 回登记台 → 开箱 → 读名单 → 听磁带 → 看合影和钥匙 → 接周既明电话并质问 → 让许澄听磁带 → 做决定 → 选“复制件交给许澄，原件留档”。
- 第 2 幕的选项会根据已做动作消失（听完磁带后“播放磁带”不再出现，接完电话后“接起电话”不再出现），不会诱导重复输入。
- 在条件未齐时，进入结局 A 的选项是禁用的，并显示“还需要：听完磁带、让许澄确认磁带内容”；执行完两项后按钮变为可用。这个提示降低了盲试，但保留了“必须先建立技术来源”的逻辑。
- 读名单时“核定 32 / 实载 41”与页边 9 个补录名字同时可见；磁带后接“箱子明晚我来拿”，两条证据形成“谁改名单”和“为什么改记录”的闭环。
- 选择让许澄听磁带后，她说“底噪和港务局 1998 年会议录音一样”，把物证和可找到的外部交叉来源连起来；这一步是进入结局 A 的硬门槛，不是装饰对白。
- 结局 A 的代价被明确写出：玩家失去临时工作，沈知微也没有得到原件。没有“完美通关”式奖励。
- 代理玩家无法评价“催泪程度”“悬念好坏”这类真人主观感受；以上是行为、文本结构和状态变化层面的记录。

### S-02：直接交给周既明（结局 D）

- 路线：接存根 → 核对 → 开箱 → 不接电话、不见许澄，直接做决定 → 交给周既明派来的人。
- 即使跳过电话和许澄，六个证物仍可查看；结局 D 不要求“听没听过磁带”，因此这条路线证明“证据在手但选择不公开”也成立。
- 结局 D 的时间跳跃（第二天获得临时编制、多年后看见贴着“潮汐-17”的铁皮箱）与前面的“代收：港务资产”收据对应；文本没有额外加入玩家未做过的行动。
- 这条路线暴露了一个有意的设计边界：玩家可以收集全部证物后仍选择沉默。它让“知道真相”和“让真相出去”分开，而不是把探索度自动等同于道德结果。

### 两条路线的共同观察

- 菜单、证物袋、模态、正文的层次清楚；证据数量（6/6）和当前场景在顶栏/侧栏持续可见。
- 键盘 1–5 与指针点击都能推进；焦点在切换后落到第一个可用选项，按键不会误触禁用项。
- 没有网络请求、外部字体或第三方图片；0 控制台错误。
- 在 1280×800 下，第三幕的第四个选项位于首屏下方；页面可正常滚动，自动化采集会滚动到按钮中心。结局较长，需要滚动阅读。这属于正常长文阅读，不是死路。

## 3. 问题与缺陷

### BUG-001（P2，v0.9.0 复现 / v1.0.0 修复）：键盘连续输入跳过一整幕

- **版本/场景**：v0.9.0；`desk` → `open_box`；路线 `bug`。
- **步骤**：开始 → `verify` → `back`，停在“登记台后面”。连续按两次数字键 `1`，间隔约 230ms。
- **期望**：第一次进入“空箱不空”；第二次不应再触发新场景的选项，画面仍停在“空箱不空”。
- **实际（v0.9.0）**：第一次 `inputs=4`、scene=`open_box`；第二次直接触发新场景的 `continue`，`inputs=5`、scene=`after_open`，跳过“空箱不空”的整段展示。
- **根因**：`v0.9.0` 没有场景切换后的输入锁，键盘处理也不检查 `event.repeat`。第一次按键后立即渲染出新节点，第二次按键落在新节点的第 1 个选项上。
- **修复（v1.0.0）**：`INPUT_LOCK_MS = 300`；键盘处理增加 `!event.repeat`。
- **复核（v1.0.0）**：同路线、同按键方式，第一次输入后 `scene=open_box`；第二次输入间隔约 241ms，仍为 `open_box`，`inputs=4`，没有触发 `continue`。
- **证据**：
  - v0.9.0：`evidence/v0.9.0-key-repeat-bug/summary.json` 的 `bugProof.proof`：`afterSecondScene="after_open"`、`secondAction="continue"`、`inputs=5`、`repeatedKeySkippedScene=true`。
  - v1.0.0：`evidence/v1.0.0-key-repeat-fixed/summary.json` 的 `bugProof.proof`：`afterSecondScene="open_box"`、`inputs=4`、`repeatedKeySkippedScene=false`。
  - 两条录制均含 `trajectory.mp4` 与 `timeline.jsonl`；输入条的 `intent` 为 `key-repeat-first` / `key-repeat-second`。
- **影响范围**：只在键盘快速连按/自动重复时发生；指针点击不会在本次采集路径上触发同样问题。叙事内容没有数据丢失，但玩家会错过一个场景的文字。
- **修复是否影响正常操作**：人类 230ms 内按两次 1 的概率有限；300ms 的过渡锁在正常点击后不会让界面显得卡顿。`truth`/`silence` 两条完整路线中，正常输入间隔均大于 300ms，未出现受阻；刻意复现的 `bug` 路线才使用约 230–240ms 的连续输入。

### UX-002（P3，已在 v1.0.0 处理，未单独保留 v0.9.0 录像）：切换场景后滚动位置不回到顶部

- **场景**：`decision` → `ending_silence`。在 1280×800 下，第三幕第 4 个选项位于首屏下方；点击后新结局沿用旧滚动位置，标题不在视口顶部。
- **处理**：`v1.0.0` 在每次场景/结局切换时执行回顶（`window.scrollTo(0, 0)`）；S-02 的 `ending-D.png` 从结局标题和 topbar 开始。
- **说明**：这个问题是在制作过程中由自动化采集暴露的，修复后没有重新录制 v0.9.0 的完整失败路径，因此**不作为可复核的版本级缺陷**计入上面的 R-01/R-02；只作为交互观察记录，避免把“已修”说成“已完整验证”。

### 其他观察（不构成缺陷）

- 结局 A 的选项在条件不足时禁用并给提示。它牺牲了一部分探索惊喜，换取了可选择性和“为什么不能选”的透明度；本单保留这个设计。
- 正文较长，1280×800 下结局需要滚动。没有增加自动播放/跳过按钮，以免干扰输入统计和阅读节奏。
- 无音频；对一部叙事作品来说这是可感知的“未做”，不是坏掉的功能。若要评估语音表演或氛围音效，需要另做带音频版本。

## 4. 未覆盖与边界

- **不是真人**：没有真人玩家的主观评分、情绪反应、阅读速度、文化背景差异或可用性访谈。
- **设备**：只在 Windows + Chrome 159 headless 1280×800 验证；未覆盖 iOS/Android 真机、Safari、Firefox、Edge 实机、屏幕阅读器实机、触屏长按/手势。
- **音频**：无音频，未评价声音。
- **稳定性**：单次会话 12–28 秒；没有做数小时挂机、内存泄漏、帧率分布或低端设备性能测试。
- **内容**：只覆盖 `truth`、`silence`、`bug` 三条自动路线和故事图校验；其他结局通过图搜索确认可达，但未逐条录制。
- **文本校对**：中文文本为原创，未做外部母语编辑的双盲校对；发现事实/逻辑矛盾可回到对应节点修改。
- **发布**：未做商店页、营销素材、商业化打包或版权登记。

## 5. 复跑

```powershell
# 当前版本的最后一次完整录制
node tools/playtest.mjs --route truth --out evidence/rerun-truth --label rerun-truth --dwell 1400
node tools/playtest.mjs --route silence --out evidence/rerun-silence --label rerun-silence --dwell 1400

# 缺陷复现（切到 v0.9.0 后）
git checkout v0.9.0
node tools/playtest.mjs --route bug --out evidence/rerun-v090-bug --label rerun-v090-bug --dwell 900 --gap 120

# 修复回归（回到 main / v1.0.0 后）
git checkout main
node tools/playtest.mjs --route bug --out evidence/rerun-v100-fixed --label rerun-v100-fixed --dwell 900 --gap 120

# 图和总校验
node tools/story-check.mjs
node tools/check.mjs
```

机器可读的版本/场景/证据映射见 [review-index.json](review-index.json)。
