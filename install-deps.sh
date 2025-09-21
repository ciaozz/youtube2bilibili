#!/bin/bash

echo "检查和安装依赖..."

# 检查 Python 是否安装
if ! command -v python3 &> /dev/null; then
    echo "Python3 未安装，请先安装 Python3"
    exit 1
fi

# 检查并安装 yt-dlp
if ! command -v yt-dlp &> /dev/null; then
    echo "正在安装 yt-dlp..."
    
    # 尝试使用 pip 安装
    if command -v pip3 &> /dev/null; then
        pip3 install --user yt-dlp
    elif command -v pip &> /dev/null; then
        pip install --user yt-dlp
    else
        echo "pip 未安装，尝试使用 brew 安装..."
        if command -v brew &> /dev/null; then
            brew install yt-dlp
        else
            echo "请手动安装 yt-dlp："
            echo "  macOS: brew install yt-dlp"
            echo "  或: pip3 install yt-dlp"
            exit 1
        fi
    fi
    
    echo "yt-dlp 安装完成！"
else
    echo "yt-dlp 已安装，版本："
    yt-dlp --version
    
    # 更新 yt-dlp
    echo "更新 yt-dlp 到最新版本..."
    if command -v pip3 &> /dev/null; then
        pip3 install --upgrade --user yt-dlp
    elif command -v brew &> /dev/null; then
        brew upgrade yt-dlp
    fi
fi

echo ""
echo "安装完成！"
echo "yt-dlp 路径: $(which yt-dlp)"
echo ""
echo "提示："
echo "1. 如果下载失败，请运行: yt-dlp -U 更新到最新版本"
echo "2. 如果需要代理，请在设置中配置代理信息"
