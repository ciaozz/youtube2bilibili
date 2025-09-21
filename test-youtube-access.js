#!/usr/bin/env node

const { exec } = require("child_process");
const { promisify } = require("util");
const execAsync = promisify(exec);

async function testYouTubeAccess() {
  console.log("=".repeat(60));
  console.log("YouTube 访问测试工具");
  console.log("=".repeat(60));

  const testUrl = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
  const ytdlpPath = "/Users/zz/Library/Python/3.9/bin/yt-dlp";

  // 测试1: 直接访问（不使用代理）
  console.log("\n1. 测试直接访问 YouTube（不使用代理）...");
  try {
    const command = `${ytdlpPath} --simulate --no-check-certificate "${testUrl}"`;
    console.log("   执行命令:", command);

    const { stdout, stderr } = await execAsync(command, { timeout: 10000 });

    if (stdout.includes("Rick Astley") || stderr.includes("[youtube]")) {
      console.log("   ✅ 成功！可以直接访问 YouTube");
    } else {
      console.log("   ⚠️  可能成功，但输出不明确");
    }
  } catch (error) {
    console.log("   ❌ 失败！无法直接访问 YouTube");
    console.log("   错误:", error.message.substring(0, 100));
  }

  // 测试2: 使用 HTTP 代理
  console.log("\n2. 测试使用 HTTP 代理 (127.0.0.1:7890)...");
  try {
    const command = `${ytdlpPath} --proxy "http://127.0.0.1:7890" --simulate --no-check-certificate "${testUrl}"`;
    console.log("   执行命令:", command);

    const { stdout, stderr } = await execAsync(command, { timeout: 10000 });

    if (stdout.includes("Rick Astley") || stderr.includes("[youtube]")) {
      console.log("   ✅ 成功！可以通过 HTTP 代理访问 YouTube");
    } else {
      console.log("   ⚠️  可能成功，但输出不明确");
    }
  } catch (error) {
    console.log("   ❌ 失败！无法通过 HTTP 代理访问");
    console.log("   错误:", error.message.substring(0, 100));
  }

  // 测试3: 使用 SOCKS5 代理
  console.log("\n3. 测试使用 SOCKS5 代理 (127.0.0.1:7891)...");
  try {
    const command = `${ytdlpPath} --proxy "socks5://127.0.0.1:7891" --simulate --no-check-certificate "${testUrl}"`;
    console.log("   执行命令:", command);

    const { stdout, stderr } = await execAsync(command, { timeout: 10000 });

    if (stdout.includes("Rick Astley") || stderr.includes("[youtube]")) {
      console.log("   ✅ 成功！可以通过 SOCKS5 代理访问 YouTube");
    } else {
      console.log("   ⚠️  可能成功，但输出不明确");
    }
  } catch (error) {
    console.log("   ❌ 失败！无法通过 SOCKS5 代理访问");
    console.log("   错误:", error.message.substring(0, 100));
  }

  // 建议
  console.log("\n" + "=".repeat(60));
  console.log("建议：");
  console.log("1. 如果所有测试都失败，请确保：");
  console.log("   - 代理软件（Clash/V2Ray等）正在运行");
  console.log("   - 代理端口配置正确（Clash默认: HTTP 7890, SOCKS5 7891）");
  console.log("   - 防火墙允许连接");
  console.log("");
  console.log("2. 在应用设置中配置可用的代理：");
  console.log("   - 如果 HTTP 代理成功：使用 HTTP，端口 7890");
  console.log("   - 如果 SOCKS5 代理成功：使用 SOCKS5，端口 7891");
  console.log("");
  console.log("3. 如果 yt-dlp 版本过旧，更新它：");
  console.log("   pip3 install --upgrade yt-dlp");
  console.log("=".repeat(60));
}

testYouTubeAccess().catch(console.error);
