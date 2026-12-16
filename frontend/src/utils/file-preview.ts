import type { FileItem } from "@/api/client";

export type FilePreviewKind = "image" | "pdf" | "audio" | "video" | "text" | "html" | "markdown" | "external";

const textExtensions = new Set([
  ".txt",
  ".csv",
  ".tsv",
  ".json",
  ".xml",
  ".yml",
  ".yaml",
  ".log",
  ".js",
  ".ts",
  ".tsx",
  ".jsx",
  ".css",
  ".vue",
]);

const htmlExtensions = new Set([
  ".html",
  ".htm",
]);

const markdownExtensions = new Set([
  ".md",
  ".markdown",
]);

const imageExtensions = new Set([
  ".apng",
  ".avif",
  ".bmp",
  ".gif",
  ".jpeg",
  ".jpg",
  ".png",
  ".svg",
  ".webp",
]);

const pdfExtensions = new Set([
  ".pdf",
]);

// 与后端 explicitFileMimeTypes 保持一致的常见音视频扩展名列表
const audioExtensions = new Set([
  ".aac",
  ".flac",
  ".m4a",
  ".mp3",
  ".oga",
  ".ogg",
  ".opus",
  ".wav",
  ".weba",
  ".wma",
]);

// 与后端 explicitFileMimeTypes 保持一致的常见音视频扩展名列表
const videoExtensions = new Set([
  ".3gp",
  ".avi",
  ".flv",
  ".m4v",
  ".mkv",
  ".mov",
  ".mp4",
  ".mpeg",
  ".mpg",
  ".ogv",
  ".webm",
  ".wmv",
]);

const editableTextExtensions = new Set([
  ".txt",
  ".md",
  ".markdown",
  ".json",
  ".csv",
  ".tsv",
  ".yml",
  ".yaml",
  ".js",
  ".ts",
  ".tsx",
  ".jsx",
  ".html",
  ".css",
  ".vue",
]);

function extensionOf(name: string) {
  const index = name.lastIndexOf(".");
  if (index < 0) {
    return "";
  }
  return name.slice(index).toLowerCase();
}

function normalizeMimeType(value?: string) {
  return (value ?? "").toLowerCase().split(";")[0]?.trim() ?? "";
}

export function getFilePreviewKind(item: Pick<FileItem, "kind" | "name"> & { mimeType?: string }): FilePreviewKind {
  if (item.kind !== "file") {
    return "external";
  }

  const mimeType = normalizeMimeType(item.mimeType);
  const extension = extensionOf(item.name);
  if (mimeType.startsWith("image/")) {
    return "image";
  }
  if (mimeType === "application/pdf") {
    return "pdf";
  }
  // 音视频扩展名优先于冲突的 audio/*、video/* MIME，与后端预览按扩展名返回 Content-Type 保持一致
  if (mimeType.startsWith("audio/")) {
    return videoExtensions.has(extension) ? "video" : "audio";
  }
  if (mimeType.startsWith("video/")) {
    return audioExtensions.has(extension) ? "audio" : "video";
  }
  if (mimeType === "text/html") {
    return "html";
  }
  if (mimeType === "text/markdown") {
    return "markdown";
  }

  // 扩展名优先于通用 text/* MIME：上传端可能把 Markdown/HTML 识别为 text/plain
  if (htmlExtensions.has(extension)) {
    return "html";
  }
  if (markdownExtensions.has(extension)) {
    return "markdown";
  }
  if (imageExtensions.has(extension)) {
    return "image";
  }
  if (pdfExtensions.has(extension)) {
    return "pdf";
  }
  if (videoExtensions.has(extension)) {
    return "video";
  }
  if (audioExtensions.has(extension)) {
    return "audio";
  }

  if (
    mimeType.startsWith("text/") ||
    mimeType === "application/json" ||
    mimeType === "application/xml" ||
    mimeType === "application/javascript"
  ) {
    return "text";
  }

  if (textExtensions.has(extension)) {
    return "text";
  }
  return "external";
}

export function isFilePreviewable(item: Pick<FileItem, "kind" | "name"> & { mimeType?: string }) {
  return getFilePreviewKind(item) !== "external";
}

export function canEditTextFile(item: Pick<FileItem, "kind" | "name"> & { mimeType?: string }) {
  if (item.kind !== "file") {
    return false;
  }

  const extension = extensionOf(item.name);
  if (editableTextExtensions.has(extension)) {
    return true;
  }

  if (extension !== "") {
    return false;
  }

  const mimeType = normalizeMimeType(item.mimeType);
  return (
    mimeType === "text/plain" ||
    mimeType === "text/markdown" ||
    mimeType === "application/json" ||
    mimeType === "application/xml" ||
    mimeType === "application/javascript"
  );
}
