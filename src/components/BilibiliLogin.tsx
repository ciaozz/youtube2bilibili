"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { QrCode, Check, X, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface BilibiliLoginProps {
  onLoginSuccess: (cookies: string) => void;
  isLoggedIn: boolean;
}

export default function BilibiliLogin({
  onLoginSuccess,
  isLoggedIn,
}: BilibiliLoginProps) {
  const [qrcodeData, setQrcodeData] = useState<any>(null);
  const [scanning, setScanning] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "waiting" | "scanned" | "success" | "expired"
  >("idle");

  const generateQRCode = async () => {
    try {
      const response = await fetch("/api/bilibili/qrcode");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "生成二维码失败");
      }

      setQrcodeData(data);
      setStatus("waiting");
      setScanning(true);

      // 开始轮询检查扫码状态
      pollQRCodeStatus(data.qrcodeKey);
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const pollQRCodeStatus = async (qrcodeKey: string) => {
    const interval = setInterval(async () => {
      try {
        const response = await fetch("/api/bilibili/qrcode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ qrcodeKey }),
        });

        const data = await response.json();

        switch (data.status) {
          case "success":
            clearInterval(interval);
            setStatus("success");
            setScanning(false);
            onLoginSuccess(data.data.cookies);
            toast.success("B站登录成功！");
            break;
          case "scanned":
            setStatus("scanned");
            break;
          case "expired":
            clearInterval(interval);
            setStatus("expired");
            setScanning(false);
            toast.error("二维码已过期，请重新生成");
            break;
          case "waiting":
            // 继续等待
            break;
          default:
            // 继续轮询
            break;
        }
      } catch (error) {
        console.error("检查二维码状态失败:", error);
      }
    }, 2000); // 每2秒检查一次

    // 3分钟后自动停止轮询
    setTimeout(() => {
      clearInterval(interval);
      if (scanning) {
        setStatus("expired");
        setScanning(false);
        toast.error("二维码已过期，请重新生成");
      }
    }, 180000);
  };

  const logout = () => {
    localStorage.removeItem("bilibiliCookies");
    window.location.reload();
  };

  if (isLoggedIn) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Check className="h-5 w-5 text-green-600" />
            <span>B站已登录</span>
          </CardTitle>
          <CardDescription>
            您已成功登录B站账号，可以开始上传视频了
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={logout} variant="outline" className="w-full">
            退出登录
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>B站账号登录</CardTitle>
        <CardDescription>使用B站手机APP扫描二维码登录</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {qrcodeData && status !== "expired" && status !== "success" ? (
          <div className="flex flex-col items-center space-y-4">
            <div className="relative">
              <img
                src={qrcodeData.qrcodeImage}
                alt="B站登录二维码"
                className="w-64 h-64"
              />
              {status === "scanned" && (
                <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center">
                  <div className="text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-blue-600" />
                    <p className="text-sm">已扫描，请在手机上确认</p>
                  </div>
                </div>
              )}
            </div>

            <div className="text-center">
              {status === "waiting" && (
                <p className="text-sm text-muted-foreground">
                  请使用B站手机APP扫描二维码
                </p>
              )}
              {status === "scanned" && (
                <p className="text-sm text-blue-600">
                  已扫描，请在手机上确认登录
                </p>
              )}
            </div>

            <Button onClick={generateQRCode} variant="outline">
              刷新二维码
            </Button>
          </div>
        ) : (
          <div className="text-center space-y-4">
            <div className="w-32 h-32 mx-auto bg-gray-100 rounded-lg flex items-center justify-center">
              <QrCode className="h-16 w-16 text-gray-400" />
            </div>
            <Button onClick={generateQRCode} className="w-full">
              生成登录二维码
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
