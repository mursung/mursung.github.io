---
title: "Mursung Space"
description: "这个网站本身。一个集个人展示、技术写作与开源文档于一体的静态发布系统。"
date: "2026-12-18"
category: "开源网站"
tags: ["Node.js", "Markdown", "GitHub Pages"]
cover: "/media/space-cover.svg"
repository: "https://github.com/mursung/mursung.github.io"
demo: "https://mursung.github.io"
status: "持续维护"
featured: false
draft: false
---

## 关于这个项目

Mursung Space 是你正在访问的网站，也是项目展示模块的一份真实使用示例。内容以文件形式存储，公开网站为静态页面，本地管理工具负责编辑、预览与发布。

![Mursung Space 页面示意](/media/space-cover.svg)

## 可以做什么

- 用一个统一入口展示个人信息、履历与荣誉。
- 撰写带有图片、视频、音频和代码的 Markdown 文章。
- 为每个开源项目提供使用介绍、技术文档与案例展示。
- 通过搜索、标签、阅读目录和深色模式改善阅读体验。
- 在本地编辑内容，检查改动，一键构建并推送。

## 本地运行

```bash
git clone https://github.com/mursung/mursung.github.io.git
cd mursung.github.io
npm ci
npm run studio
```

终端会显示管理页和预览入口。首次运行时，个人信息与经历可以逐步填写。

只预览公开网站时，运行 `npm run dev`。生成发布文件时，运行 `npm run build`，输出位于 `dist/`。

## 适合怎样使用

你可以把它作为个人网站、技术博客或小型开源项目文档站。全部内容保存在自己的 Git 仓库中，修改历史由 Git 管理。

技术结构与部署方式见「技术文档」，完整编辑流程见「案例展示」。
