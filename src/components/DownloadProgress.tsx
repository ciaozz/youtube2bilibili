"use client";

import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import {
  Download,
  CheckCircle,
  XCircle,
  Clock,
  Zap,
  FileVideo,
  HardDrive,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Image from "next/image";

interface DownloadProgressProps {
  videoId: string;
  title: string;
  thumbnail?: string;
  duration?: string;
  quality?: string;
  status: "pending" | "downloading" | "completed" | "error";
  progress: number;
  speed?: string;
  eta?: string;
  message?: string;
  fileSize?: string;
}

export default function DownloadProgress({
  videoId,
  title,
  thumbnail,
  duration,
  quality,
  status,
  progress,
  speed,
  eta,
  message,
  fileSize,
}: DownloadProgressProps) {
  const getStatusIcon = () => {
    switch (status) {
      case "downloading":
        return <Download className="h-4 w-4 animate-pulse text-blue-500" />;
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case "downloading":
        return "bg-blue-500";
      case "completed":
        return "bg-green-500";
      case "error":
        return "bg-red-500";
      default:
        return "bg-gray-400";
    }
  };

  const getStatusText = () => {
    switch (status) {
      case "pending":
        return "等待下载";
      case "downloading":
        return "下载中";
      case "completed":
        return "下载完成";
      case "error":
        return "下载失败";
      default:
        return "未知状态";
    }
  };

  return (
    <Card className="w-full overflow-hidden hover:shadow-lg transition-shadow">
      <CardContent className="p-0">
        <div className="flex gap-4">
          {/* 视频封面 */}
          <div className="relative w-32 h-24 flex-shrink-0">
            {thumbnail ? (
              <Image
                src={thumbnail}
                alt={title}
                fill
                className="object-cover"
                sizes="128px"
              />
            ) : (
              <div className="w-full h-full bg-muted flex items-center justify-center">
                <FileVideo className="h-8 w-8 text-muted-foreground" />
              </div>
            )}
            {/* 时长标签 */}
            {duration && (
              <div className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1 rounded">
                {duration}
              </div>
            )}
            {/* 画质标签 */}
            {quality && (
              <div className="absolute top-1 left-1 bg-black/80 text-white text-xs px-1 rounded">
                {quality}
              </div>
            )}
          </div>

          {/* 主要内容区域 */}
          <div className="flex-1 p-3 space-y-2">
            {/* 标题和状态 */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-medium line-clamp-1" title={title}>
                  {title}
                </h4>
                <div className="flex items-center gap-2 mt-1">
                  {getStatusIcon()}
                  <span className="text-xs text-muted-foreground">
                    {getStatusText()}
                  </span>
                  {message && message !== getStatusText() && (
                    <span className="text-xs text-muted-foreground">
                      · {message}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* 进度条 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium">
                  {progress.toFixed(1)}%
                </span>
                {fileSize && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <HardDrive className="h-3 w-3" />
                    {fileSize}
                  </span>
                )}
              </div>
              <Progress
                value={progress}
                className="h-2"
                indicatorClassName={getStatusColor()}
              />

              {/* 下载速度和剩余时间 */}
              {status === "downloading" && (
                <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
                  <div className="flex items-center gap-3">
                    {speed && (
                      <span className="flex items-center gap-1">
                        <Zap className="h-3 w-3 text-yellow-500" />
                        {speed}
                      </span>
                    )}
                    {eta && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-blue-500" />
                        剩余 {eta}
                      </span>
                    )}
                  </div>
                  {/* 实时进度百分比 */}
                  <span className="font-mono">
                    {Math.round(progress * 10) / 10}%
                  </span>
                </div>
              )}

              {/* 完成状态的额外信息 */}
              {status === "completed" && fileSize && (
                <div className="flex items-center justify-between text-xs text-green-600 mt-1">
                  <span>✓ 下载成功</span>
                  <span>文件大小: {fileSize}</span>
                </div>
              )}

              {/* 错误状态的信息 */}
              {status === "error" && message && (
                <div className="text-xs text-red-600 mt-1">✗ {message}</div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
