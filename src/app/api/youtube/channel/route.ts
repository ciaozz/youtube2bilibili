import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { HttpsProxyAgent } from "https-proxy-agent";
import { SocksProxyAgent } from "socks-proxy-agent";

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const YOUTUBE_API_BASE_URL = "https://www.googleapis.com/youtube/v3";

// 创建代理配置
function createAxiosConfig(proxyConfig?: any) {
  const config: any = {};

  if (proxyConfig && proxyConfig.enabled) {
    let agent;
    if (proxyConfig.type === "socks5") {
      const proxyUrl =
        proxyConfig.username && proxyConfig.password
          ? `socks5://${proxyConfig.username}:${proxyConfig.password}@${proxyConfig.host}:${proxyConfig.port}`
          : `socks5://${proxyConfig.host}:${proxyConfig.port}`;
      agent = new SocksProxyAgent(proxyUrl);
    } else {
      const proxyUrl =
        proxyConfig.username && proxyConfig.password
          ? `http://${proxyConfig.username}:${proxyConfig.password}@${proxyConfig.host}:${proxyConfig.port}`
          : `http://${proxyConfig.host}:${proxyConfig.port}`;
      agent = new HttpsProxyAgent(proxyUrl);
    }
    config.httpsAgent = agent;
    config.proxy = false; // 禁用axios自带的代理，使用agent
    console.log(
      `YouTube API 使用代理: ${proxyConfig.type}://${proxyConfig.host}:${proxyConfig.port}`
    );
  }

  return config;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const channelUrl = searchParams.get("channelUrl");
    const channelId = searchParams.get("channelId");

    // 获取代理配置
    const proxyConfigStr = searchParams.get("proxyConfig");
    const proxyConfig = proxyConfigStr
      ? JSON.parse(decodeURIComponent(proxyConfigStr))
      : null;
    const axiosConfig = createAxiosConfig(proxyConfig);

    if (!channelUrl && !channelId) {
      return NextResponse.json(
        { error: "请提供频道URL或频道ID" },
        { status: 400 }
      );
    }

    // 从URL提取频道ID
    let extractedChannelId = channelId;
    if (channelUrl && !channelId) {
      // 支持多种YouTube频道URL格式
      const patterns = [
        /youtube\.com\/channel\/([\w-]+)/,
        /youtube\.com\/c\/([\w-]+)/,
        /youtube\.com\/@([\w-]+)/,
        /youtube\.com\/user\/([\w-]+)/,
      ];

      for (const pattern of patterns) {
        const match = channelUrl.match(pattern);
        if (match) {
          extractedChannelId = match[1];
          break;
        }
      }
    }

    if (!extractedChannelId) {
      return NextResponse.json(
        { error: "无法从URL中提取频道ID" },
        { status: 400 }
      );
    }

    // 如果是用户名或handle，需要先获取频道ID
    if (
      extractedChannelId.startsWith("@") ||
      !extractedChannelId.startsWith("UC")
    ) {
      const searchResponse = await axios.get(`${YOUTUBE_API_BASE_URL}/search`, {
        params: {
          part: "snippet",
          q: extractedChannelId.replace("@", ""),
          type: "channel",
          maxResults: 1,
          key: YOUTUBE_API_KEY,
        },
        ...axiosConfig,
      });

      if (searchResponse.data.items && searchResponse.data.items.length > 0) {
        extractedChannelId = searchResponse.data.items[0].snippet.channelId;
      } else {
        return NextResponse.json({ error: "找不到该频道" }, { status: 404 });
      }
    }

    // 获取频道信息
    const channelResponse = await axios.get(
      `${YOUTUBE_API_BASE_URL}/channels`,
      {
        params: {
          part: "snippet,statistics",
          id: extractedChannelId,
          key: YOUTUBE_API_KEY,
        },
        ...axiosConfig,
      }
    );

    if (
      !channelResponse.data.items ||
      channelResponse.data.items.length === 0
    ) {
      return NextResponse.json({ error: "找不到该频道" }, { status: 404 });
    }

    const channelData = channelResponse.data.items[0];

    // 获取频道的视频列表
    const videosResponse = await axios.get(`${YOUTUBE_API_BASE_URL}/search`, {
      params: {
        part: "snippet",
        channelId: extractedChannelId,
        type: "video",
        order: "date",
        maxResults: 50,
        key: YOUTUBE_API_KEY,
      },
      ...axiosConfig,
    });

    // 获取视频的详细信息（包括时长和观看次数）
    const videoIds = videosResponse.data.items
      .map((item: any) => item.id.videoId)
      .join(",");
    const videoDetailsResponse = await axios.get(
      `${YOUTUBE_API_BASE_URL}/videos`,
      {
        params: {
          part: "contentDetails,statistics",
          id: videoIds,
          key: YOUTUBE_API_KEY,
        },
        ...axiosConfig,
      }
    );

    // 合并视频信息
    const videos = videosResponse.data.items.map((item: any) => {
      const details = videoDetailsResponse.data.items.find(
        (detail: any) => detail.id === item.id.videoId
      );

      return {
        id: item.id.videoId,
        title: item.snippet.title,
        description: item.snippet.description,
        thumbnail:
          item.snippet.thumbnails.high?.url ||
          item.snippet.thumbnails.default?.url,
        publishedAt: item.snippet.publishedAt,
        channelTitle: item.snippet.channelTitle,
        duration: details?.contentDetails?.duration || "N/A",
        viewCount: details?.statistics?.viewCount || "0",
      };
    });

    return NextResponse.json({
      channel: {
        id: channelData.id,
        title: channelData.snippet.title,
        description: channelData.snippet.description,
        thumbnail:
          channelData.snippet.thumbnails.high?.url ||
          channelData.snippet.thumbnails.default?.url,
        subscriberCount: channelData.statistics.subscriberCount,
        videoCount: channelData.statistics.videoCount,
      },
      videos,
    });
  } catch (error) {
    console.error("获取YouTube频道信息失败:", error);
    return NextResponse.json(
      { error: "获取频道信息失败，请检查API密钥配置" },
      { status: 500 }
    );
  }
}
