# YouTube to Bilibili 视频搬运工具

一个现代化的工具，用于从 YouTube 下载视频并自动上传到哔哩哔哩（B 站）。支持批量操作、代理配置和扫码登录。

## 功能特点

- 🎥 **YouTube 频道视频获取** - 输入频道 URL 即可获取视频列表
- 📥 **批量视频下载** - 支持选择多个视频同时下载
- 🔄 **代理支持** - 支持 HTTP 和 SOCKS5 代理配置
- 📤 **B 站自动上传** - 扫码登录后自动上传视频
- 💻 **现代化 UI** - 响应式设计，支持移动端访问
- 🌙 **深色模式** - 自动适应系统主题
- 📋 **多视图模式** - 支持卡片视图和列表视图切换
- 🔍 **搜索和筛选** - 支持按标题搜索、按时间/播放量/时长排序
- 📅 **详细时间信息** - 列表视图显示发布时间和具体日期
- ⭐ **快速访问** - 预设热门频道，支持收藏常用频道
- 🎯 **默认频道** - 默认填入 @tsubakimagure/streams

## 安装使用

### 前置要求

- Node.js 18+
- npm 或 yarn
- YouTube Data API 密钥

### 安装步骤

1. 克隆项目

```bash
git clone https://github.com/yourusername/youtube2bilibili.git
cd youtube2bilibili
```

2. 安装依赖

```bash
npm install
```

3. 配置环境变量
   创建 `.env.local` 文件并添加以下内容：

```env
# YouTube API配置
YOUTUBE_API_KEY=your_youtube_api_key_here

# B站API配置（可选）
BILIBILI_COOKIE=your_bilibili_cookie_here

# 代理配置（可选）
PROXY_HOST=127.0.0.1
PROXY_PORT=7890
PROXY_TYPE=http
```

4. 启动开发服务器

```bash
npm run dev
```

5. 打开浏览器访问 `http://localhost:3000`

## 使用指南

### 1. 获取 YouTube 视频

#### 方法一：使用默认频道

- 直接点击"获取视频"（默认：@tsubakimagure/streams）

#### 方法二：快速访问

- 从预设或收藏的频道中选择

#### 方法三：手动输入

1. 在主页输入 YouTube 频道 URL
2. 支持的 URL 格式：
   - `https://www.youtube.com/@username`
   - `https://www.youtube.com/c/channelname`
   - `https://www.youtube.com/channel/UCxxxxxx`
   - `https://www.youtube.com/user/username`
3. 点击"获取视频"按钮

### 2. 下载视频

1. **切换视图模式**（可选）

   - 点击"卡片视图"或"列表视图"按钮切换显示方式
   - 列表视图可以查看更详细的时间信息

2. **搜索和筛选视频**（可选）

   - 使用搜索框快速查找视频
   - 按发布时间、播放量、时长排序
   - 使用高级筛选功能精确定位

3. **选择视频**

   - 从视频列表中勾选要下载的视频
   - 可以使用"全选"快速选择所有视频

4. **开始下载**
   - 点击"下载选中"开始下载
   - 在"下载管理"标签页查看下载进度

### 3. 配置代理（重要）

如果无法直接访问 YouTube，需要配置代理：

1. 切换到"设置"标签页
2. 开启代理开关
3. 选择代理类型：
   - **HTTP 代理**：适用于大多数代理软件的 HTTP 端口
   - **SOCKS5 代理**：适用于代理软件的 SOCKS 端口
4. 输入代理服务器信息：
   - **常见配置**：
     - Clash: HTTP 端口 7890, SOCKS5 端口 7891
     - V2Ray: HTTP 端口 10809, SOCKS5 端口 10808
     - Shadowsocks: SOCKS5 端口 1080
5. 点击"测试代理连接"验证配置
6. 保存设置

**代理测试工具**：

```bash
# 运行代理测试脚本
node test-proxy.js
```

### 4. 上传到 B 站

1. 切换到"B 站上传"标签页
2. 点击"生成登录二维码"
3. 使用 B 站手机 APP 扫描二维码
4. 登录成功后，点击"上传所有已下载视频"

## 技术栈

- **前端框架**: Next.js 15 (App Router)
- **UI 组件**: Radix UI + Tailwind CSS
- **视频下载**: ytdl-core
- **代理支持**: https-proxy-agent, socks-proxy-agent
- **语言**: TypeScript
- **HTTP 客户端**: axios
- **二维码生成**: qrcode

