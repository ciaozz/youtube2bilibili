"use client";

import { YouTubeVideo, DownloadProgress } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Download, Check, Loader2, X } from "lucide-react";

interface VideoListProps {
  videos: YouTubeVideo[];
  selectedVideos: Set<string>;
  onSelectionChange: (selected: Set<string>) => void;
  downloadProgress: Map<string, DownloadProgress>;
  onDownloadSingle?: (videoId: string) => void;
}

export default function VideoList({
  videos,
  selectedVideos,
  onSelectionChange,
  downloadProgress,
  onDownloadSingle,
}: VideoListProps) {
  const toggleVideo = (videoId: string) => {
    const newSelection = new Set(selectedVideos);
    if (newSelection.has(videoId)) {
      newSelection.delete(videoId);
    } else {
      newSelection.add(videoId);
    }
    onSelectionChange(newSelection);
  };

  const formatDuration = (duration: string) => {
    // 将ISO 8601格式转换为可读格式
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

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {videos.map((video) => {
        const progress = downloadProgress.get(video.id);
        const isDownloading = progress?.status === "downloading";
        const isCompleted = progress?.status === "completed";
        const hasError = progress?.status === "error";

        return (
          <Card key={video.id} className="overflow-hidden">
            <div className="relative aspect-video">
              <img
                src={video.thumbnail}
                alt={video.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-2 right-2 bg-black bg-opacity-75 text-white px-2 py-1 rounded text-xs">
                {formatDuration(video.duration)}
              </div>
              <div className="absolute top-2 left-2">
                <Checkbox
                  checked={selectedVideos.has(video.id)}
                  onCheckedChange={() => toggleVideo(video.id)}
                  className="bg-white"
                />
              </div>
            </div>
            <CardContent className="p-4">
              <h3 className="font-semibold line-clamp-2 mb-2">{video.title}</h3>
              <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                <span>{video.channelTitle}</span>
                <span>{formatViewCount(video.viewCount || "0")} 次观看</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {isCompleted && (
                    <div className="flex items-center text-green-600 text-sm">
                      <Check className="h-4 w-4 mr-1" />
                      已下载
                    </div>
                  )}
                  {isDownloading && (
                    <div className="flex items-center text-blue-600 text-sm">
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                      下载中 {progress?.progress ? `${progress.progress}%` : ""}
                    </div>
                  )}
                  {hasError && (
                    <div className="flex items-center text-red-600 text-sm">
                      <X className="h-4 w-4 mr-1" />
                      下载失败
                    </div>
                  )}
                </div>
                {/* 快速下载按钮 */}
                {onDownloadSingle && (
                  <Button
                    size="sm"
                    variant={isCompleted ? "outline" : "default"}
                    onClick={() => onDownloadSingle(video.id)}
                    disabled={isDownloading}
                    className="ml-auto"
                  >
                    {isCompleted ? (
                      <>
                        <Check className="h-4 w-4 mr-1" />
                        已下载
                      </>
                    ) : isDownloading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        {progress?.progress
                          ? `${Math.round(progress.progress)}%`
                          : "下载中"}
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-1" />
                        下载
                      </>
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
