"use client";

import { YouTubeVideo, DownloadProgress } from "@/lib/types";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Check,
  Loader2,
  X,
  Calendar,
  Eye,
  Clock,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface VideoListViewProps {
  videos: YouTubeVideo[];
  selectedVideos: Set<string>;
  onSelectionChange: (selected: Set<string>) => void;
  downloadProgress: Map<string, DownloadProgress>;
  onDownloadSingle?: (videoId: string) => void;
}

export default function VideoListView({
  videos,
  selectedVideos,
  onSelectionChange,
  downloadProgress,
  onDownloadSingle,
}: VideoListViewProps) {
  const toggleVideo = (videoId: string) => {
    const newSelection = new Set(selectedVideos);
    if (newSelection.has(videoId)) {
      newSelection.delete(videoId);
    } else {
      newSelection.add(videoId);
    }
    onSelectionChange(newSelection);
  };

  const toggleAll = () => {
    if (selectedVideos.size === videos.length) {
      onSelectionChange(new Set());
    } else {
      onSelectionChange(new Set(videos.map((v) => v.id)));
    }
  };

  const formatDuration = (duration: string) => {
    const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
    if (!match) return duration;

    const hours = (match[1] || "").replace("H", "");
    const minutes = (match[2] || "").replace("M", "");
    const seconds = (match[3] || "").replace("S", "");

    const parts = [];
    if (hours) parts.push(hours.padStart(2, "0"));
    parts.push((minutes || "0").padStart(2, "0"));
    parts.push((seconds || "0").padStart(2, "0"));

    return parts.join(":");
  };

  const formatViewCount = (count: string) => {
    const num = parseInt(count);
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return count;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return "今天";
    } else if (diffDays === 1) {
      return "昨天";
    } else if (diffDays < 7) {
      return `${diffDays} 天前`;
    } else if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7);
      return `${weeks} 周前`;
    } else if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return `${months} 个月前`;
    } else {
      const years = Math.floor(diffDays / 365);
      return `${years} 年前`;
    }
  };

  const getFullDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="w-full">
      {/* 桌面端表格视图 */}
      <div className="hidden md:block border rounded-lg overflow-hidden">
        <div className="bg-muted/50 border-b">
          <div className="grid grid-cols-[50px_100px_1fr_120px_100px_120px_100px_120px] gap-4 p-4 font-medium text-sm">
            <div className="flex items-center">
              <Checkbox
                checked={selectedVideos.size === videos.length}
                onCheckedChange={toggleAll}
              />
            </div>
            <div>缩略图</div>
            <div>标题</div>
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              发布时间
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              时长
            </div>
            <div className="flex items-center gap-1">
              <Eye className="h-4 w-4" />
              播放量
            </div>
            <div>状态</div>
            <div>操作</div>
          </div>
        </div>

        {/* 表格内容 */}
        <div className="divide-y">
          {videos.map((video) => {
            const progress = downloadProgress.get(video.id);
            const isDownloading = progress?.status === "downloading";
            const isCompleted = progress?.status === "completed";
            const hasError = progress?.status === "error";

            return (
              <div
                key={video.id}
                className="grid grid-cols-[50px_100px_1fr_120px_100px_120px_100px_120px] gap-4 p-4 hover:bg-muted/30 transition-colors"
              >
                {/* 复选框 */}
                <div className="flex items-center">
                  <Checkbox
                    checked={selectedVideos.has(video.id)}
                    onCheckedChange={() => toggleVideo(video.id)}
                  />
                </div>

                {/* 缩略图 */}
                <div className="relative">
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    className="w-full h-14 object-cover rounded"
                  />
                </div>

                {/* 标题和描述 */}
                <div className="min-w-0">
                  <h3
                    className="font-medium line-clamp-1 text-sm mb-1"
                    title={video.title}
                  >
                    {video.title}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {video.channelTitle}
                  </p>
                </div>

                {/* 发布时间 */}
                <div className="flex items-center">
                  <div className="text-sm text-muted-foreground">
                    <div
                      className="cursor-help"
                      title={getFullDate(video.publishedAt)}
                    >
                      {formatDate(video.publishedAt)}
                    </div>
                    <div className="text-xs opacity-70">
                      {new Date(video.publishedAt).toLocaleDateString("zh-CN", {
                        month: "2-digit",
                        day: "2-digit",
                      })}
                    </div>
                  </div>
                </div>

                {/* 时长 */}
                <div className="flex items-center">
                  <span className="text-sm font-mono">
                    {formatDuration(video.duration)}
                  </span>
                </div>

                {/* 播放量 */}
                <div className="flex items-center">
                  <span className="text-sm">
                    {formatViewCount(video.viewCount || "0")}
                  </span>
                </div>

                {/* 下载状态 */}
                <div className="flex items-center">
                  {isCompleted && (
                    <div className="flex items-center text-green-600 text-sm">
                      <Check className="h-4 w-4 mr-1" />
                      已下载
                    </div>
                  )}
                  {isDownloading && (
                    <div className="flex items-center text-blue-600 text-sm">
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                      {progress?.progress
                        ? `${Math.round(progress.progress)}%`
                        : "下载中"}
                    </div>
                  )}
                  {hasError && (
                    <div className="flex items-center text-red-600 text-sm">
                      <X className="h-4 w-4 mr-1" />
                      失败
                    </div>
                  )}
                  {!isCompleted && !isDownloading && !hasError && (
                    <span className="text-sm text-muted-foreground">
                      未下载
                    </span>
                  )}
                </div>

                {/* 操作按钮 */}
                <div className="flex items-center">
                  {onDownloadSingle && (
                    <Button
                      size="sm"
                      variant={isCompleted ? "outline" : "default"}
                      onClick={() => onDownloadSingle(video.id)}
                      disabled={isDownloading}
                    >
                      {isCompleted ? (
                        <>
                          <Check className="h-3 w-3 mr-1" />
                          已下载
                        </>
                      ) : isDownloading ? (
                        <>
                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          下载中
                        </>
                      ) : (
                        <>
                          <Download className="h-3 w-3 mr-1" />
                          下载
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 移动端列表视图 */}
      <div className="md:hidden space-y-2">
        {videos.map((video) => {
          const progress = downloadProgress.get(video.id);
          const isDownloading = progress?.status === "downloading";
          const isCompleted = progress?.status === "completed";
          const hasError = progress?.status === "error";

          return (
            <div
              key={video.id}
              className="border rounded-lg p-3 hover:bg-muted/30"
            >
              <div className="flex gap-3">
                <Checkbox
                  checked={selectedVideos.has(video.id)}
                  onCheckedChange={() => toggleVideo(video.id)}
                  className="mt-1"
                />
                <img
                  src={video.thumbnail}
                  alt={video.title}
                  className="w-24 h-16 object-cover rounded"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-sm line-clamp-2 mb-1">
                    {video.title}
                  </h3>
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span>{video.channelTitle}</span>
                    <span>·</span>
                    <span>{formatDate(video.publishedAt)}</span>
                    <span>·</span>
                    <span>{formatDuration(video.duration)}</span>
                    <span>·</span>
                    <span>{formatViewCount(video.viewCount || "0")} 次</span>
                  </div>
                  <div className="mt-2">
                    {isCompleted && (
                      <span className="text-green-600 text-xs flex items-center">
                        <Check className="h-3 w-3 mr-1" />
                        已下载
                      </span>
                    )}
                    {isDownloading && (
                      <span className="text-blue-600 text-xs flex items-center">
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        下载中
                      </span>
                    )}
                    {hasError && (
                      <span className="text-red-600 text-xs flex items-center">
                        <X className="h-3 w-3 mr-1" />
                        失败
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
