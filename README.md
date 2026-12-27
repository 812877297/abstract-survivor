# 《抽象割草 · 绷不住了》v4.9.1

网页割草小游戏（2.5D 正常上班等模式）。线上地址：https://godjun.cn/survivor/

本仓库包含 **可直接运行的游戏包** 与 **完整 UI 源码 / 构建链 / 自动化测试 / 手机截图**，方便本地试玩、改 UI 和重新构建。

## 快速开始

```powershell
# 本地运行（在仓库根目录执行）
python -m http.server 8080
# 浏览器打开 http://127.0.0.1:8080/
```

## 目录

```text
index.html                     v4.9.1 构建产物（单文件，含全部 JS/CSS），MD5 4baf86dce2c515c3d4caf6a907d6cd52
assets/                        运行所需角色/场景图片资源
platform/                      小游戏平台适配层（网页运行时一般不用改）
apply_v45.py                   主构建脚本：从 V4.2 基线依次应用全部 p_muse*.py
p_*.py / p_muse*.py            各版本补丁源文件（含 p_muse491.py 手机 HUD 修复）
v46_src/                       V4.6+ 模块源码（UI/HUD/战斗/角色/场景等）
v45_src/                       V4.5 剧情模式源码
index.v42.pre_v45.bak.html     V4.2 干净基线（构建起点，勿覆盖）
tests/                         Playwright 验收/回归/手机竖屏测试（100/100、ALL PASS、16/16）
screenshots/                   v4.9.1 手机竖屏实测截图（390×844）
dev_assets/                    非运行时原图/预览（不参与构建和游戏运行）
README_GAME.md                 游戏运行包说明
README_UI.md                   UI 源码/构建/测试详细交接说明
```

## 修改 UI 与重新构建

优先改 `v46_src/muse37.js`（提示横幅）和 `v46_src/muse38.js`（任务卡/小地图/选卡 HUD），然后：

```powershell
python apply_v45.py
# 生成 v45_build.html 后覆盖 index.html
Copy-Item -LiteralPath .\v45_build.html -Destination .\index.html -Force
```

> 注意：`p_muse491.py` 中包含手机竖屏 v4.9.1 的精确文本补丁，若修改对应函数需同步更新补丁，否则构建会报 `491 ... expected 1, got N`。详见 `README_UI.md`。

## 已通过红线（改动时不要破坏）

- 一键开割：1 次点击直接进战斗，记住上次模式/角色/武器/制度。
- 主动退出统一结算到账对账：桌面 4689+29=4718、手机 G65→G67 一致。
- 手机开局顶部不四层贴叠；查岗中央单条；小地图带图例且不遮技能键；选卡无“或按数字键”；结算按钮行无虚线框。
- 旧存档金币/解锁/每日/v45 进度不丢；不新增模式、不改坏已有武器逻辑。