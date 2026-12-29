# 命运之轮 · 塔罗占卜

一个安静、克制的塔罗占卜小屋。纯静态、零依赖、零外部请求，双击 `index.html` 就能离线使用。

## 玩法

| 牌阵 | 张数 | 位置 | 说明 |
|---|---|---|---|
| 单张 | 1 | 启示 | 一张牌，回应此刻最需要听见的话 |
| 时间流 | 3 | 过往 → 当下 → 未来 | 看清一件事的来路与去向 |
| 指引 | 3 | 现状 → 阻碍 → 建议 | 想行动之前，先看清卡在哪里 |
| 五牌十字 | 5 | 过去 / 现状 / 阻碍 / 建议 / 未来 | 以现状为中心，四周给出方向 |
| 今日牌 | 1 | 今日讯息 | 每天固定一张，由本地日期确定性生成 |

- 支持正位 / 逆位；选牌阶段 22 张牌全部背面朝上展示（宽屏 11+11 两排、窄屏 8+7+7 三排，每排小幅弧形叠放）→ 揭开 → 翻牌 → 结构化解读（关键词、元素与占星对应、牌义、给你的建议、问自己）。
- 可填写一个问题（选填，最多 60 字，只保存在本机浏览器）。
- 历史记录：自动保存最近 20 次（仅存当前浏览器 `localStorage`），可回看、删除、清空。
- 「复制文字解读」可把整份解读复制成纯文本。

## 目录

```
index.html                      页面结构（静态骨架）
assets/css/style.css            全部样式：布局 / 3D 翻牌 / 牌阵网格 / 响应式 / 减动效
assets/js/cards.js              22 张大阿卡纳牌义数据（改文案就改这里）
assets/js/app.js                交互逻辑：选牌、翻牌、解读、历史、今日一牌、星空
assets/fonts/cinzel-decorative-700.woff2   自托管标题英文字体（15KB，latin 子集）
images/back.webp                牌背「星月拱窗」（360×625，约 18KB）
images/cards/{id}.webp          正面牌图（宽 420，用于翻开的大牌）
images/cards/{id}-sm.webp       正面缩略图（宽 200，用于解读列表）
images/0.jpg … 21.jpg, back.jpg 原图素材，运行时不再加载（保留以便回滚/重新压缩）
tools/build_images.py           用 Pillow 从原图生成 WebP（420w / 200w）
tools/generate_back.py          用 Pillow 绘制「三日月 + 日芒月牙 + 八角星」牌背（420:729）
```

## 本地预览

直接双击 `index.html` 即可（无需服务器）。也可以：

```powershell
python -m http.server 8787
# 打开 http://127.0.0.1:8787
```

## 修改牌义

编辑 `assets/js/cards.js`，每张牌包含：

| 字段 | 含义 |
|---|---|
| `name / en / roman` | 中文名 / 英文名 / 罗马数字 |
| `element / astro` | 元素与占星对应（通用联想，非定论） |
| `keywords / keywordsR` | 正位 / 逆位关键词 |
| `upright / reversed` | 正位 / 逆位牌义（沿用原版文案） |
| `advice / adviceR` | 正位 / 逆位的「给你的建议」（本次新增） |
| `reflection` | 「问自己」的反思提问（本次新增） |

## 重新生成图片

需要 Python 3 与 Pillow：

```powershell
python tools/build_images.py    # 读取 images/0.jpg…21.jpg → images/cards/*.webp
python tools/generate_back.py   # 生成 images/back.webp
```

原 `images/*.jpg` 不会被修改；替换牌面时把新图按 `0.jpg … 21.jpg` 命名后运行 `tools/build_images.py` 即可。

## 技术说明

- **性能**：22 张牌图 + 缩略图 + 牌背全部合计约 2.05MB（原 JPG 约 19.5MB）；首屏只加载牌背（约 18KB）、CSS 与 JS，牌面在需要时按 `srcset` 加载。
- **零外链**：不使用 Google Fonts / CDN；标题英文用自托管 Cinzel Decorative 700（SIL Open Font License 1.1），中文使用系统宋体类字体栈。
- **移动端**：选牌区始终展示全部 22 张牌；窄屏下分 8+7+7 三排、小幅倾斜叠放，每张牌露出约 34–44px 的点击带，390×844 下 22 张一屏可见可点、页面向下滚动即可查看解读。
- **健壮性**：洗牌动画期间锁定输入；定时器统一登记、每次重置全部取消并自增代次，快速连点或动画中切换牌阵都不会错乱。
- **无障碍**：牌堆、扇面牌、翻牌、按钮均为原生 `button`，可键盘完成全流程；结果与翻牌通过 `aria-live` 播报；支持 `prefers-reduced-motion`（星空静态、动效关闭）。
- **安全**：所有用户输入（问题）与牌义文本渲染前都经过转义；历史记录读取时校验结构，`localStorage` 不可用时静默降级为「不保存历史」。
- **今日一牌**：以本地日期（`YYYY-MM-DD`）做 FNV-1a 哈希，再用 mulberry32 取牌与正逆位；同一天在本机刷新、重新进入结果一致。不依赖网络或账号。
- **牌面素材**：沿用仓库原有牌图；如公开部署请自行确认素材授权。字体为 SIL OFL 1.1 许可。

## 历史记录的数据位置

`localStorage` 键名：`tarot-reading.history.v1`（数组，最新在前，最多 20 条）。清除浏览器站点数据会一并清除历史。
