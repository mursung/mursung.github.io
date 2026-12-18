---
title: "让记录更完整，插入图片、视频与音频"
description: "在博客和项目文档中添加媒体、代码与附件，并了解大文件的处理方式。"
date: "2026-12-18"
category: "网站指南"
tags: ["Markdown", "媒体", "使用指南"]
cover: ""
draft: false
---

文字之外，图片可以解释结构，视频可以展示操作，音频可以补充现场感。网站的文章、项目介绍、技术文档与案例页使用同一套内容格式。

## 先试一下播放器

下面是一段由本站生成的无声动画，用于演示原生视频播放器。点击播放，可以拖动进度、暂停或全屏查看。

<video controls playsinline preload="metadata" src="/media/player-demo.mp4" poster="/media/space-cover.svg"></video>

下面是一段约半秒的合成提示音，用于演示音频播放，音量较低。

<audio controls preload="metadata" src="/media/player-demo.mp3"></audio>

## 上传与插入

在本地编辑器的工具栏点击「插入媒体」，选择文件。上传完成后，编辑器会在光标处插入对应的 Markdown 或播放器代码。

支持上传 JPG、PNG、WebP、GIF、AVIF 图片，MP4、WebM 视频，MP3、WAV、OGG 音频，以及 PDF 附件。视频能否解码还取决于文件内部编码与浏览器支持，推荐使用 H.264 + AAC 的 MP4。

### 图片

```markdown
![对图片内容的说明](/media/your-image.webp)
```

图片会自适应文章宽度，点击正文图片可以放大查看。建议为图片填写准确的替代文本。

### 视频

```html
<video controls playsinline preload="metadata"
  src="/media/your-video.mp4"
  poster="/media/your-poster.jpg">
  你的浏览器暂不支持此视频，请使用下方下载链接。
</video>
```

播放器包含播放、暂停、进度与音量控制。不要在页面中自动播放带声音的视频。可以在视频下方额外添加下载链接。

### 音频

```html
<audio controls preload="metadata" src="/media/your-audio.mp3"></audio>
```

### 外部平台视频

可以使用 YouTube、YouTube 隐私增强域名和哔哩哔哩的官方嵌入地址。编辑器会移除非允许来源的 iframe 和脚本。

```html
<iframe src="https://player.bilibili.com/player.html?bvid=视频BV号"
  title="视频说明" loading="lazy" allowfullscreen></iframe>
```

## 为大文件选择合适的位置

本地上传器单个文件上限为 25 MB，用于帮助控制 Git 仓库体积。这是本站工具的设置，可以在服务端代码中调整。较长视频建议放在视频平台或支持跨域访问、HTTPS 与正确 MIME 类型的对象存储中，再使用公开播放地址。

GitHub Pages 仅托管静态文件，不进行视频转码。请参考 GitHub 官方的仓库与 Pages 限制，避免把大量原始视频提交到仓库。

## 代码与附件

代码块支持语言高亮与一键复制。

```javascript
const idea = { status: 'building', next: 'share' };
console.log(idea.next);
```

PDF 可以通过普通链接提供阅读或下载。简历页面也支持配置一份上传后的 PDF 简历。
