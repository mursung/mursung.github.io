## 技术结构

网站使用 Node.js 构建静态 HTML，Markdown 由 marked 解析，sanitize-html 过滤不安全内容，highlight.js 为代码着色。公开站点不需要运行 Node.js 服务。

```text
content/
  profile.json          个人资料、经历与奖项
  blog/*.md             博客文章
  projects/<slug>/
    index.md            项目介绍与元数据
    docs.md             技术文档
    cases.md            案例展示
public/media/           图片、视频、音频与附件
src/                    页面模板、样式与浏览器脚本
scripts/                构建、开发、验证与发布工具
tools/                  本地管理页
dist/                   构建输出，不提交到源码分支
```

## 命令

| 命令 | 用途 |
| --- | --- |
| `npm run studio` | 启动本地管理页 |
| `npm run dev` | 构建并监听本地文件变化，预览网站 |
| `npm run build` | 验证内容并生成静态站点 |
| `npm run check` | 检查内容格式、路径与引用 |
| `npm test` | 运行自动化单元测试 |
| `npm run publish` | 构建、提交并推送到配置的发布分支 |

## 内容格式

博客和项目的 `index.md` 顶部使用 YAML front matter。URL 使用文件名或项目目录名，修改 URL 标识可能使旧链接失效。

```yaml
title: "文章标题"
description: "用于列表和分享摘要的介绍"
date: "2026-12-18"
category: "开发记录"
tags: ["JavaScript", "实践"]
cover: "/media/cover.webp"
draft: true
```

草稿不会进入公开页面、搜索索引、RSS 或站点地图。草稿的媒体文件仍在 `public/media/`，构建时会被复制到公开站点。请勿上传任何保密资料。

## 本地管理页的边界

管理服务仅监听 `127.0.0.1`，每次启动生成新的访问令牌，所有写入 API 要求令牌并检查来源。它不部署到 GitHub Pages，也不应暴露到公网。

文章内容经过 HTML 白名单过滤。媒体播放器允许安全属性，外部 iframe 限定为配置的官方视频域名。不要在内容中存放密码、访问令牌或私人证件。

## 一键发布

发布工具先检查工作区、远端地址与分支，再执行内容验证和静态构建，暂存本站文件并创建提交。最后以普通 Git push 推送 `HEAD` 到 `site.config.json` 中的发布分支，不使用强制推送。

需要本机 Git 已登录 GitHub，且账号拥有仓库写入权限。推送成功和网站部署成功是两个阶段，管理页会提供 Actions 状态入口。

## GitHub Pages

仓库工作流安装锁定版本的依赖、运行测试和构建，再上传 `dist/`，使用官方 Pages action 部署。仓库 Pages 设置需使用 GitHub Actions。

仓库地址、站点地址和发布分支集中在 `site.config.json`。迁移到其他域名时需要同步更新这些配置。
