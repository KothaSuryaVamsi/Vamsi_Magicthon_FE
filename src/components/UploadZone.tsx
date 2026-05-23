import { useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import toast from "react-hot-toast";
import imageCompression from "browser-image-compression";
import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_LABEL, ALLOWED_EXTENSIONS_LABEL, COMPRESSION_OPTIONS } from "../constants";

interface Props {
  onFileAccepted: (file: File) => void;
  disabled?: boolean;
}

export function UploadZone({ onFileAccepted, disabled }: Props) {
  const processFile = useCallback(
    async (file: File) => {
      if (!ALLOWED_FILE_TYPES.includes(file.type)) {
        toast.error(`Invalid file type. Accepted: ${ALLOWED_EXTENSIONS_LABEL}`);
        return;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        toast.error(`File too large. Maximum size is ${MAX_FILE_SIZE_LABEL}.`);
        return;
      }
      try {
        const compressed = await imageCompression(file, COMPRESSION_OPTIONS);
        onFileAccepted(compressed);
      } catch {
        onFileAccepted(file);
      }
    },
    [onFileAccepted]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (files) => { if (files[0]) processFile(files[0]); },
    accept: { "image/*": [".jpeg", ".jpg", ".png", ".gif", ".webp"] },
    maxFiles: 1,
    disabled,
  });

  // Clipboard paste support
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const file = e.clipboardData?.files?.[0];
      if (file?.type.startsWith("image/")) processFile(file);
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [processFile]);

  return (
    <div
      {...getRootProps()}
      className={`relative flex flex-col items-center justify-center w-full min-h-[300px] border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 ${
        isDragActive
          ? "border-brand bg-brand/10 animate-pulse-glow"
          : "border-gray-600 hover:border-brand/60 hover:bg-surface-elevated/50"
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      aria-label="Upload image drop zone"
    >
      <input {...getInputProps()} aria-label="File input" />
      <div className="text-center p-8">
        <p className="text-4xl mb-4">📸</p>
        <p className="text-lg font-medium text-gray-200">
          {isDragActive ? "Drop your image here!" : "Drag & drop an image here"}
        </p>
        <p className="text-sm text-gray-400 mt-2">
          or click to browse • Ctrl+V to paste
        </p>
        <p className="text-xs text-gray-500 mt-3">
          {ALLOWED_EXTENSIONS_LABEL} • Max {MAX_FILE_SIZE_LABEL}
        </p>
      </div>
    </div>
  );
}
