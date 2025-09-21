import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { HttpsProxyAgent } from "https-proxy-agent";
import { SocksProxyAgent } from "socks-proxy-agent";

export async function POST(request: NextRequest) {
  try {
    const { proxyConfig } = await request.json();

    if (!proxyConfig || !proxyConfig.enabled) {
      return NextResponse.json({ error: "代理未启用" }, { status: 400 });
    }

    // 创建代理agent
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

    // 测试连接到 YouTube
    const testUrl = "https://www.youtube.com/";
    const startTime = Date.now();

    const response = await axios.get(testUrl, {
      httpsAgent: agent,
      proxy: false,
      timeout: 10000,
      maxRedirects: 5,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });

    const endTime = Date.now();
    const responseTime = endTime - startTime;

    if (response.status === 200) {
      return NextResponse.json({
        success: true,
        message: "代理连接成功",
        responseTime: `${responseTime}ms`,
        proxyInfo: {
          type: proxyConfig.type,
          host: proxyConfig.host,
          port: proxyConfig.port,
        },
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          message: "代理连接失败",
          status: response.status,
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("测试代理失败:", error);
    return NextResponse.json(
      {
        success: false,
        message: "代理测试失败: " + (error as Error).message,
      },
      { status: 500 }
    );
  }
}
