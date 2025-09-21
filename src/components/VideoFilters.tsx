"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, SortDesc, Filter, X } from "lucide-react";

interface VideoFiltersProps {
  onSearchChange: (search: string) => void;
  onSortChange: (sort: string) => void;
  onFilterChange: (filter: string) => void;
  totalVideos: number;
  filteredVideos: number;
}

export default function VideoFilters({
  onSearchChange,
  onSortChange,
  onFilterChange,
  totalVideos,
  filteredVideos,
}: VideoFiltersProps) {
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    onSearchChange(value);
  };

  const clearSearch = () => {
    setSearch("");
    onSearchChange("");
  };

  return (
    <div className="space-y-4 mb-4">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* 搜索框 */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="搜索视频标题..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-10 pr-10"
          />
          {search && (
            <button
              onClick={clearSearch}
              className="absolute right-3 top-1/2 transform -translate-y-1/2"
            >
              <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
            </button>
          )}
        </div>

        {/* 排序选择 */}
        <Select defaultValue="date" onValueChange={onSortChange}>
          <SelectTrigger className="w-[180px]">
            <SortDesc className="h-4 w-4 mr-2" />
            <SelectValue placeholder="排序方式" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="date">发布时间（最新）</SelectItem>
            <SelectItem value="date-asc">发布时间（最早）</SelectItem>
            <SelectItem value="views">播放量（最高）</SelectItem>
            <SelectItem value="views-asc">播放量（最低）</SelectItem>
            <SelectItem value="duration">时长（最长）</SelectItem>
            <SelectItem value="duration-asc">时长（最短）</SelectItem>
            <SelectItem value="title">标题（A-Z）</SelectItem>
            <SelectItem value="title-desc">标题（Z-A）</SelectItem>
          </SelectContent>
        </Select>

        {/* 筛选按钮 */}
        <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
          <Filter className="h-4 w-4 mr-2" />
          筛选
        </Button>
      </div>

      {/* 高级筛选选项 */}
      {showFilters && (
        <div className="border rounded-lg p-4 space-y-4 bg-muted/30">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* 时长筛选 */}
            <div>
              <label className="text-sm font-medium mb-2 block">视频时长</label>
              <Select
                onValueChange={(value) => onFilterChange(`duration:${value}`)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="全部时长" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部时长</SelectItem>
                  <SelectItem value="short">短视频（&lt; 4 分钟）</SelectItem>
                  <SelectItem value="medium">中等（4-20 分钟）</SelectItem>
                  <SelectItem value="long">长视频（&gt; 20 分钟）</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 发布时间筛选 */}
            <div>
              <label className="text-sm font-medium mb-2 block">发布时间</label>
              <Select
                onValueChange={(value) => onFilterChange(`time:${value}`)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="全部时间" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部时间</SelectItem>
                  <SelectItem value="today">今天</SelectItem>
                  <SelectItem value="week">本周</SelectItem>
                  <SelectItem value="month">本月</SelectItem>
                  <SelectItem value="year">今年</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 下载状态筛选 */}
            <div>
              <label className="text-sm font-medium mb-2 block">下载状态</label>
              <Select
                onValueChange={(value) => onFilterChange(`status:${value}`)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="全部状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部状态</SelectItem>
                  <SelectItem value="downloaded">已下载</SelectItem>
                  <SelectItem value="not-downloaded">未下载</SelectItem>
                  <SelectItem value="downloading">下载中</SelectItem>
                  <SelectItem value="failed">下载失败</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}

      {/* 结果统计 */}
      {(search || filteredVideos !== totalVideos) && (
        <div className="text-sm text-muted-foreground">
          显示 {filteredVideos} / {totalVideos} 个视频
          {search && ` （搜索：${search}）`}
        </div>
      )}
    </div>
  );
}
