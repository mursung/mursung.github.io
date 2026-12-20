# Mursung Space

个人网站、技术博客与开源项目展示。内容保存在自己的 Git 仓库中，网站发布到 GitHub Pages，编辑工具运行在本机。

## 包含什么

- 首页、个人介绍、简历、荣誉奖项。
- Markdown 博客、文章分类与筛选、站内搜索、目录、代码高亮与复制。
- 项目使用介绍、独立技术文档、案例展示、仓库与在线体验链接。
- 图片与大图预览、HTML5 视频和音频播放器、受限来源的视频嵌入、PDF 附件。
- 本地管理页，编辑个人资料和内容，上传媒体，保存草稿，实时渲染预览。
- 一键验证、测试、构建、提交、推送，GitHub Actions 自动部署。
- 响应式布局、键盘操作、深色模式、RSS、站点地图、搜索索引与 404 页面。

个人资料、工作经历、教育经历、技能与奖项初始为空。附带的两篇文章是网站使用指南，项目示例是本网站本身，不包含虚构履历。

## 开始使用

需要 Node.js 22 或更高版本和 Git。先将仓库放到自己的电脑。

```bash
git clone https://github.com/mursung/mursung.github.io.git
cd mursung.github.io
npm ci
npm run studio
```

**Windows 可以双击 `start-studio.cmd`。** 首次运行会安装依赖，然后打开本地管理页。终端需要保持运行，关闭终端会停止编辑服务。

如果没有自动打开浏览器，复制终端显示的完整启动地址。地址含本次服务的临时访问令牌，请勿分享。打开后会自动建立仅本机可用的 HttpOnly、SameSite=Strict 会话 Cookie，再跳转到不含令牌的管理页。同一浏览器刷新页面或打开新标签页都可以继续编辑。

如果显示「连接本地编辑器」，重新运行启动器即可。也可以在页面中粘贴终端显示的完整启动地址，点击「连接编辑器」。服务重启后需要使用新启动地址登录，旧地址会失效。

### 完善资料

在「个人资料」中填写需要公开的信息。关于我支持 Markdown。技能使用逗号分隔，教育、工作、社交链接和奖项可以逐条增删。

在「媒体文件」上传头像或 PDF 简历，复制路径后填到个人资料对应字段。头像支持使用外部图片地址，建议使用本地上传的图片减少外部依赖。

### 写博客

1. 在「博客文章」点击「新建文章」。
2. 填写标题、摘要、日期、分类与标签。
3. URL 标识用小写英文字母、数字和短横线，首次保存后固定。
4. 编辑 Markdown，可用工具栏插入图片、视频、音频、附件、链接和代码。
5. 保存到本地。准备公开时取消草稿，再次保存。
6. 顶部「预览网站」会重新构建并打开公开内容预览。草稿可在编辑器右侧预览。

编辑器没有自动保存，离开有改动的页面或关闭标签页时会提醒。保存只写入本地文件，不会直接上线。

### 维护项目

在「开源项目」中维护项目名称、摘要、仓库、体验地址和标签，切换「项目介绍」「技术文档」「案例展示」编辑对应内容。

项目介绍建议包含目标、功能与快速开始。技术文档可写安装、配置、架构、API 和常见问题。案例页可写真实使用过程、截图、视频与经验，不需要编造指标或客户。

项目勾选「首页精选项目」后可出现在首页。多个项目精选时优先展示日期较新的一个。

### 一键发布

前提是本机 Git 已经通过 Git Credential Manager、SSH 或其他方式获得仓库写入权限。此工具使用 Git 已有认证，不要求在网页中输入 GitHub Token。

在「发布到 GitHub」查看改动，填写可选的提交说明，点击「构建并发布」。也可双击 `publish.cmd`，或运行 `npm run publish`。

工具执行以下步骤。

1. 检查仓库地址、分支、冲突与暂存区。
2. 验证内容、运行自动化测试、构建 `dist/`。
3. 获取远端分支，确认没有未合并的远端更新。
4. 只暂存本站约定的源码、内容与配置文件。
5. 创建提交，以普通 Git push 推送到 `site.config.json` 配置的发布分支。
6. GitHub Actions 构建并部署站点。

