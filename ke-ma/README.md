# 马可个人主页

这个目录是 `xiaomawangshiwo.github.io` fork 里的个人主页初稿。中英文内容来自马可的现有主页资料，附原有肖像、个人标识、项目图片和简历。研究、论文、作品、教学和联系方式集中在中文单页，英文版可浏览独立栏目。

## 本机预览

fork 的英文首页入口在 [`_pages/about.md`](../_pages/about.md)，中文入口在 [`_pages/ke-ma-zh.md`](../_pages/ke-ma-zh.md)。两者由 Jekyll 加载同一个 Liquid 布局和站点数据。需要 Node.js 22 和 Jekyll 4.4.1。脚本会输出预览目录。

```sh
node ke-ma/build-fork.mjs
python3 -m http.server 4182 --bind 127.0.0.1 --directory /path/from/build
```

- [中文](http://127.0.0.1:4182/zh/)
- [English](http://127.0.0.1:4182/)

右下角挂件沿用 fork 自带的 `duh` 渲染、交互与动作音效。页头太阳图标打开原时间与样式面板，播放键使用程序合成的环境声，音量同时调整环境声和交互音效。上游署名见页面底部。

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

## 首页重庆大学开场

[开场底图](images/home-campus-entrance.webp)用内置 ImageGen 生成，采用页脚城市图的建筑模型质感和色彩。校园建筑参考了[重庆大学 A 校园建筑与地标](https://www.cqu.edu.cn/zjzd/gyzd/jz_db/3.htm)和[七七抗战大礼堂的修缮资料](https://news.cqu.edu.cn/info/1002/1063291.htm)。「重庆设计之都」和「重庆大学」以页面文字叠加，校园行人在浏览器里绘制。新打开或刷新首页时先显示开场。点按场景任意位置或用键盘按下进入按钮，可继续访问链接指向的资料。同一标签页内的章节或语言切换、从 AI 版返回，以及浏览器前进、后退时直接显示资料。

<details>
<summary>开场底图生成提示词</summary>

Edit the campus panorama in image 2 into an original stylized scale-model artwork for a personal website entrance. Image 1 (the city footer) is the definitive visual style and camera reference, not a content source: match its shallow-elevated panning view, compressed architectural elevation, pastel teal glazing, warm ivory concrete, clay beige, soft warm taupe sky haze, muted sage geometric little trees, cast-resin model surfaces and evenly diffused studio lighting. Image 2 is the content reference only: Chongqing University A Campus double stone posts and campus walkway, low ochre hall with a tiled gray roof, a few modern academic buildings; do not preserve its close framing, photoreal foliage, large detailed people or dramatic contrast. Pull the camera significantly back and up to the same scale as image 1. Render tiny discrete scale-model students in muted green, teal and burnt orange with backpacks and a few little bicycles, all far smaller than the two stone gate posts. They should read as simple figurines with no facial details. Use fewer, smaller stylized trees so pale facades and low university buildings are clearly visible. University structures spread out in a continuous, believable miniature campus street. Put the recognizable double gate and slate-gray roof hall in the central third so they remain visible on phone. Keep center path and a near, horizontal connected light-stone pedestrian sidewalk clear across the bottom 12-17 percent for separately animated students. Balance across a 3:1 horizontal panorama. Use a softly hazy plain light warm ivory sky, marginally lighter than the buildings, no hills, no water, no gritty shadows, no camera lens effects, no high-gloss realism, no added car traffic, no text or glyphs, no logo, no floating base or borders. Match image 1 strongly enough to look like the same architectural scale model set, with campus as the subject.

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
