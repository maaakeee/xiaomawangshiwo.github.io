# 马可个人主页

这个目录是 `xiaomawangshiwo.github.io` fork 里的个人主页初稿。中英文内容来自马可的现有主页资料，附原有肖像、个人标识、项目图片和简历。研究、论文、作品、教学和联系方式集中在中文单页，英文版可浏览独立栏目。

## 本机预览

从仓库根目录运行。需要 Node.js 22，无需安装依赖。

```sh
PORT=4182 node ke-ma/web/preview.mjs
```

- [中文](http://127.0.0.1:4182/zh/)
- [English](http://127.0.0.1:4182/)

## 补充资料

编辑 [中英文数据](web/content/site.json)，肖像和作品图片放在 `images/`，公开简历放在 `files/`。

- 近期动态目前更新到 2026 年 5 月 16 日。新动态可补日期、简述和公开链接。
- 中车株洲电力机车信息体验设计研究、科沃斯设计研究可补起止年份和个人分工。
- 如计划增加团队或合作栏目，可补公开成员信息、合作方向及对外联系方式。
- 工作论文可在正式公开后补论文链接与发表信息。

## 构建 GitHub Pages 项目站

```sh
SITE_PRODUCTION=true SITE_OUTPUT=/path/to/output node ke-ma/web/build.mjs
```

发布产物对应 `https://maaakeee.github.io/xiaomawangshiwo.github.io/`。本目录有独立构建入口，产物使用马可的内容和素材。部署此版本时应发布上述构建产物。
