#!/bin/bash

echo "测试1080p视频下载"
echo "================================"

VIDEO_ID="PcD1gjuQvFo"
PROXY="http://127.0.0.1:7890"

echo "视频ID: $VIDEO_ID"
echo ""

# 测试下载1080p
echo "开始下载1080p视频..."
PYTHONWARNINGS=ignore /Users/zz/Library/Python/3.9/bin/yt-dlp \
  --proxy "$PROXY" \
  -f "bestvideo[height=1080]+bestaudio/bestvideo[height<=1080]+bestaudio/best" \
  --merge-output-format mp4 \
  --extractor-args "youtube:player_client=tv" \
  --user-agent "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" \
  -o "downloads/test_1080p_%(id)s.%(ext)s" \
  --progress \
  "https://www.youtube.com/watch?v=$VIDEO_ID"

echo ""
echo "================================"
echo "下载完成！检查文件信息："
ls -lah downloads/test_1080p_*.mp4 2>/dev/null

# 使用 ffprobe 检查视频分辨率（如果安装了 ffmpeg）
if command -v ffprobe &> /dev/null; then
    echo ""
    echo "视频详细信息："
    ffprobe -v error -select_streams v:0 -show_entries stream=width,height,codec_name -of default=noprint_wrappers=1 downloads/test_1080p_*.mp4 2>/dev/null
else
    echo ""
    echo "提示：安装 ffmpeg 可以查看视频详细信息"
    echo "brew install ffmpeg"
fi
