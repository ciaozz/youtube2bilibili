"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Star, X, ExternalLink, Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface SavedChannel {
  id: string;
  name: string;
  url: string;
  addedAt: string;
}

interface ChannelQuickAccessProps {
  onChannelSelect: (url: string) => void;
  currentUrl: string;
}

// 预设的热门频道
const PRESET_CHANNELS: SavedChannel[] = [
  {
    id: "preset-1",
    name: "椿真呉 / Tsubaki Magure",
    url: "https://www.youtube.com/@tsubakimagure/streams",
    addedAt: "preset",
  },
  {
    id: "preset-2",
    name: "MKBHD",
    url: "https://www.youtube.com/@mkbhd",
    addedAt: "preset",
  },
  {
    id: "preset-3",
    name: "Linus Tech Tips",
    url: "https://www.youtube.com/@LinusTechTips",
    addedAt: "preset",
  },
  {
    id: "preset-4",
    name: "Fireship",
    url: "https://www.youtube.com/@Fireship",
    addedAt: "preset",
  },
];

export default function ChannelQuickAccess({
  onChannelSelect,
  currentUrl,
}: ChannelQuickAccessProps) {
  const [savedChannels, setSavedChannels] = useState<SavedChannel[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelUrl, setNewChannelUrl] = useState("");

  // 加载保存的频道
  useEffect(() => {
    const saved = localStorage.getItem("savedChannels");
    if (saved) {
      setSavedChannels(JSON.parse(saved));
    }
  }, []);

  // 保存频道到本地存储
  const saveChannels = (channels: SavedChannel[]) => {
    setSavedChannels(channels);
    localStorage.setItem("savedChannels", JSON.stringify(channels));
  };

  // 添加当前频道到收藏
  const addCurrentChannel = () => {
    if (!currentUrl) return;

    // 检查是否已存在
    const exists = [...PRESET_CHANNELS, ...savedChannels].some(
      (ch) => ch.url === currentUrl
    );
    if (exists) return;

    const channelName = prompt("请输入频道名称（用于显示）：");
    if (!channelName) return;

    const newChannel: SavedChannel = {
      id: `custom-${Date.now()}`,
      name: channelName,
      url: currentUrl,
      addedAt: new Date().toISOString(),
    };

    saveChannels([...savedChannels, newChannel]);
  };

  // 添加新频道
  const addNewChannel = () => {
    if (!newChannelName || !newChannelUrl) return;

    const newChannel: SavedChannel = {
      id: `custom-${Date.now()}`,
      name: newChannelName,
      url: newChannelUrl,
      addedAt: new Date().toISOString(),
    };

    saveChannels([...savedChannels, newChannel]);
    setNewChannelName("");
    setNewChannelUrl("");
    setIsDialogOpen(false);
  };

  // 删除频道
  const removeChannel = (id: string) => {
    saveChannels(savedChannels.filter((ch) => ch.id !== id));
  };

  // 合并预设和自定义频道
  const allChannels = [...PRESET_CHANNELS, ...savedChannels];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5" />
            快速访问
          </CardTitle>
          <div className="flex gap-2">
            {currentUrl && (
              <Button
                variant="outline"
                size="sm"
                onClick={addCurrentChannel}
                title="收藏当前频道"
              >
                <Plus className="h-4 w-4" />
              </Button>
            )}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  管理频道
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>管理收藏频道</DialogTitle>
                  <DialogDescription>
                    添加常用的YouTube频道以便快速访问
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Input
                      placeholder="频道名称"
                      value={newChannelName}
                      onChange={(e) => setNewChannelName(e.target.value)}
                    />
                    <Input
                      placeholder="频道URL (如: https://www.youtube.com/@username)"
                      value={newChannelUrl}
                      onChange={(e) => setNewChannelUrl(e.target.value)}
                    />
                    <Button
                      onClick={addNewChannel}
                      disabled={!newChannelName || !newChannelUrl}
                      className="w-full"
                    >
                      添加频道
                    </Button>
                  </div>

                  {savedChannels.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium">已保存的频道</h4>
                      <div className="space-y-1">
                        {savedChannels.map((channel) => (
                          <div
                            key={channel.id}
                            className="flex items-center justify-between p-2 rounded hover:bg-muted"
                          >
                            <span className="text-sm">{channel.name}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeChannel(channel.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {allChannels.map((channel) => (
            <Button
              key={channel.id}
              variant={currentUrl === channel.url ? "default" : "outline"}
              size="sm"
              className="justify-start"
              onClick={() => onChannelSelect(channel.url)}
            >
              <ExternalLink className="h-3 w-3 mr-2 shrink-0" />
              <span className="truncate">{channel.name}</span>
              {channel.addedAt === "preset" && (
                <span className="ml-auto text-xs opacity-50">预设</span>
              )}
            </Button>
          ))}
        </div>
        {allChannels.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            暂无收藏的频道
          </p>
        )}
      </CardContent>
    </Card>
  );
}
