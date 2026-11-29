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
