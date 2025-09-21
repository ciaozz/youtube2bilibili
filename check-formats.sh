#!/bin/bash

# 检查视频可用的格式
VIDEO_ID=${1:-"dQw4w9WgXcQ"}
echo "检查视频 $VIDEO_ID 的可用格式..."
echo "================================"

# 设置代理（如果需要）
PROXY="http://127.0.0.1:7890"

# 列出所有可用格式
echo "所有可用格式："
PYTHONWARNINGS=ignore /Users/zz/Library/Python/3.9/bin/yt-dlp \
  --proxy "$PROXY" \
  --list-formats \
  "https://www.youtube.com/watch?v=$VIDEO_ID" 2>/dev/null | grep -E "(mp4|m4a|webm)" | tail -20

echo ""
echo "================================"
echo "推荐的高质量格式组合："
echo ""

# 测试1080p格式
echo "1. 测试 1080p 格式："
PYTHONWARNINGS=ignore /Users/zz/Library/Python/3.9/bin/yt-dlp \
  --proxy "$PROXY" \
  -f "bestvideo[height=1080]+bestaudio" \
  --simulate \
  "https://www.youtube.com/watch?v=$VIDEO_ID" 2>&1 | grep -E "(Downloading|format|resolution)"

echo ""
echo "2. 测试最佳视频+音频："
PYTHONWARNINGS=ignore /Users/zz/Library/Python/3.9/bin/yt-dlp \
  --proxy "$PROXY" \
  -f "bestvideo+bestaudio" \
  --simulate \
  "https://www.youtube.com/watch?v=$VIDEO_ID" 2>&1 | grep -E "(Downloading|format|resolution)"

echo ""
echo "3. 获取实际下载的格式信息："
PYTHONWARNINGS=ignore /Users/zz/Library/Python/3.9/bin/yt-dlp \
  --proxy "$PROXY" \
  -f "bestvideo[height<=1080]+bestaudio" \
  --print "%(format_id)s %(resolution)s %(ext)s %(filesize_approx)s" \
  "https://www.youtube.com/watch?v=$VIDEO_ID" 2>/dev/null

echo ""
echo "================================"
echo "提示：如果看不到1080p，可能是视频本身不提供该分辨率"
