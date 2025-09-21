import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { HttpsProxyAgent } from "https-proxy-agent";
import { SocksProxyAgent } from "socks-proxy-agent";
import fs from "fs";
import path from "path";
import { ProxyConfig } from "@/lib/types";

// 创建代理URL
function createProxyUrl(proxyConfig: ProxyConfig): string | null {
  if (!proxyConfig.enabled) return null;

  let proxyUrl;
  if (proxyConfig.type === "socks5") {
    proxyUrl =
      proxyConfig.username && proxyConfig.password
        ? `socks5://${proxyConfig.username}:${proxyConfig.password}@${proxyConfig.host}:${proxyConfig.port}`
        : `socks5://${proxyConfig.host}:${proxyConfig.port}`;
  } else {
    proxyUrl =
      proxyConfig.username && proxyConfig.password
        ? `http://${proxyConfig.username}:${proxyConfig.password}@${proxyConfig.host}:${proxyConfig.port}`
        : `http://${proxyConfig.host}:${proxyConfig.port}`;
  }
  return proxyUrl;
}

// 解析画质选项 - 优化以确保下载正确的画质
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
  const encoder = new TextEncoder();
  const body = await request.json();
  const { videoId, proxyConfig, quality = "best" } = body;

  // 创建 SSE 响应流
  const stream = new ReadableStream({
    async start(controller) {
      try {
        if (!videoId) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ error: "请提供视频ID" })}\n\n`
            )
          );
          controller.close();
          return;
        }

        const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
        const downloadsDir = path.join(process.cwd(), "downloads");

        if (!fs.existsSync(downloadsDir)) {
          fs.mkdirSync(downloadsDir, { recursive: true });
        }

        // 发送开始消息
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              status: "starting",
              message: "正在获取视频信息...",
              progress: 0,
            })}\n\n`
          )
        );

        // 获取视频信息
        let infoCommand = `PYTHONWARNINGS=ignore /Users/zz/Library/Python/3.9/bin/yt-dlp`;
        const proxyUrl = proxyConfig ? createProxyUrl(proxyConfig) : null;

        if (proxyUrl) {
          infoCommand += ` --proxy "${proxyUrl}"`;
        }

        infoCommand += ` --no-check-certificate`;
        infoCommand += ` --geo-bypass`;
        infoCommand += ` --extractor-args "youtube:player_client=android"`;
        infoCommand += ` --user-agent "Mozilla/5.0 (Linux; Android 10; SM-G981B) AppleWebKit/537.36"`;
        infoCommand += ` --dump-json`;
        infoCommand += ` "${videoUrl}"`;

        const infoProcess = exec(infoCommand);
        let videoInfo: any;

        await new Promise((resolve, reject) => {
          let stdout = "";
          let stderr = "";

          infoProcess.stdout?.on("data", (data) => {
            stdout += data;
          });

          infoProcess.stderr?.on("data", (data) => {
            stderr += data;
          });

          infoProcess.on("close", (code) => {
            if (code === 0) {
              try {
                videoInfo = JSON.parse(stdout);
                resolve(videoInfo);
              } catch (error) {
                reject(new Error("无法解析视频信息"));
              }
            } else {
              reject(new Error("获取视频信息失败"));
            }
          });
        });

        // 准备文件名
        const safeTitle = videoInfo.title
          .replace(/[^\w\s\u4e00-\u9fa5]/gi, "")
          .trim();
        const extension = quality === "audio" ? "m4a" : "mp4";
        const fileName = `${safeTitle}_${videoId}_${quality}.${extension}`;
        const outputPath = path.join(downloadsDir, fileName);

        // 检查文件是否已存在
        if (fs.existsSync(outputPath)) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                status: "completed",
                message: "视频已存在",
                progress: 100,
                filePath: outputPath,
                fileName: fileName,
              })}\n\n`
            )
          );
          controller.close();
          return;
        }

        // 发送准备下载消息
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              status: "preparing",
              message: `准备下载: ${videoInfo.title}`,
              progress: 0,
              videoInfo: {
                title: videoInfo.title,
                duration: videoInfo.duration,
                quality: quality,
              },
            })}\n\n`
          )
        );

        // 构建下载命令
        let downloadCommand = `PYTHONWARNINGS=ignore /Users/zz/Library/Python/3.9/bin/yt-dlp`;

        if (proxyUrl) {
          downloadCommand += ` --proxy "${proxyUrl}"`;
        }

        // 设置画质
        const qualityFormat = getQualityFormat(quality);
        console.log(`下载画质: ${quality}, 格式: ${qualityFormat}`);
        downloadCommand += ` -f "${qualityFormat}"`;
        downloadCommand += ` -o "${outputPath}"`;
        downloadCommand += ` --merge-output-format mp4`; // 确保合并为MP4格式
        downloadCommand += ` --no-playlist`;
        downloadCommand += ` --no-warnings`;
        downloadCommand += ` --no-check-certificate`;
        downloadCommand += ` --geo-bypass`;
        downloadCommand += ` --extractor-args "youtube:player_client=tv"`; // 使用TV客户端获取更高质量
        downloadCommand += ` --user-agent "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"`;
        downloadCommand += ` --newline`; // 每行输出进度
        downloadCommand += ` --progress`;
        downloadCommand += ` "${videoUrl}"`;

        // 执行下载并监控进度
        const downloadProcess = exec(downloadCommand);

        downloadProcess.stdout?.on("data", (data: string) => {
          const output = data.toString();

          // 解析进度信息
          const progressMatch = output.match(/\[download\]\s+(\d+\.?\d*)%/);
          const speedMatch = output.match(/at\s+([\d.]+\w+\/s)/);
          const etaMatch = output.match(/ETA\s+([\d:]+)/);

          if (progressMatch) {
            const progress = parseFloat(progressMatch[1]);
            const speed = speedMatch ? speedMatch[1] : "";
            const eta = etaMatch ? etaMatch[1] : "";

            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  status: "downloading",
                  message: `下载中...`,
                  progress: progress,
                  speed: speed,
                  eta: eta,
                })}\n\n`
              )
            );
          }
        });

        downloadProcess.stderr?.on("data", (data: string) => {
          const output = data.toString();

          // yt-dlp 的进度信息可能在 stderr 中
          const progressMatch = output.match(/\[download\]\s+(\d+\.?\d*)%/);
          const speedMatch = output.match(/at\s+([\d.]+\w+\/s)/);
          const etaMatch = output.match(/ETA\s+([\d:]+)/);

          if (progressMatch) {
            const progress = parseFloat(progressMatch[1]);
            const speed = speedMatch ? speedMatch[1] : "";
            const eta = etaMatch ? etaMatch[1] : "";

            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  status: "downloading",
                  message: `下载中...`,
                  progress: progress,
                  speed: speed,
                  eta: eta,
                })}\n\n`
              )
            );
          }
        });

        // 等待下载完成
        await new Promise((resolve, reject) => {
          downloadProcess.on("close", (code) => {
            if (code === 0) {
              resolve(true);
            } else {
              // 即使退出码不为0，也检查文件是否存在
              const files = fs.readdirSync(downloadsDir);
              const downloadedFile = files.find(
                (f) =>
                  f.includes(videoId) &&
                  (f.endsWith(".mp4") || f.endsWith(".m4a"))
              );

              if (downloadedFile) {
                resolve(true);
              } else {
                reject(new Error("下载失败"));
              }
            }
          });

          downloadProcess.on("error", (error) => {
            reject(error);
          });
        });

        // 确认文件并获取大小
        let finalPath = outputPath;
        let finalFileName = fileName;

        if (!fs.existsSync(outputPath)) {
          const files = fs.readdirSync(downloadsDir);
          const expectedExt = quality === "audio" ? ".m4a" : ".mp4";
          const downloadedFile = files.find(
            (f) =>
              f.includes(videoId) && (f.endsWith(".mp4") || f.endsWith(".m4a"))
          );

          if (downloadedFile) {
            finalPath = path.join(downloadsDir, downloadedFile);
            finalFileName = downloadedFile;
          }
        }

        if (fs.existsSync(finalPath)) {
          const stats = fs.statSync(finalPath);
          const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);

          // 发送完成消息
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                status: "completed",
                message: `下载完成 (${fileSizeMB} MB)`,
                progress: 100,
                filePath: finalPath,
                fileName: finalFileName,
                fileSize: fileSizeMB,
              })}\n\n`
            )
          );
        } else {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                status: "error",
                message: "下载失败：文件未找到",
                progress: 0,
              })}\n\n`
            )
          );
        }
      } catch (error: any) {
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              status: "error",
              message: error.message || "下载失败",
              progress: 0,
            })}\n\n`
          )
        );
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
