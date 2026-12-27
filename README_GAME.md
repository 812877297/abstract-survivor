# 《抽象割草 · 绷不住了》v4.9.1 — 可运行游戏包（分卷 1/2）

- 线上地址：https://godjun.cn/survivor/
- 版本：`4.9.1`
- 本包内容：`index.html`（构建产物，MD5 `4baf86dce2c515c3d4caf6a907d6cd52`）+ 运行所需 `assets/` + `platform/`
- 精简说明：为把单个 ZIP 控制在 25MB 以内，已移出两个运行时不引用的大文件：
  - `assets/chars/_previews/`（角色预览拼图）
  - `assets/chars/chairman/battle/raw.png`（原始未切图）
  这两个文件放在分卷 2 `v4.9.1-Source.zip` 的 `dev_assets/` 里，不影响游戏运行。

## 本地运行

```powershell
# 在本目录执行
python -m http.server 8080
# 浏览器打开 http://127.0.0.1:8080/
```

## 交给 Muse 改 UI

把本包与 `v4.9.1-Source.zip` 解压到同一个目录，然后看 `README_UI.md`：

```powershell
# 改完源码后构建
python apply_v45.py
# 构建产物是 v45_build.html，复制覆盖 index.html
Copy-Item -LiteralPath .\v45_build.html -Destination .\index.html -Force
```

红线：一键开割 1 次点击进战斗；主动退出统一结算到账对账；手机开局顶部不叠字、查岗单条、小地图带图例且不遮技能键；旧存档不丢；不改动 `p_muse491.py` 对应的手机竖屏函数文本（除非同步更新补丁）。