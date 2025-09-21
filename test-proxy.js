#!/usr/bin/env node

const axios = require("axios");
const { HttpsProxyAgent } = require("https-proxy-agent");
const { SocksProxyAgent } = require("socks-proxy-agent");

// 代理配置
const PROXY_CONFIG = {
  enabled: true,
  type: "http", // 或 'socks5'
  host: "127.0.0.1",
  port: 7890,
  username: "", // 如果需要认证
  password: "", // 如果需要认证
};

async function testProxy() {
  console.log("测试代理配置...");
  console.log(`代理类型: ${PROXY_CONFIG.type}`);
  console.log(`代理地址: ${PROXY_CONFIG.host}:${PROXY_CONFIG.port}`);

  try {
    // 创建代理agent
    let agent;
    if (PROXY_CONFIG.type === "socks5") {
      const proxyUrl =
        PROXY_CONFIG.username && PROXY_CONFIG.password
          ? `socks5://${PROXY_CONFIG.username}:${PROXY_CONFIG.password}@${PROXY_CONFIG.host}:${PROXY_CONFIG.port}`
          : `socks5://${PROXY_CONFIG.host}:${PROXY_CONFIG.port}`;
      agent = new SocksProxyAgent(proxyUrl);
    } else {
      const proxyUrl =
        PROXY_CONFIG.username && PROXY_CONFIG.password
          ? `http://${PROXY_CONFIG.username}:${PROXY_CONFIG.password}@${PROXY_CONFIG.host}:${PROXY_CONFIG.port}`
          : `http://${PROXY_CONFIG.host}:${PROXY_CONFIG.port}`;
      agent = new HttpsProxyAgent(proxyUrl);
    }

    // 测试访问 YouTube
    console.log("\n正在连接 YouTube...");
    const startTime = Date.now();

    const response = await axios.get("https://www.youtube.com/", {
      httpsAgent: agent,
      proxy: false,
      timeout: 10000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });

    const endTime = Date.now();
    const responseTime = endTime - startTime;

    if (response.status === 200) {
      console.log(`✅ 连接成功！响应时间: ${responseTime}ms`);
      console.log(`状态码: ${response.status}`);
      console.log(`响应大小: ${JSON.stringify(response.data).length} bytes`);
    } else {
      console.log(`❌ 连接失败，状态码: ${response.status}`);
    }
  } catch (error) {
    console.error("❌ 代理测试失败:");
    console.error(`错误信息: ${error.message}`);
    if (error.code === "ECONNREFUSED") {
      console.error("提示: 代理服务器连接被拒绝，请检查代理软件是否已启动");
    } else if (error.code === "ETIMEDOUT") {
      console.error("提示: 连接超时，请检查代理配置是否正确");
    }
  }
}

// 直接测试不使用代理
async function testDirect() {
  console.log("\n测试直接连接（不使用代理）...");

  try {
    const startTime = Date.now();
    const response = await axios.get("https://www.baidu.com/", {
      timeout: 5000,
    });
    const endTime = Date.now();
    const responseTime = endTime - startTime;

    if (response.status === 200) {
      console.log(`✅ 直接连接成功！响应时间: ${responseTime}ms`);
    }
  } catch (error) {
    console.error("❌ 直接连接失败:", error.message);
  }
}

async function main() {
  console.log("=".repeat(50));
  console.log("YouTube2Bilibili 代理测试工具");
  console.log("=".repeat(50));

  // 先测试直接连接
  await testDirect();

  // 再测试代理连接
  if (PROXY_CONFIG.enabled) {
    console.log("");
    await testProxy();
  } else {
    console.log("\n代理未启用");
  }

  console.log("\n=".repeat(50));
  console.log("测试完成！");
  console.log("如果代理测试失败，请检查：");
  console.log("1. 代理软件是否已启动（如 Clash、V2Ray 等）");
  console.log("2. 代理端口是否正确（Clash 默认 HTTP:7890, SOCKS5:7891）");
  console.log("3. 代理类型是否正确（HTTP 或 SOCKS5）");
  console.log("4. 防火墙是否阻止了连接");
}

main();
