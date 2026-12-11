# 铁湾 Iron Bay

一款原创的 3D 开放世界城市游戏，打开网页就能玩，手机和电脑都行。舞台是一座方块风格的港口岛城：开车、抢车、甩掉警察、接任务赚钱。

整个游戏是一个 HTML 文件，没有任何外部依赖，图形、音效和音乐都是代码实时生成的。

## 操作

| | 手机 | 键盘 |
|---|---|---|
| 移动 / 驾驶 | 左半屏拖动 | WASD 或方向键 |
| 上下车 | 「上车」「下车」 | F |
| 冲刺 / 氮气 | 「冲刺」「氮气」 | Shift |
| 漂移 | 「漂移」 | 空格 |
| 接任务、修车、存档 | 黄色按钮 | E |
| 地图 / 暂停 | 点小地图 / 右上角 | M / Esc |

## 开发

```bash
node build.js          # src/ 拼成 dist/index.html，直接用浏览器打开即可
```

- `src/shell.html`：页面骨架、HUD 和菜单
- `src/*.js`：按文件名顺序拼进同一个脚本
- `test/*.py`：用 Playwright 驱动无头 Chrome 跑场景、截图（需要 `pip install playwright`）

```bash
python3 test/shots.py desktop    # 一轮完整流程截图，输出在 test/out/
python3 test/missions.py         # 四种任务从头跑到完成
python3 test/sim.py              # 不渲染，纯模拟 60 秒，看性能和车流
```

## 发布到 GitHub Pages

仓库里已经带了 `.github/workflows/pages.yml`：每次推送到 `main`，GitHub Actions 会自动构建并发布。

第一次需要在仓库的 Settings → Pages → Build and deployment 里把 Source 选成 **GitHub Actions**。免费账号的仓库必须是公开的。

## 版本

版本号写在 `CHANGELOG.md`，每个版本在 git 里打一个 `v` 开头的标签。
