import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import QRCode from "qrcode";

// B站登录二维码生成API
const BILIBILI_QRCODE_URL =
  "https://passport.bilibili.com/x/passport-login/web/qrcode/generate";
const BILIBILI_QRCODE_POLL_URL =
  "https://passport.bilibili.com/x/passport-login/web/qrcode/poll";

export async function GET(request: NextRequest) {
  try {
    // 获取登录二维码
    const response = await axios.get(BILIBILI_QRCODE_URL);

    if (response.data.code !== 0) {
      return NextResponse.json({ error: "获取二维码失败" }, { status: 500 });
    }

    const { url, qrcode_key } = response.data.data;

    // 生成二维码图片
    const qrcodeImage = await QRCode.toDataURL(url, {
      width: 256,
      margin: 2,
    });

    return NextResponse.json({
      qrcodeKey: qrcode_key,
      qrcodeImage,
      url,
    });
  } catch (error) {
    console.error("生成B站登录二维码失败:", error);
    return NextResponse.json({ error: "生成二维码失败" }, { status: 500 });
  }
}

// 轮询二维码扫描状态
export async function POST(request: NextRequest) {
  try {
    const { qrcodeKey } = await request.json();

    if (!qrcodeKey) {
      return NextResponse.json({ error: "缺少二维码密钥" }, { status: 400 });
    }

    const response = await axios.get(BILIBILI_QRCODE_POLL_URL, {
      params: {
        qrcode_key: qrcodeKey,
      },
    });

    const { code, message, data } = response.data;

    // 状态码说明：
    // 0: 登录成功
    // 86038: 二维码已失效
    // 86090: 二维码已扫描未确认
    // 86101: 未扫描

    let status = "pending";
    let cookies = "";

    switch (code) {
      case 0:
        status = "success";
        // 提取cookies
        const setCookieHeaders = response.headers["set-cookie"];
        if (setCookieHeaders) {
          cookies = Array.isArray(setCookieHeaders)
            ? setCookieHeaders.join("; ")
            : setCookieHeaders;
        }
        break;
      case 86038:
        status = "expired";
        break;
      case 86090:
        status = "scanned";
        break;
      case 86101:
        status = "waiting";
        break;
      default:
        status = "error";
    }

    return NextResponse.json({
      status,
      code,
      message,
      data: {
        ...data,
        cookies,
      },
    });
  } catch (error) {
    console.error("检查二维码状态失败:", error);
    return NextResponse.json({ error: "检查状态失败" }, { status: 500 });
  }
}
