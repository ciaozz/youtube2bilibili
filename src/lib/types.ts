export interface YouTubeVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  duration: string;
  publishedAt: string;
  channelTitle: string;
  viewCount?: string;
}

export interface ProxyConfig {
  enabled: boolean;
  type: "http" | "socks5";
  host: string;
  port: number;
  username?: string;
  password?: string;
}

export interface DownloadProgress {
  videoId: string;
  progress: number;
  status: "pending" | "downloading" | "completed" | "error";
  error?: string;
}

export interface BilibiliUploadConfig {
  title: string;
  description: string;
  tags: string[];
  category: string;
  cover?: string;
}
