import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import FormData from "form-data";
import fs from "fs";
import path from "path";

// B站视频上传相关API
const BILIBILI_PREUPLOAD_URL = "https://member.bilibili.com/preupload";
const BILIBILI_UPLOAD_URL = "https://upos-sz-upcdnbda2.bilivideo.com";
const BILIBILI_SUBMIT_URL = "https://member.bilibili.com/x/vu/web/add/v3";

interface UploadConfig {
  videoPath: string;
  title: string;
  description: string;
  tags: string[];
  category: number;
  cover?: string;
  cookies: string;
}

// 获取上传信息
async function getPreuploadInfo(cookies: string) {
  const response = await axios.get(BILIBILI_PREUPLOAD_URL, {
    params: {
      name: "video.mp4",
      r: "upos",
      profile: "ugcfx/bup",
      ssl: "0",
      version: "2.14.0",
      build: "2140000",
      webVersion: "2.0.0",
    },
    headers: {
      Cookie: cookies,
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
  });

  return response.data;
}

// 分片上传视频
async function uploadVideo(
  videoPath: string,
  uploadInfo: any,
  cookies: string,
  onProgress?: (progress: number) => void
) {
  const fileStats = fs.statSync(videoPath);
  const fileSize = fileStats.size;
  const chunkSize = 5 * 1024 * 1024; // 5MB per chunk
  const totalChunks = Math.ceil(fileSize / chunkSize);

  const { auth, endpoint, biz_id, upos_uri } = uploadInfo;
  const uploadUrl = `${endpoint}/${upos_uri.replace("upos://", "")}`;

  // 初始化上传
  await axios.post(uploadUrl, null, {
    params: {
      uploads: "",
      output: "json",
    },
    headers: {
      "X-Upos-Auth": auth,
      Cookie: cookies,
    },
  });

  // 分片上传
  const uploadPromises = [];
  for (let i = 0; i < totalChunks; i++) {
    const start = i * chunkSize;
    const end = Math.min(start + chunkSize, fileSize);
    const chunk = fs.createReadStream(videoPath, { start, end: end - 1 });

    const formData = new FormData();
    formData.append("file", chunk);

    const uploadPromise = axios.put(uploadUrl, chunk, {
      params: {
        partNumber: i + 1,
        uploadId: uploadInfo.upload_id,
        chunk: i,
        chunks: totalChunks,
        size: end - start,
        start,
        end: end - 1,
        total: fileSize,
      },
      headers: {
        "X-Upos-Auth": auth,
        "Content-Type": "application/octet-stream",
        Cookie: cookies,
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const chunkProgress =
            (progressEvent.loaded / progressEvent.total) * 100;
          const totalProgress = ((i + chunkProgress / 100) / totalChunks) * 100;
          onProgress(totalProgress);
        }
      },
    });

    uploadPromises.push(uploadPromise);
  }

  await Promise.all(uploadPromises);

  // 完成上传
  await axios.post(uploadUrl, null, {
    params: {
      output: "json",
      name: "video.mp4",
      profile: "ugcfx/bup",
      uploadId: uploadInfo.upload_id,
      biz_id,
    },
    headers: {
      "X-Upos-Auth": auth,
      Cookie: cookies,
    },
  });

  return {
    filename: uploadInfo.upos_uri.replace("upos://ugc/", ""),
    biz_id,
  };
}

// 提交视频信息
async function submitVideo(
  videoInfo: any,
  config: UploadConfig,
  cookies: string
) {
  const submitData = {
    copyright: 1, // 1=自制，2=转载
    source: "YouTube",
    title: config.title,
    tid: config.category || 21, // 分区ID，21=日常
    tag: config.tags.join(","),
    desc: config.description,
    desc_format_id: 0,
    dynamic: "",
    cover: config.cover || "",
    videos: [
      {
        filename: videoInfo.filename,
        title: config.title,
        desc: "",
      },
    ],
    no_reprint: 0,
    open_elec: 0,
    up_selection_reply: false,
    up_close_reply: false,
    up_close_danmu: false,
    web_os: 1,
  };

  const response = await axios.post(BILIBILI_SUBMIT_URL, submitData, {
    headers: {
      Cookie: cookies,
      "Content-Type": "application/json",
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
  });

  return response.data;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { videoPath, title, description, tags, category, cover, cookies } =
      body;

    if (!videoPath || !title || !cookies) {
      return NextResponse.json({ error: "缺少必要参数" }, { status: 400 });
    }

    // 检查视频文件是否存在
    const fullVideoPath = path.join(process.cwd(), videoPath);
    if (!fs.existsSync(fullVideoPath)) {
      return NextResponse.json({ error: "视频文件不存在" }, { status: 404 });
    }

    // 获取上传信息
    const preuploadInfo = await getPreuploadInfo(cookies);

    // 上传视频
    const uploadResult = await uploadVideo(
      fullVideoPath,
      preuploadInfo,
      cookies,
      (progress) => {
        console.log(`上传进度: ${progress.toFixed(2)}%`);
      }
    );

    // 提交视频信息
    const submitResult = await submitVideo(
      uploadResult,
      {
        videoPath: fullVideoPath,
        title,
        description,
        tags,
        category,
        cover,
        cookies,
      },
      cookies
    );

    if (submitResult.code === 0) {
      return NextResponse.json({
        success: true,
        message: "视频上传成功",
        data: submitResult.data,
      });
    } else {
      return NextResponse.json(
        { error: submitResult.message || "上传失败" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("上传视频到B站失败:", error);
    return NextResponse.json(
      { error: "上传失败: " + (error as Error).message },
      { status: 500 }
    );
  }
}
