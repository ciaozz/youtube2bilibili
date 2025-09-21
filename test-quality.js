#!/usr/bin/env node

// 测试画质选择功能

async function testDownload(quality) {
  console.log(`\n测试画质: ${quality}`);
  console.log("=".repeat(40));

  try {
    const response = await fetch("http://localhost:3000/api/youtube/download", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        videoId: "dQw4w9WgXcQ", // Rick Astley - Never Gonna Give You Up
        quality: quality,
        proxyConfig: {
          enabled: true,
          type: "http",
          host: "127.0.0.1",
          port: 7890,
        },
      }),
    });

    const data = await response.json();

    if (response.ok) {
      console.log(`✅ 成功！文件: ${data.fileName}`);
      console.log(`   文件路径: ${data.filePath}`);
      console.log(`   视频信息:`, data.videoInfo);
    } else {
      console.log(`❌ 失败: ${data.error}`);
    }
  } catch (error) {
    console.log(`❌ 错误: ${error.message}`);
  }
}

async function main() {
  console.log("YouTube 下载画质测试");
  console.log("=".repeat(40));

  // 测试不同画质
  const qualities = ["720p", "480p", "360p", "audio"];

  for (const quality of qualities) {
    await testDownload(quality);

    // 等待一下避免太快
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}

main().catch(console.error);
