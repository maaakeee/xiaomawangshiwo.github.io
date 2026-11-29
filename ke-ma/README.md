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

[城市底图](images/footer-city.webp)用内置 ImageGen 生成。行人、车流和窗灯由浏览器绘制，复用设置面板的暂停动效开关。视觉参考包括 [Myles Zhang 的纽约微缩城市](https://myleszhang.org/2014/06/01/new-york-in-miniature/)和 [AppCode 的 Tiny Town](https://appcode.solutions/showcase/isometric-diorama)。

<details>
<summary>图像生成提示词</summary>

Create one original ultra-wide 3:1 landscape raster for the full-bleed footer of a refined design researcher's personal website. A convincing shallow-elevation view of a handcrafted 3D architectural scale model of a modern East Asian downtown, full of high-rise office buildings and varied glass skyscrapers, with a clearly visible human-scale contemporary city street. Main visual language: warm ivory and pale concrete, soft desaturated teal architectural glass, clay-colored small accents, detailed clean matte surfaces, slight geometric faceting, softly lit and gently hazy. Use clean facades with natural repeated window grids that are readable enough for later animated lights. Image spans from edge to edge, no model base and no floating island. Framing: high-rise cluster centered and additional tower groups on both sides; camera looks slightly down across a straight broad boulevard in the foreground, with the street horizontally continuous across the entire image at about 83% of the frame height and a visible horizontal traffic lane. Surround with sidewalks and little crosswalks. Add a number of distinct miniature human figurines clearly visible at the foot of the towers on the sidewalks, waiting and walking on crosswalks, some in muted rust and blue clothes, in realistic size relative to doors but readable as people, with a slightly zoomed ground-level foreground. Also include a few tiny model cars staying within the street and spaced out. The tops of all central skyscrapers below the upper 12% of the image, with near-blank warm light gray sky above so it blends into a light webpage. Modern everyday urban life, atmospheric architectural miniature model photography, sunlit ivory light, straight lines and reasonable proportions. Strong overall geometric skyline, variation in building height; warm people retain visibility at footer scale. No mountains, hills, rivers, sea, natural landscape, bridges over water, temples, historic wooden buildings, typography, logos, watermarks, labels, or interface mockup. No dark dramatic sky. No giant people filling the composition.

</details>

## 首页重庆大学插画

[校园底图](images/hero-campus-cqu.webp)用内置 ImageGen 生成，参考了[重庆大学 A 校园建筑与地标](https://www.cqu.edu.cn/zjzd/gyzd/jz_db/3.htm)和[七七抗战大礼堂的修缮资料](https://news.cqu.edu.cn/info/1002/1063291.htm)。插画以校园建筑为素材，组合场景为艺术创作。「重庆设计之都」和「重庆大学」由页面文字叠加。

<details>
<summary>校园图生成提示词</summary>

Use case: stylized-concept. Produce one original ultra-wide 3:1 panoramic raster of Chongqing University A Campus, China, as a handcrafted architectural miniature for a design academic's website. Calm aesthetic of a miniature architectural model photographed straight across from slightly above eye level. Campus buildings and human lives dominate the picture. Key real-world architectural cues, composed together freely: an A-campus entrance with two independent massive pale-gray rectangular stone pillars, open wrought-iron fencing with no arch connecting the pillars, a paved walkway and potted greenery; the historic low pale ochre auditorium with a simple dark slate-gray pitched tile roof and light stone details; a compact cream-colored teaching building and a taller sophisticated, restrained modern teaching tower on the right behind the campus trees. No mountains, no lake or river, no city towers unrelated to the university, no traditional pagoda, no bridge, no freestanding model slab. Main palette soft limestone, desaturated sage and teal, custard-cream walls, clay touches and matte stone. Warm daylight like an architecture studio rendering, subtle realistic shadows, quiet lightly textured materials and detailed figurines. Include small distinct university students, faculty and backpacks, individually and in small walking groups at a human scale along the plaza and sidewalks, a few miniature parked bicycles. The main gate pillars and the immediate plaza should be readable even if displayed on a narrow phone using the middle part of the image. Composition: show buildings below the top sky band; the interesting architectural faces are centered and right-weighted, and the upper left to left-center above the trees is a clear light warm-grey sky space in which true web text will be placed separately. Footpaths remain visible along the lower edge. Soft ivory paper horizon, full-width landscape with no frame. No graphic badges, no typography or writing anywhere (leave the pillar surface plain for the site to add Chinese text outside of the artwork), no arbitrary logos or marks, no watermark. Show modern campus everyday life and its historic architecture.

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
