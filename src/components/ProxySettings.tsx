"use client";

import { ProxyConfig } from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useState } from "react";
import { Loader2 } from "lucide-react";

interface ProxySettingsProps {
  config: ProxyConfig;
  onChange: (config: ProxyConfig) => void;
}

export default function ProxySettings({
  config,
  onChange,
}: ProxySettingsProps) {
  const [testing, setTesting] = useState(false);

  const handleChange = (updates: Partial<ProxyConfig>) => {
    onChange({ ...config, ...updates });
  };

  const testProxy = async () => {
    if (!config.enabled) {
      toast.error("请先启用代理");
      return;
    }

    setTesting(true);
    try {
      const response = await fetch("/api/proxy/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proxyConfig: config }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        toast.success(`代理连接成功！响应时间: ${data.responseTime}`);
      } else {
        toast.error(data.message || "代理连接失败");
      }
    } catch (error) {
      toast.error("代理测试失败: " + (error as Error).message);
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>代理设置</CardTitle>
        <CardDescription>配置HTTP或SOCKS5代理以访问YouTube</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center space-x-2">
          <Switch
            id="proxy-enabled"
            checked={config.enabled}
            onCheckedChange={(enabled) => handleChange({ enabled })}
          />
          <Label htmlFor="proxy-enabled">启用代理</Label>
        </div>

        {config.enabled && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="proxy-type">代理类型</Label>
                <Select
                  value={config.type}
                  onValueChange={(type: "http" | "socks5") =>
                    handleChange({ type })
                  }
                >
                  <SelectTrigger id="proxy-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="http">HTTP</SelectItem>
                    <SelectItem value="socks5">SOCKS5</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="proxy-host">主机地址</Label>
                <Input
                  id="proxy-host"
                  value={config.host}
                  onChange={(e) => handleChange({ host: e.target.value })}
                  placeholder="127.0.0.1"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="proxy-port">端口</Label>
                <Input
                  id="proxy-port"
                  type="number"
                  value={config.port}
                  onChange={(e) =>
                    handleChange({ port: parseInt(e.target.value) })
                  }
                  placeholder="7890"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="proxy-username">用户名（可选）</Label>
                <Input
                  id="proxy-username"
                  value={config.username || ""}
                  onChange={(e) => handleChange({ username: e.target.value })}
                  placeholder="留空表示不需要认证"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="proxy-password">密码（可选）</Label>
                <Input
                  id="proxy-password"
                  type="password"
                  value={config.password || ""}
                  onChange={(e) => handleChange({ password: e.target.value })}
                  placeholder="留空表示不需要认证"
                />
              </div>
            </div>

            <Button
              onClick={testProxy}
              variant="outline"
              className="w-full"
              disabled={testing || !config.host || !config.port}
            >
              {testing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  测试中...
                </>
              ) : (
                "测试代理连接"
              )}
            </Button>

            <div className="text-sm text-muted-foreground">
              <p>提示：</p>
              <ul className="list-disc list-inside space-y-1 mt-2">
                <li>HTTP代理通常用于翻墙软件的HTTP端口</li>
                <li>SOCKS5代理通常用于翻墙软件的SOCKS端口</li>
                <li>常见端口：HTTP(7890), SOCKS5(7891)</li>
                <li>请确保代理服务器已启动</li>
              </ul>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
