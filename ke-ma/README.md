# 马可个人主页

这个目录是 `xiaomawangshiwo.github.io` fork 里的个人主页。中英文内容来自马可的现有主页资料，附原有肖像、个人标识、项目图片和简历。研究、论文、作品、教学和联系方式集中在各语言的单页中。

## 本机预览

[`_pages/about.md`](../_pages/about.md) 提供默认中文首页，[`_pages/ke-ma-en.md`](../_pages/ke-ma-en.md) 提供英文版，[`_pages/ke-ma-zh.md`](../_pages/ke-ma-zh.md) 保留已有中文地址。页面由 Jekyll 加载同一个 Liquid 布局和站点数据。需要 Node.js 22 和 Jekyll 4.4.1。脚本会输出预览目录。

```sh
node ke-ma/build-fork.mjs
python3 -m http.server 4182 --bind 127.0.0.1 --directory /path/from/build
```

- [中文](http://127.0.0.1:4182/)
- [English](http://127.0.0.1:4182/en/)

右下角挂件沿用 fork 自带的 `duh` 渲染、交互与动作音效。页头太阳图标打开时间与样式面板。各样式的播放曲目在 `_data/ke_ma_music.yml` 配置，音频放在 `ke-ma/audio/`。点击播放后才读取音频，音量同时调整音乐和交互音效。上游署名见页面底部。

## 页脚城市微缩景观

[重庆城市底图](images/footer-chongqing.webp)用内置 ImageGen 在[原城市底图](images/footer-city.webp)的基础上绘制，加入李子坝穿楼轻轨、解放碑和黄出租车，组合街景为艺术创作。行人、车流、黄出租车和窗灯由浏览器绘制，复用设置面板的暂停动效开关。[李子坝站](https://english.cq.gov.cn/specials/explore/PhotoPerfectSpots/202608/t20260810_15912642.html) · [解放碑](https://english.cq.gov.cn/specials/explore/PhotoPerfectSpots/202608/t20260810_15912652.html)

<details>
<summary>图像生成提示词</summary>

Create one original ultra-wide 3:1 landscape raster for the full-bleed footer of a refined design researcher's personal website. A convincing shallow-elevation view of a handcrafted 3D architectural scale model of a modern East Asian downtown, full of high-rise office buildings and varied glass skyscrapers, with a clearly visible human-scale contemporary city street. Main visual language: warm ivory and pale concrete, soft desaturated teal architectural glass, clay-colored small accents, detailed clean matte surfaces, slight geometric faceting, softly lit and gently hazy. Use clean facades with natural repeated window grids that are readable enough for later animated lights. Image spans from edge to edge, no model base and no floating island. Framing: high-rise cluster centered and additional tower groups on both sides; camera looks slightly down across a straight broad boulevard in the foreground, with the street horizontally continuous across the entire image at about 83% of the frame height and a visible horizontal traffic lane. Surround with sidewalks and little crosswalks. Add a number of distinct miniature human figurines clearly visible at the foot of the towers on the sidewalks, waiting and walking on crosswalks, some in muted rust and blue clothes, in realistic size relative to doors but readable as people, with a slightly zoomed ground-level foreground. Also include a few tiny model cars staying within the street and spaced out. The tops of all central skyscrapers below the upper 12% of the image, with near-blank warm light gray sky above so it blends into a light webpage. Modern everyday urban life, atmospheric architectural miniature model photography, sunlit ivory light, straight lines and reasonable proportions. Strong overall geometric skyline, variation in building height; warm people retain visibility at footer scale. No mountains, hills, rivers, sea, natural landscape, bridges over water, temples, historic wooden buildings, typography, logos, watermarks, labels, or interface mockup. No dark dramatic sky. No giant people filling the composition.

</details>

<details>
<summary>重庆版城市底图编辑提示词</summary>

undefined

</details>

## 首页未来重庆开场

横版与竖版底图由内置 ImageGen 生成，分别用于桌面和平板、手机。「重庆设计之都」和「重庆大学」是随画面定位的网页文字。Canvas 绘制低空飞行器、火箭尾焰，以及沿广场路径走动的行人和双足机器人。重新打开或刷新首页可看开场，点按画面或用键盘进入后会继续访问原链接的章节。系统减少动态效果与站内暂停设置也适用于开场。

- [横版底图](images/home-future-chongqing-wide.webp)
- [竖版底图](images/home-future-chongqing-portrait.webp)

<details>
<summary>ImageGen 提示词</summary>

两版使用以下场景描述，并分别追加横版或竖版构图。

```text
Use case: stylized-concept. Asset for a full-viewport opening animation on a Chongqing-based design researcher's academic website. One coherent architecture visualization of an optimistic near-future Chongqing at blue hour, anchored in the steep river valley and terraced hills. Build a layered skyline with sleek towers, a campus forecourt, and a few everyday people wearing believable XR visors interacting with a compact, friendly service robot. One silver reusable orbital rocket lifting off in the distance with a bright amber exhaust plume, separate small civilian eVTOL or quadcopter traffic, and one rooftop landing pad suggest a low-altitude urban economy. Cinematic, sophisticated architectural concept art with real-looking materials, elegant navy, ultramarine, soft cyan lights and restrained warm orange illumination. Atmospheric river fog and strong visual depth. Optimistic, luminous and legible, a world that feels like a functioning city. No warfare, celebrity, branding, letters, text, logos, watermarks or graphic UI. The campus entrance and design district tower each need one clear, wide blank sign surface to receive exact Chinese type later.
```

**横版构图**

```text
Very wide landscape, 16:9 panoramic composition. Camera is beside the pedestrian plaza, looking across the city rather than down from the sky. Put the upper face of the most prominent tall glass design tower LEFT of center, visible against the sky, with a blank dark rectangular sign panel inset horizontally around the high floors, facing camera. Put a distinct university entrance RIGHT of center at street level, with a broad, horizontally front-facing stone lintel over a walk-through gate. Pale modern university walls, warm amber campus lights, clearly visible architectural entrance. Populate the middle/left foreground with a few walkers in XR visors and a robot. Place the launch rocket in the upper right corner near the smaller skyline, away from the tower face, and give it plenty of sky. A few drone silhouettes further back. Strong asymmetrical composition, nuanced reflections, preserve some calmer dark space at the bottom center for a button.
```

**竖版构图**

```text
Portrait 9:16 composition intended to remain readable on a phone. Look up gently from a walkable campus plaza with 2–4 clearly visible small people in XR visors and one compact silver service robot. Layer a tall glass tower behind and left, with a dark wide blank rectangular horizontal sign on a clean front-facing high facade at one-third of the way down the portrait frame. Put a broad pale-stone university gate in the middle-lower area, architecture distinctly unlike the glass tower, with a clear horizontal blank sign above the opening. Place the flying reusable rocket with amber plume in the upper right against restrained luminous navy sky. Include a couple of small civil drones further away. Keep the most important buildings and people readable with generous breathing room; the entire art should almost fill a dark mobile screen. Leave quieter dark pavement along the bottom for a small interface button.
```

</details>

## 补充资料

编辑 [中英文数据](web/content/site.json)，肖像和作品图片放在 `images/`，公开简历放在 `files/`。

- 近期动态目前更新到 2026 年 5 月 16 日。新动态可补日期、简述和公开链接。
- 中车株洲电力机车信息体验设计研究、科沃斯设计研究可补起止年份和个人分工。
- 如计划增加团队或合作栏目，可补公开成员信息、合作方向及对外联系方式。
- 工作论文可在正式公开后补论文链接与发表信息。

## 构建 GitHub Pages 项目站

```sh
SITE_PRODUCTION=true SITE_OUTPUT=/path/to/output node ke-ma/build-fork.mjs
```

发布产物对应 `https://maaakeee.github.io/xiaomawangshiwo.github.io/`。本目录有独立构建入口，产物使用马可的内容和素材。部署此版本时应发布上述构建产物。
