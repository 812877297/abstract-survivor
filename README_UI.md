# 《抽象割草 · 绷不住了》v4.9.1 — UI 源码包（分卷 2/2）

- 线上地址：https://godjun.cn/survivor/
- 版本：`4.9.1`（`const APP_VERSION = '4.9.1';`）
- 构建产物：`index.html`，2,466,323 bytes，MD5 `4baf86dce2c515c3d4caf6a907d6cd52`
- 双包说明：
  - 分卷 1 `Survivor-v4.9.1-Game.zip`：可运行游戏包（`index.html` + 运行所需 `assets/` + `platform/`）
  - 分卷 2 `v4.9.1-Source.zip`（本包）：全部 UI 源码、构建脚本、测试、截图、非运行时原图素材
  - 用法：把两个 ZIP **解压到同一个目录**（合并源码与运行资源，互不覆盖），即可本地运行、改 UI、构建和跑测试。

## 0. 双包合并

```text
解压 Survivor-v4.9.1-Game.zip 到目录 Game\
解压 v4.9.1-Source.zip 到同一目录 Game\
得到：Game\index.html + Game\assets\ + Game\platform\ + Game\apply_v45.py + Game\v46_src\ ...
```

如果只拿到本包，没有 `assets/` 也能读源码和改源码，但构建后的页面要放进分卷 1 的运行目录才能正常显示图片资源。

## 1. 目录说明

```text
apply_v45.py                  主构建脚本：从 V4.2 基线依次应用全部 p_muse*.py
p_muse*.py / p_*.py           各版本补丁源文件（含 p_muse491.py 手机 HUD 修复）
v46_src/                      V4.6+ 模块源码（UI/HUD/战斗/角色/场景等）
v45_src/                      V4.5 剧情模式源码
index.v42.pre_v45.bak.html    V4.2 干净基线（构建脚本的起点，不要覆盖）
tests/                        浏览器自动化验收与回归脚本（Node + Playwright）
screenshots/                  v4.9.1 线上手机竖屏实测截图（390×844）
dev_assets/                   不参与运行的原图/预览（移出运行包以控制 ≤25MB；改美术时参考）
```

## 2. 本地运行

```powershell
# 在本目录执行
python -m http.server 8080
# 浏览器打开 http://127.0.0.1:8080/
```

不要直接双击 `index.html` 以外的相对资源路径测试；用本地 HTTP 服务最稳。

## 3. 改 UI 的入口

优先改 `v46_src/` 源码，不要直接改 `index.html`：

| 模块 | 位置 | 负责内容 |
|---|---|---|
| `v46_src/muse37.js` | `hudBannerY()`（约 451 行）、`drawHintBanner()`（约 501 行） | 中央提示横幅队列/优先级/位置/换行；底部提示避让 |
| `v46_src/muse38.js` | `taskLayout38()`（约 3054 行）、`drawTaskCard38()`（约 3127 行） | 左上任务卡布局/行距；地图小地图、图例、屏外方向箭头；选卡与构筑 HUD |
| `v46_src/muse41.js` + `p_muse41.py` | 正常上班 2.5D 等距投影、场景与磨砂 HUD | 只在 normal 模式开启的 2.5D 表现 |
| `v46_src/muse480.js` / `muse490.js` | 主页/每日/报告 | 主页与每日页、战绩海报 |
| `p_muse491.py` | 最新手机竖屏修复 | 任务卡 `y=124`、任务卡内部行距、提示横幅与任务卡间距 14px |

> 注意：`p_muse491.py` 通过**精确旧文本替换**修改构建产物；如果 Muse 改了 `taskLayout38`、`drawTaskCard38` 或 `hudBannerY` 的原始字符串，构建会在 `p_muse491.py` 报 `expected 1, got 0`。
> 处理方式：把对应改动直接合并进 `p_muse491.py`（推荐），或更新该文件里旧文本匹配；不要绕过 `apply_v45.py` 手改 `index.html` 后丢掉源码。

## 4. 构建与验证

```powershell
# 在包根目录：重建 v45_build.html（MD5 应与 index.html 一致）
python apply_v45.py
# 构建成功后用新产物替换线上入口
Copy-Item -LiteralPath v45_build.html -Destination index.html -Force
```

测试（需要 Node.js + Playwright + Chrome；Playwright 可放在包目录、同级 `p5-browser`，或设置 `PLAYWRIGHT_PATH` 环境变量）：

```powershell
cd tests
node v491_acceptance.cjs ../assets ../accept_out     # v4.9.1 全量验收：100/100
node v491_regress.cjs ../assets ../regress_out       # 全模式 + 旧存档回归：ALL PASS
node v491_mobile_layout.cjs ../assets ../mobile_out  # 手机竖屏 HUD 专项：16/16
```

## 5. v4.9.1 当前 UI 状态（保持这些已验证的改动）

- **手机竖屏经典/暴富/每日等模式**（`W < 640 && H >= 540`）：
  - 任务卡 `x=8, y=124, w=216, h=90`；内部：标题 `y+15`、目标 `y+34`、进度条 `y+45`、奖励 `y+63`、下一阶段 `y+78`。
  - 中央提示横幅紧随任务卡下方 14px（两行横幅 `y=228..279.2`），不压任务卡，也不压角色向上移动时的头顶血条（血条底板约 `y≈313`）。
  - 首局小目标胶囊底边约 `y≈115`，与任务卡间距约 9–12px。
- **桌面 1280×800**：任务卡/横幅位置与 v4.9.0 相同（本次未动）。
- **红线（不要改坏）**：
  - 一键开割 1 次点击直接进战斗。
  - 主动退出统一结算到账与余额差一致；统一结算进化名全屏统一。
  - 手机开局顶部无四层贴叠；查岗中央单条；小地图带图例且不遮技能键；选卡无“或按数字键”提示、无 1/2/3 数字角标误读；结算按钮行无虚线焦点框。
  - 旧存档（金币/解锁/每日最佳/v45 进度）不能丢。
  - 不新增模式、不新增武器；只改 UI 时优先动 `muse37.js` / `muse38.js` / `p_muse491.py`。

## 6. 截图

- `screenshots/mobile_390x844_open.png` — 手机开局：任务卡 + 两行阶段横幅 + 血条安全区
- `screenshots/mobile_390x844_moving.png` — 向上移动中：横幅/血条不重叠
- `screenshots/mobile_390x844_rollcall.png` — 查岗危险横幅：中央单条 + 避让任务卡/血条