如果推送因认证、网络或远端更新失败，工具会显示错误，保留本地内容，不会强制覆盖远端。推送失败时可能已经创建本地提交，修复问题后重新点击发布即可继续推送。

已有暂存区改动会阻止一键发布，以免把另一项工作混入本站提交。可以先完成或取消此前的暂存操作。

## 图片、视频与附件

```markdown
![图片说明](/media/image.webp)
```

```html
<video controls playsinline preload="metadata" src="/media/demo.mp4"
  poster="/media/poster.jpg"></video>

<audio controls preload="metadata" src="/media/recording.mp3"></audio>
```

上传器单文件上限为 25 MB，是本站工具的配置。支持 JPG、JPEG、PNG、WebP、GIF、AVIF、MP4、WebM、MP3、WAV、OGG 和 PDF。上传文件会检查扩展名与基本文件签名，原始文件名会替换为唯一名称。

视频推荐 MP4 容器中的 H.264 视频和 AAC 音频，实际能否播放取决于浏览器支持。GitHub Pages 不提供转码，较长视频推荐使用视频平台或对象存储。外部播放地址需要为 HTTPS 可公开访问地址，并正确设置媒体 MIME 类型与 Range 支持。

允许 YouTube、YouTube 隐私增强域名和哔哩哔哩官方播放器的 HTTPS iframe。任意脚本、事件处理器、危险链接和非允许来源 iframe 会被过滤。

**public/media 中的文件会全部公开，草稿引用的媒体也会复制到发布目录。不要上传私人证件、保密文件或未获授权的内容。**

## 文件结构

```text
content/
  profile.json
  blog/<slug>.md
  projects/<slug>/index.md
  projects/<slug>/docs.md
  projects/<slug>/cases.md
public/media/
src/
  lib.mjs
  templates.mjs
  styles/site.css
  client/
scripts/
  build.mjs
  check.mjs
  dev.mjs
  studio.mjs
  publish.mjs
  test/
tools/
site.config.json
.github/workflows/pages.yml
```

## 开发命令

| 命令 | 作用 |
| --- | --- |
| `npm run studio` | 本地管理工具，默认 4310 端口 |
| `npm run dev` | 监听内容与源码变化，默认 4321 端口 |
| `npm run check` | 验证内容与本地媒体引用 |
| `npm test` | 自动化单元测试 |
| `npm run build` | 构建静态网站到 dist/ |
| `npm run publish` | 验证、测试、构建并推送 |

端口占用时，可设置 `STUDIO_PORT` 或 `PORT` 环境变量。自动打开浏览器可以通过 `STUDIO_NO_OPEN=1` 关闭。管理页重复启动时会复用已有的本地服务。持续集成使用 Node.js 原生测试运行器，不依赖浏览器。

## 部署

`site.config.json` 管理站点名称、地址、仓库和发布分支。当前使用用户站点根路径，部署到子路径需要调整根路径链接策略。

GitHub 仓库 Settings → Pages → Source 使用 GitHub Actions。工作流在推送 main 后运行，先测试和构建，再部署 dist/。如果更改发布分支，需要同步修改工作流的触发分支。

只部署静态构建结果，不会部署本地管理服务、源 Markdown、个人资料 JSON、访问令牌或 node_modules。公开页面仍会包含你填写的公开资料，全部源码和内容也可在公开 GitHub 仓库查看。

## 安全与隐私

本地管理服务仅监听 127.0.0.1，使用每次启动随机生成的令牌，并检查 Host、Origin 与跨站请求。不要把服务代理到公网，也不要在不信任的共享设备上运行。

站点没有评论账号系统、数据库、访问统计或联系表单后端。需要这些能力时，应单独接入相应服务并说明隐私处理方式。

本地内容使用原始文件存储，建议经常提交，推送前审查待公开的文件。工具不是多人实时协作编辑器，同一份内容请避免在多个编辑器中同时覆盖保存。

## 官方参考

- [GitHub Pages 自定义工作流](https://docs.github.com/zh/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [GitHub Pages 使用限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- [HTML video 元素](https://html.spec.whatwg.org/multipage/media.html#the-video-element)

## 许可

网站程序使用 MIT 许可。个人文章、图片、视频、简历、证书等内容的版权属于各自权利人，MIT 代码许可不自动适用于这些内容。