## 项目结构

```
youtube2bilibili/
├── src/
│   ├── app/
│   │   ├── api/          # API路由
│   │   │   ├── youtube/  # YouTube相关API
│   │   │   └── bilibili/ # B站相关API
│   │   ├── page.tsx      # 主页面
│   │   └── layout.tsx    # 布局组件
│   ├── components/       # React组件
│   │   ├── ui/          # UI基础组件
│   │   ├── VideoList.tsx # 视频列表组件
│   │   ├── ProxySettings.tsx # 代理设置组件
│   │   └── BilibiliLogin.tsx # B站登录组件
│   └── lib/             # 工具函数和类型定义
├── downloads/           # 下载的视频文件（自动创建）
└── public/             # 静态资源
```

## API 说明

### YouTube API

- `GET /api/youtube/channel` - 获取频道信息和视频列表
- `POST /api/youtube/download` - 下载指定视频

### Bilibili API

- `GET /api/bilibili/qrcode` - 生成登录二维码
- `POST /api/bilibili/qrcode` - 检查二维码扫描状态
- `POST /api/bilibili/upload` - 上传视频到 B 站

### 代理 API

- `POST /api/proxy/test` - 测试代理连接

## 注意事项

1. **YouTube API 配额限制** - 每日有请求次数限制，请合理使用
2. **视频版权** - 请确保有权转载视频内容
3. **B 站审核** - 上传的视频需要通过 B 站审核才能公开
4. **存储空间** - 下载的视频会保存在本地，请确保有足够的磁盘空间

## 常见问题

### Q: 如何获取 YouTube API 密钥？

A: 访问 [Google Cloud Console](https://console.cloud.google.com/)，创建项目并启用 YouTube Data API v3，然后创建 API 密钥。

### Q: 为什么无法访问 YouTube / 代理不生效？

A: 请按照以下步骤排查：

1. **检查代理软件是否运行**

   - 确保 Clash/V2Ray/Shadowsocks 等代理软件已启动
   - 检查代理软件的系统代理是否开启

2. **验证代理端口**

   - Clash 默认: HTTP(7890), SOCKS5(7891)
   - V2Ray 默认: HTTP(10809), SOCKS5(10808)
   - 查看代理软件的实际端口配置

3. **测试代理连接**

   ```bash
   # 使用测试脚本
   node test-proxy.js
   ```

   或在设置页面点击"测试代理连接"

4. **代理类型选择**

   - 优先使用 HTTP 代理（兼容性更好）
   - 如果 HTTP 不工作，尝试 SOCKS5

5. **防火墙设置**
   - 确保防火墙允许 Node.js 访问网络
   - 检查代理软件的防火墙规则

### Q: B 站登录二维码无法扫描？

A: 确保使用最新版 B 站 APP，二维码有效期为 3 分钟，过期需重新生成。

### Q: 视频上传失败？

A: 检查网络连接、登录状态是否有效，以及视频文件是否完整。

### Q: 下载失败："Cannot read properties" 或 "Could not extract"？

A: 这些错误通常是由于 YouTube 更新导致的。解决方法：

1. **安装/更新 yt-dlp**

   ```bash
   # 安装
   pip3 install yt-dlp
   # 或使用 brew (macOS)
   brew install yt-dlp

   # 更新到最新版
   pip3 install --upgrade yt-dlp
   ```

2. **检查 yt-dlp 路径**

   ```bash
   which yt-dlp
   # 应该输出类似: /usr/local/bin/yt-dlp
   ```

3. **测试 yt-dlp 是否工作**

   ```bash
   yt-dlp --version
   yt-dlp "https://www.youtube.com/watch?v=dQw4w9WgXcQ" --simulate
   ```

4. **如果仍然失败**
   - 清除浏览器缓存
   - 重启应用
   - 检查代理设置

## 开发计划

- [ ] 支持更多视频网站
- [ ] 添加视频编辑功能
- [ ] 支持定时任务
- [ ] 添加视频转码选项
- [ ] 支持批量编辑视频信息

## 贡献指南

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License

## 免责声明

本工具仅供学习交流使用，请遵守相关平台的服务条款和版权规定。使用本工具产生的任何法律责任由使用者自行承担。
