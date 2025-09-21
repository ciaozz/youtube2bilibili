import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";
import { ProxyConfig } from "@/lib/types";

const execAsync = promisify(exec);

// 创建代理URL
function createProxyUrl(proxyConfig: ProxyConfig): string | null {
  if (!proxyConfig.enabled) {
    return null;
  }

  const protocol = proxyConfig.type === "socks5" ? "socks5" : "http";
  if (proxyConfig.username && proxyConfig.password) {
    return `${protocol}://${proxyConfig.username}:${proxyConfig.password}@${proxyConfig.host}:${proxyConfig.port}`;
  }
  return `${protocol}://${proxyConfig.host}:${proxyConfig.port}`;
}

// 画质选项映射 - 优化以确保下载正确的画质
function getQualityFormat(quality: string): string {
  switch (quality) {
    case "2160p":
      // 4K: 优先选择2160p，如果没有则选择最佳画质
      return "bestvideo[height=2160]+bestaudio/bestvideo[height<=2160]+bestaudio/best";
    case "1440p":
      // 2K: 优先选择1440p
      return "bestvideo[height=1440]+bestaudio/bestvideo[height<=1440]+bestaudio/best";
    case "1080p":
      // 1080p: 优先选择正好1080p的视频，然后是<=1080p的最佳视频
      return "bestvideo[height=1080]+bestaudio/bestvideo[height<=1080]+bestaudio/best[height<=1080]/best";
    case "720p":
      // 720p: 优先选择正好720p的视频
      return "bestvideo[height=720]+bestaudio/bestvideo[height<=720]+bestaudio/best[height<=720]/best";
    case "480p":
      // 480p
      return "bestvideo[height=480]+bestaudio/bestvideo[height<=480]+bestaudio/best[height<=480]/best";
    case "360p":
      // 360p
      return "bestvideo[height=360]+bestaudio/bestvideo[height<=360]+bestaudio/best[height<=360]/best";
    case "audio":
      // 仅音频：选择最佳音频
      return "bestaudio[ext=m4a]/bestaudio/best";
    case "best":
    default:
      // 最佳画质：选择可用的最高画质
      return "bestvideo+bestaudio/best";
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { videoId, proxyConfig, quality = "best" } = body;

    console.log(`下载请求 - 视频ID: ${videoId}, 画质: ${quality}`);

    if (!videoId) {
      return NextResponse.json({ error: "请提供视频ID" }, { status: 400 });
    }

    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;

    // 创建下载目录
    const downloadsDir = path.join(process.cwd(), "downloads");
    if (!fs.existsSync(downloadsDir)) {
      fs.mkdirSync(downloadsDir, { recursive: true });
    }

    // 使用 yt-dlp 获取视频信息
    console.log("获取视频信息...");

    // 构建基础命令
    let infoCommand = `/Users/zz/Library/Python/3.9/bin/yt-dlp`;

    // 添加代理（如果配置了）
    const proxyUrl = proxyConfig ? createProxyUrl(proxyConfig) : null;
    if (proxyUrl) {
      infoCommand += ` --proxy "${proxyUrl}"`;
      console.log(`使用代理: ${proxyUrl}`);
    } else {
      console.log("未配置代理，直接连接（可能需要代理才能访问YouTube）");
    }

    // 添加其他选项和反检测措施
    infoCommand += ` --no-check-certificate`;
    infoCommand += ` --geo-bypass`;
    // 添加更多反检测选项
    infoCommand += ` --extractor-args "youtube:player_client=android"`; // 使用Android客户端
    infoCommand += ` --user-agent "Mozilla/5.0 (Linux; Android 10; SM-G981B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/80.0.3987.162 Mobile Safari/537.36"`;
    infoCommand += ` --dump-json`;
    infoCommand += ` "${videoUrl}"`;

    console.log("执行命令:", infoCommand);

    let videoInfo;
    try {
      const { stdout: infoStdout, stderr: infoStderr } = await execAsync(
        infoCommand,
        {
          timeout: 30000, // 30秒超时
          env: {
            ...process.env,
            PYTHONWARNINGS: "ignore", // 忽略Python警告
          },
        }
      );

      if (
        infoStderr &&
        !infoStderr.includes("WARNING") &&
        !infoStderr.includes("NotOpenSSLWarning") &&
        !infoStderr.includes("Deprecated")
      ) {
        console.error("yt-dlp 输出:", infoStderr);
      }

      videoInfo = JSON.parse(infoStdout);
    } catch (error: any) {
      console.error("获取视频信息失败:", error);

      // 提供更详细的错误信息
      let errorMessage = "无法获取视频信息";

      if (
        error.message?.includes("ETIMEDOUT") ||
        error.message?.includes("timeout")
      ) {
        errorMessage = "连接超时，请检查网络或配置代理";
      } else if (
        error.message?.includes("403") ||
        error.message?.includes("429") ||
        error.message?.includes("Sign in to confirm")
      ) {
        errorMessage = "YouTube 检测到自动化访问，请稍后重试或更换视频";
      } else if (error.message?.includes("not found")) {
        errorMessage = "yt-dlp 未正确安装，请运行 pip3 install yt-dlp";
      } else if (!proxyConfig || !proxyConfig.enabled) {
        errorMessage =
          "无法访问 YouTube，请在设置中配置代理（如 HTTP 端口 7890）";
      } else {
        errorMessage = `获取失败: ${
          error.message || "未知错误"
        }\n提示：请检查代理是否正常工作`;
      }

      throw new Error(errorMessage);
    }

    // 清理文件名中的特殊字符
    const safeTitle = videoInfo.title
      .replace(/[^\w\s\u4e00-\u9fa5]/gi, "")
      .trim();
    const extension = quality === "audio" ? "m4a" : "mp4";
    const fileName = `${safeTitle}_${videoId}_${quality}.${extension}`;
    const outputPath = path.join(downloadsDir, fileName);

    // 检查文件是否已存在
    if (fs.existsSync(outputPath)) {
      return NextResponse.json({
        status: "completed",
        message: "视频已存在",
        filePath: outputPath,
        fileName: fileName,
        videoInfo: {
          title: videoInfo.title,
          author: videoInfo.uploader,
          lengthSeconds: videoInfo.duration,
          viewCount: videoInfo.view_count,
        },
      });
    }

    // 构建下载命令
    console.log("开始下载视频...");
    let downloadCommand = `/Users/zz/Library/Python/3.9/bin/yt-dlp`;

    // 添加代理
    if (proxyUrl) {
      downloadCommand += ` --proxy "${proxyUrl}"`;
    }

    // 设置输出格式和质量
    const qualityFormat = getQualityFormat(quality);
    console.log(`请求的画质: ${quality}`);
    console.log(`使用画质格式: ${qualityFormat}`);
    downloadCommand += ` -f "${qualityFormat}"`;

    // 设置输出文件
    downloadCommand += ` -o "${outputPath}"`;

    // 其他选项和反检测措施
    downloadCommand += ` --merge-output-format mp4`; // 确保合并为MP4格式
    downloadCommand += ` --no-playlist`;
    downloadCommand += ` --no-warnings`;
    downloadCommand += ` --no-check-certificate`;
    downloadCommand += ` --geo-bypass`;
    // 使用TV客户端获取更高质量视频
    downloadCommand += ` --extractor-args "youtube:player_client=tv"`;
    downloadCommand += ` --user-agent "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"`;

    // 添加进度输出
    downloadCommand += ` --progress`;

    // 添加URL
    downloadCommand += ` "${videoUrl}"`;

    console.log("执行命令:", downloadCommand);

    // 执行下载
    const { stdout, stderr } = await execAsync(downloadCommand, {
      maxBuffer: 1024 * 1024 * 10, // 10MB buffer
      timeout: 600000, // 10分钟超时
      env: {
        ...process.env,
        PYTHONWARNINGS: "ignore", // 忽略Python警告
      },
    });

    // 检查是否有真正的错误（忽略警告）
    const ignorablePatterns = [
      "WARNING",
      "[download]",
      "NotOpenSSLWarning",
      "Deprecated Feature",
      "urllib3",
      "Python version",
      "100%", // 下载完成标志
    ];

    const hasRealError =
      stderr &&
      !ignorablePatterns.some((pattern) => stderr.includes(pattern)) &&
      stderr.trim().length > 0;

    if (hasRealError) {
      console.error("下载可能出错:", stderr);
      // 不抛出错误，继续检查文件是否存在
    }

    // 确认文件已下载
    let finalPath = outputPath;
    let finalFileName = fileName;

    if (!fs.existsSync(outputPath)) {
      console.log("预期路径不存在，查找实际文件...");

      // 尝试查找其他可能的文件名
      const files = fs.readdirSync(downloadsDir);
      const downloadedFile = files.find(
        (f) => f.includes(videoId) && f.endsWith(".mp4")
      );

      if (downloadedFile) {
        finalPath = path.join(downloadsDir, downloadedFile);
        finalFileName = downloadedFile;
        console.log("找到下载的文件:", finalPath);
      } else {
        throw new Error("下载失败：找不到视频文件");
      }
    }

    // 获取文件大小以确认下载成功
    const stats = fs.statSync(finalPath);
    const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`文件大小: ${fileSizeMB} MB`);

    return NextResponse.json({
      status: "completed",
      message: `下载完成 (${fileSizeMB} MB)`,
      filePath: finalPath,
      fileName: finalFileName,
      videoInfo: {
        title: videoInfo.title,
        author: videoInfo.uploader || videoInfo.channel,
        lengthSeconds: videoInfo.duration,
        viewCount: videoInfo.view_count,
      },
    });
  } catch (error: any) {
    console.error("下载视频失败:", error);

    // 返回更友好的错误信息
    let userMessage = error.message;
    if (error.message?.includes("ENOENT")) {
      userMessage = "yt-dlp 未找到，请安装: pip3 install yt-dlp";
    } else if (error.message?.includes("timeout")) {
      userMessage = "下载超时，请检查网络连接";
    } else if (error.message?.includes("Sign in to confirm")) {
      userMessage = "YouTube 检测到自动化访问，请稍后重试或尝试其他视频";
    }

    return NextResponse.json({ error: userMessage }, { status: 500 });
  }
}
