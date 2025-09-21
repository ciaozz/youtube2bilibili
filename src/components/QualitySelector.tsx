"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Monitor, Headphones } from "lucide-react";

interface QualitySelectorProps {
  quality: string;
  onQualityChange: (quality: string) => void;
}

const qualityOptions = [
  { value: "best", label: "最高画质", icon: "🎬" },
  { value: "2160p", label: "4K (2160p)", icon: "🎬" },
  { value: "1440p", label: "2K (1440p)", icon: "📺" },
  { value: "1080p", label: "全高清 (1080p)", icon: "📺" },
  { value: "720p", label: "高清 (720p)", icon: "📱" },
  { value: "480p", label: "标清 (480p)", icon: "📱" },
  { value: "360p", label: "流畅 (360p)", icon: "📱" },
  { value: "audio", label: "仅音频", icon: "🎵" },
];

export default function QualitySelector({
  quality,
  onQualityChange,
}: QualitySelectorProps) {
  const handleQualityChange = (value: string) => {
    onQualityChange(value);
    // 保存到 localStorage
    localStorage.setItem("downloadQuality", value);
  };

  return (
    <Select value={quality} onValueChange={handleQualityChange}>
      <SelectTrigger className="w-full">
        <div className="flex items-center gap-2">
          <Monitor className="h-4 w-4" />
          <SelectValue placeholder="选择画质" />
        </div>
      </SelectTrigger>
      <SelectContent>
        {qualityOptions.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            <span className="flex items-center gap-2">
              <span>{option.icon}</span>
              <span>{option.label}</span>
              {option.value === "audio" && (
                <Headphones className="h-3 w-3 ml-1" />
              )}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
