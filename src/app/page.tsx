"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Youtube,
  Download,
  Upload,
  Settings,
  Loader2,
  Check,
  X,
  LayoutGrid,
  List,
} from "lucide-react";
import { YouTubeVideo, ProxyConfig, DownloadProgress } from "@/lib/types";
import VideoList from "@/components/VideoList";
import VideoListView from "@/components/VideoListView";
import VideoFilters from "@/components/VideoFilters";
import ChannelQuickAccess from "@/components/ChannelQuickAccess";
import ProxySettings from "@/components/ProxySettings";
import BilibiliLogin from "@/components/BilibiliLogin";
import QualitySelector from "@/components/QualitySelector";
import DownloadProgressCard from "@/components/DownloadProgress";
import { toast } from "sonner";
import { Toaster } from "sonner";

export default function Home() {
  const [channelUrl, setChannelUrl] = useState(
    "https://www.youtube.com/@tsubakimagure/streams"
  );
  const [loading, setLoading] = useState(false);
  const [channelInfo, setChannelInfo] = useState<any>(null);
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [selectedVideos, setSelectedVideos] = useState<Set<string>>(new Set());
  const [downloadProgress, setDownloadProgress] = useState<
    Map<string, DownloadProgress>
  >(new Map());
  const [proxyConfig, setProxyConfig] = useState<ProxyConfig>({
    enabled: false,
    type: "http",
    host: "127.0.0.1",
    port: 7890,
  });
  const [downloadQuality, setDownloadQuality] = useState<string>("best");
  const [bilibiliCookies, setBilibiliCookies] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [filteredVideos, setFilteredVideos] = useState<YouTubeVideo[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [filterBy, setFilterBy] = useState("");

  // 从localStorage加载配置
  useEffect(() => {
    const savedProxy = localStorage.getItem("proxyConfig");
    if (savedProxy) {
      setProxyConfig(JSON.parse(savedProxy));
    }
    const savedCookies = localStorage.getItem("bilibiliCookies");
    if (savedCookies) {
      setBilibiliCookies(savedCookies);
      setIsLoggedIn(true);
    }
    const savedViewMode = localStorage.getItem("viewMode");
    if (savedViewMode === "list" || savedViewMode === "grid") {
      setViewMode(savedViewMode);
    }
    const savedQuality = localStorage.getItem("downloadQuality");
    if (savedQuality) {
      setDownloadQuality(savedQuality);
    }
  }, []);

  // 搜索和筛选逻辑
  useEffect(() => {
    let result = [...videos];

    // 搜索筛选
    if (searchTerm) {
      result = result.filter(
        (video) =>
          video.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          video.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // 状态筛选
    if (filterBy.startsWith("status:")) {
      const status = filterBy.split(":")[1];
      if (status === "downloaded") {
        result = result.filter(
          (v) => downloadProgress.get(v.id)?.status === "completed"
        );
      } else if (status === "not-downloaded") {
        result = result.filter((v) => !downloadProgress.has(v.id));
      } else if (status === "downloading") {
        result = result.filter(
          (v) => downloadProgress.get(v.id)?.status === "downloading"
        );
      } else if (status === "failed") {
        result = result.filter(
          (v) => downloadProgress.get(v.id)?.status === "error"
        );
      }
    }

    // 时长筛选
    if (filterBy.startsWith("duration:")) {
      const duration = filterBy.split(":")[1];
      result = result.filter((video) => {
        const match = video.duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
        if (!match) return true;
        const hours = parseInt((match[1] || "0").replace("H", "")) || 0;
        const minutes = parseInt((match[2] || "0").replace("M", "")) || 0;
        const totalMinutes = hours * 60 + minutes;

        if (duration === "short") return totalMinutes < 4;
        if (duration === "medium")
          return totalMinutes >= 4 && totalMinutes <= 20;
        if (duration === "long") return totalMinutes > 20;
        return true;
      });
    }

    // 发布时间筛选
    if (filterBy.startsWith("time:")) {
      const time = filterBy.split(":")[1];
      const now = new Date();
      result = result.filter((video) => {
        const publishDate = new Date(video.publishedAt);
        const diffDays = Math.floor(
          (now.getTime() - publishDate.getTime()) / (1000 * 60 * 60 * 24)
        );

        if (time === "today") return diffDays === 0;
        if (time === "week") return diffDays <= 7;
        if (time === "month") return diffDays <= 30;
        if (time === "year") return diffDays <= 365;
        return true;
      });
    }

    // 排序
    result.sort((a, b) => {
      switch (sortBy) {
        case "date":
          return (
            new Date(b.publishedAt).getTime() -
            new Date(a.publishedAt).getTime()
          );
        case "date-asc":
          return (
            new Date(a.publishedAt).getTime() -
            new Date(b.publishedAt).getTime()
          );
        case "views":
          return parseInt(b.viewCount || "0") - parseInt(a.viewCount || "0");
        case "views-asc":
          return parseInt(a.viewCount || "0") - parseInt(b.viewCount || "0");
        case "duration":
          return (
            getDurationInSeconds(b.duration) - getDurationInSeconds(a.duration)
          );
        case "duration-asc":
          return (
            getDurationInSeconds(a.duration) - getDurationInSeconds(b.duration)
          );
        case "title":
          return a.title.localeCompare(b.title);
        case "title-desc":
          return b.title.localeCompare(a.title);
        default:
          return 0;
      }
    });

    setFilteredVideos(result);
  }, [videos, searchTerm, sortBy, filterBy, downloadProgress]);

  // 辅助函数：获取视频时长（秒）
  const getDurationInSeconds = (duration: string): number => {
    const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
    if (!match) return 0;
    const hours = parseInt((match[1] || "0").replace("H", "")) || 0;
    const minutes = parseInt((match[2] || "0").replace("M", "")) || 0;
    const seconds = parseInt((match[3] || "0").replace("S", "")) || 0;
    return hours * 3600 + minutes * 60 + seconds;
  };

  // 获取YouTube频道信息
  const fetchChannelInfo = async () => {
    if (!channelUrl) {
      toast.error("请输入YouTube频道URL");
      return;
    }

    setLoading(true);
    try {
      // 构建URL参数
      const params = new URLSearchParams();
      params.append("channelUrl", channelUrl);

      // 如果启用了代理，传递代理配置
      if (proxyConfig.enabled) {
        params.append(
          "proxyConfig",
          encodeURIComponent(JSON.stringify(proxyConfig))
        );
      }

      const response = await fetch(`/api/youtube/channel?${params.toString()}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "获取频道信息失败");
      }

      setChannelInfo(data.channel);
      setVideos(data.videos);
      setFilteredVideos(data.videos);
      toast.success("成功获取频道信息");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  // 下载单个视频
  const downloadSingleVideo = async (videoId: string) => {
    const video = videos.find((v) => v.id === videoId);
    if (!video) {
      toast.error("视频不存在");
      return;
    }

    // 检查是否已在下载中
    const currentProgress = downloadProgress.get(videoId);
    if (currentProgress?.status === "downloading") {
      toast.info("该视频正在下载中");
      return;
    }

    // 设置初始状态
    setDownloadProgress((prev) =>
      new Map(prev).set(videoId, {
        videoId,
        progress: 0,
        status: "pending",
      })
    );

    try {
      // 使用 fetch 发送 POST 请求，然后读取 SSE 流
      const response = await fetch("/api/youtube/download-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoId,
          proxyConfig: proxyConfig.enabled ? proxyConfig : null,
          quality: downloadQuality,
        }),
      });

      if (!response.ok) {
        throw new Error("无法启动下载");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error("无法读取响应流");
      }

      // 读取 SSE 流
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value);
        const lines = text.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));

              // 更新进度
              setDownloadProgress((prev) => {
                const newMap = new Map(prev);
                const currentProgress = newMap.get(videoId) || {
                  videoId,
                  progress: 0,
                  status: "pending",
                };

                newMap.set(videoId, {
                  ...currentProgress,
                  progress: data.progress || currentProgress.progress,
                  status: data.status || currentProgress.status,
                  speed: data.speed,
                  eta: data.eta,
                  message: data.message,
                  fileSize: data.fileSize,
                });

                return newMap;
              });

              // 处理完成或错误状态
              if (data.status === "completed") {
                toast.success(`下载完成: ${video.title}`);
              } else if (data.status === "error") {
                toast.error(`下载失败: ${data.message || "未知错误"}`);
              }
            } catch (e) {
              console.error("解析 SSE 数据失败:", e);
            }
          }
        }
      }
    } catch (error) {
      setDownloadProgress((prev) =>
        new Map(prev).set(videoId, {
          videoId,
          progress: 0,
          status: "error",
          error: (error as Error).message,
        })
      );
      toast.error(`下载失败: ${(error as Error).message}`);
    }
  };

  // 下载选中的视频（使用 SSE 实时进度）
  const downloadVideos = async () => {
    const videosToDownload = Array.from(selectedVideos);
    if (videosToDownload.length === 0) {
      toast.error("请选择要下载的视频");
      return;
    }

    for (const videoId of videosToDownload) {
      const video = videos.find((v) => v.id === videoId);
      if (!video) continue;

      // 设置初始状态
      setDownloadProgress((prev) =>
        new Map(prev).set(videoId, {
          videoId,
          progress: 0,
          status: "pending",
        })
      );

      try {
        // 使用 fetch 发送 POST 请求，然后读取 SSE 流
        const response = await fetch("/api/youtube/download-progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            videoId,
            proxyConfig: proxyConfig.enabled ? proxyConfig : null,
            quality: downloadQuality,
          }),
        });

        if (!response.ok) {
          throw new Error("无法启动下载");
        }

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();

        if (!reader) {
          throw new Error("无法读取响应流");
        }

        // 读取 SSE 流
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const text = decoder.decode(value);
          const lines = text.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));

                // 更新进度
                setDownloadProgress((prev) => {
                  const newMap = new Map(prev);
                  const currentProgress = newMap.get(videoId) || {
                    videoId,
                    progress: 0,
                    status: "pending",
                  };

                  newMap.set(videoId, {
                    ...currentProgress,
                    progress: data.progress || currentProgress.progress,
                    status: data.status || currentProgress.status,
                    speed: data.speed,
                    eta: data.eta,
                    message: data.message,
                    fileSize: data.fileSize,
                  });

                  return newMap;
                });

                // 处理完成或错误状态
                if (data.status === "completed") {
                  toast.success(`下载完成: ${video.title}`);
                } else if (data.status === "error") {
                  toast.error(`下载失败: ${data.message || "未知错误"}`);
                }
              } catch (e) {
                console.error("解析 SSE 数据失败:", e);
              }
            }
          }
        }
      } catch (error) {
        setDownloadProgress((prev) =>
          new Map(prev).set(videoId, {
            videoId,
            progress: 0,
            status: "error",
            error: (error as Error).message,
          })
        );
        toast.error(`下载失败: ${(error as Error).message}`);
      }
    }
  };

  // 上传到B站
  const uploadToBilibili = async () => {
    if (!isLoggedIn) {
      toast.error("请先登录B站");
      return;
    }

    const completedDownloads = Array.from(downloadProgress.entries()).filter(
      ([_, progress]) => progress.status === "completed"
    );

    if (completedDownloads.length === 0) {
      toast.error("没有已下载的视频");
      return;
    }

    for (const [videoId, _] of completedDownloads) {
      const video = videos.find((v) => v.id === videoId);
      if (!video) continue;

      try {
        const response = await fetch("/api/bilibili/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            videoPath: `downloads/${video.title.replace(
              /[^\w\s]/gi,
              ""
            )}_${videoId}.mp4`,
            title: video.title,
            description: video.description || "转载自YouTube",
            tags: ["YouTube", "转载", video.channelTitle],
            category: 21, // 日常分区
            cookies: bilibiliCookies,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "上传失败");
        }

        toast.success(`视频 ${video.title} 上传成功`);
      } catch (error) {
        toast.error(`上传失败: ${(error as Error).message}`);
      }
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Toaster position="top-center" />

      {/* 头部 */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Youtube className="h-8 w-8 text-red-600" />
              <span className="text-2xl font-bold">YouTube to Bilibili</span>
            </div>
            <div className="flex items-center space-x-4">
              {isLoggedIn ? (
                <div className="flex items-center space-x-2">
                  <Check className="h-4 w-4 text-green-600" />
                  <span className="text-sm">B站已登录</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <X className="h-4 w-4 text-red-600" />
                  <span className="text-sm">B站未登录</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* 主内容 */}
      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="youtube" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="youtube">
              <Youtube className="h-4 w-4 mr-2" />
              YouTube频道
            </TabsTrigger>
            <TabsTrigger value="download">
              <Download className="h-4 w-4 mr-2" />
              下载管理
            </TabsTrigger>
            <TabsTrigger value="upload">
              <Upload className="h-4 w-4 mr-2" />
              B站上传
            </TabsTrigger>
            <TabsTrigger value="settings">
              <Settings className="h-4 w-4 mr-2" />
              设置
            </TabsTrigger>
          </TabsList>

          {/* YouTube频道标签页 */}
          <TabsContent value="youtube" className="space-y-4">
            {/* 快速访问 */}
            <ChannelQuickAccess
              onChannelSelect={(url) => {
                setChannelUrl(url);
                // 自动获取频道信息
                setTimeout(() => {
                  const button = document.querySelector(
                    "[data-fetch-button]"
                  ) as HTMLButtonElement;
                  if (button) button.click();
                }, 100);
              }}
              currentUrl={channelUrl}
            />

            <Card>
              <CardHeader>
                <CardTitle>获取YouTube频道视频</CardTitle>
                <CardDescription>
                  输入YouTube频道URL，支持多种格式（如 @username,
                  /c/channelname, /channel/id）
                  <br />
                  <span className="text-xs text-muted-foreground/70">
                    默认频道: @tsubakimagure/streams
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex space-x-2">
                  <Input
                    placeholder="https://www.youtube.com/@username"
                    value={channelUrl}
                    onChange={(e) => setChannelUrl(e.target.value)}
                    disabled={loading}
                  />
                  <Button
                    onClick={fetchChannelInfo}
                    disabled={loading}
                    data-fetch-button
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        加载中
                      </>
                    ) : (
                      "获取视频"
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* 频道信息 */}
            {channelInfo && (
              <Card>
                <CardHeader>
                  <div className="flex items-start space-x-4">
                    <img
                      src={channelInfo.thumbnail}
                      alt={channelInfo.title}
                      className="w-20 h-20 rounded-full"
                    />
                    <div className="flex-1">
                      <CardTitle>{channelInfo.title}</CardTitle>
                      <CardDescription className="mt-2">
                        {channelInfo.subscriberCount} 订阅者 ·{" "}
                        {channelInfo.videoCount} 个视频
                      </CardDescription>
                      <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                        {channelInfo.description}
                      </p>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            )}

            {/* 视频列表 */}
            {videos.length > 0 && (
              <>
                {/* 筛选和搜索 */}
                <VideoFilters
                  onSearchChange={setSearchTerm}
                  onSortChange={setSortBy}
                  onFilterChange={setFilterBy}
                  totalVideos={videos.length}
                  filteredVideos={filteredVideos.length}
                />

                {/* 视图切换按钮和画质选择 */}
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">
                    视频列表 ({filteredVideos.length} 个)
                  </h3>
                  <div className="flex gap-4 items-center">
                    {/* 画质选择器 */}
                    <div className="w-48">
                      <QualitySelector
                        quality={downloadQuality}
                        onQualityChange={setDownloadQuality}
                      />
                    </div>
                    {/* 视图切换 */}
                    <div className="flex gap-2">
                      <Button
                        variant={viewMode === "grid" ? "default" : "outline"}
                        size="sm"
                        onClick={() => {
                          setViewMode("grid");
                          localStorage.setItem("viewMode", "grid");
                        }}
                      >
                        <LayoutGrid className="h-4 w-4 mr-2" />
                        卡片视图
                      </Button>
                      <Button
                        variant={viewMode === "list" ? "default" : "outline"}
                        size="sm"
                        onClick={() => {
                          setViewMode("list");
                          localStorage.setItem("viewMode", "list");
                        }}
                      >
                        <List className="h-4 w-4 mr-2" />
                        列表视图
                      </Button>
                    </div>
                  </div>
                </div>

                {/* 根据视图模式显示不同组件 */}
                {filteredVideos.length > 0 ? (
                  viewMode === "grid" ? (
                    <VideoList
                      videos={filteredVideos}
                      selectedVideos={selectedVideos}
                      onSelectionChange={setSelectedVideos}
                      downloadProgress={downloadProgress}
                      onDownloadSingle={downloadSingleVideo}
                    />
                  ) : (
                    <VideoListView
                      videos={filteredVideos}
                      selectedVideos={selectedVideos}
                      onSelectionChange={setSelectedVideos}
                      downloadProgress={downloadProgress}
                      onDownloadSingle={downloadSingleVideo}
                    />
                  )
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    没有找到符合条件的视频
                  </div>
                )}
              </>
            )}

            {/* 批量操作 */}
            {videos.length > 0 && (
              <div className="flex justify-between items-center">
                <div className="text-sm text-muted-foreground">
                  已选择 {selectedVideos.size} / {filteredVideos.length} 个视频
                </div>
                <div className="space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      if (selectedVideos.size === filteredVideos.length) {
                        setSelectedVideos(new Set());
                      } else {
                        setSelectedVideos(
                          new Set(filteredVideos.map((v) => v.id))
                        );
                      }
                    }}
                  >
                    {selectedVideos.size === filteredVideos.length &&
                    filteredVideos.length > 0
                      ? "取消全选"
                      : "全选"}
                  </Button>
                  <Button
                    onClick={downloadVideos}
                    disabled={selectedVideos.size === 0}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    下载选中
                  </Button>
                </div>
              </div>
            )}

            {/* 下载进度显示 */}
            {downloadProgress.size > 0 && (
              <Card className="mt-4">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Download className="h-5 w-5" />
                      下载任务列表
                    </CardTitle>
                    <div className="text-sm text-muted-foreground">
                      {
                        Array.from(downloadProgress.values()).filter(
                          (p) => p.status === "downloading"
                        ).length
                      }{" "}
                      个正在下载 ·
                      {
                        Array.from(downloadProgress.values()).filter(
                          (p) => p.status === "completed"
                        ).length
                      }{" "}
                      个已完成
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {Array.from(downloadProgress.entries()).map(
                    ([videoId, progress]) => {
                      const video = videos.find((v) => v.id === videoId);
                      if (!video) return null;

                      return (
                        <DownloadProgressCard
                          key={videoId}
                          videoId={videoId}
                          title={video.title}
                          thumbnail={video.thumbnail}
                          duration={video.duration}
                          quality={downloadQuality}
                          status={progress.status as any}
                          progress={progress.progress || 0}
                          speed={(progress as any).speed}
                          eta={(progress as any).eta}
                          message={(progress as any).message}
                          fileSize={(progress as any).fileSize}
                        />
                      );
                    }
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* 下载管理标签页 */}
          <TabsContent value="download" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>下载进度</CardTitle>
                <CardDescription>查看和管理视频下载任务</CardDescription>
              </CardHeader>
              <CardContent>
                {downloadProgress.size === 0 ? (
                  <div className="text-center py-12">
                    <Download className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">暂无下载任务</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      从 YouTube 频道标签页选择视频开始下载
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {Array.from(downloadProgress.entries()).map(
                      ([videoId, progress]) => {
                        const video = videos.find((v) => v.id === videoId);
                        if (!video) return null;
                        return (
                          <DownloadProgressCard
                            key={videoId}
                            videoId={videoId}
                            title={video.title}
                            thumbnail={video.thumbnail}
                            duration={video.duration}
                            quality={downloadQuality}
                            status={progress.status as any}
                            progress={progress.progress || 0}
                            speed={(progress as any).speed}
                            eta={(progress as any).eta}
                            message={(progress as any).message}
                            fileSize={(progress as any).fileSize}
                          />
                        );
                      }
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* B站上传标签页 */}
          <TabsContent value="upload" className="space-y-4">
            <BilibiliLogin
              onLoginSuccess={(cookies) => {
                setBilibiliCookies(cookies);
                setIsLoggedIn(true);
                localStorage.setItem("bilibiliCookies", cookies);
                toast.success("B站登录成功");
              }}
              isLoggedIn={isLoggedIn}
            />

            {isLoggedIn && (
              <Card>
                <CardHeader>
                  <CardTitle>批量上传</CardTitle>
                  <CardDescription>将已下载的视频上传到B站</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={uploadToBilibili} className="w-full">
                    <Upload className="mr-2 h-4 w-4" />
                    上传所有已下载视频
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* 设置标签页 */}
          <TabsContent value="settings" className="space-y-4">
            <ProxySettings
              config={proxyConfig}
              onChange={(config) => {
                setProxyConfig(config);
                localStorage.setItem("proxyConfig", JSON.stringify(config));
              }}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
