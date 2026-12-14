import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  FileWarning,
  Trash2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { StatusBadge } from "../../components/StatusBadge.tsx";
import { uploadEmlFiles } from "../../services/emails.api.ts";
import type { UploadEmlBatchOutcome } from "../../types/api.ts";
import { formatBytes, getStatusTone } from "../../utils/format.ts";

const MAX_FILES = 20;
const MAX_FILE_SIZE_BYTES = 60 * 1024 * 1024;

interface QueuedFileItem {
  key: string;
  file: File;
  validationError: string | null;
}

function validateSelectedFile(file: File): string | null {
  if (!file.name.toLowerCase().endsWith(".eml")) {
    return "Invalid file extension (only .eml files are allowed).";
  }
  if (file.size <= 0) {
    return "File is empty (0 bytes).";
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `Exceeds maximum 60 MB limit (${formatBytes(file.size)}).`;
  }
  return null;
}

function computeFileByteRanges(files: File[]): Array<{ start: number; end: number }> {
  let cursor = 0;
  return files.map((file) => {
    const start = cursor;
    const size = Math.max(1, file.size);
    const end = cursor + size;
    cursor = end;
    return { start, end };
  });
}

export function EmlUploader() {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [selectedItems, setSelectedItems] = useState<QueuedFileItem[]>([]);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [autoProcess, setAutoProcess] = useState(true);
  const [overallProgress, setOverallProgress] = useState(0);
  const [loadedBytes, setLoadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [lastOutcome, setLastOutcome] = useState<UploadEmlBatchOutcome | null>(null);

  const uploadMutation = useMutation({
    mutationFn: async (filesToUpload: File[]) => {
      setOverallProgress(0);
      setLoadedBytes(0);
      setTotalBytes(filesToUpload.reduce((sum, f) => sum + f.size, 0));
      return uploadEmlFiles(filesToUpload, {
        autoProcess,
        onProgress: ({ percent, loaded, total }) => {
          setOverallProgress(percent);
          setLoadedBytes(loaded);
          setTotalBytes(total);
        },
      });
    },
    onSuccess: (outcome) => {
      setLastOutcome(outcome);
      if (outcome.batch.succeededCount > 0) {
        void queryClient.invalidateQueries({ queryKey: ["emails"] });
        void queryClient.invalidateQueries({ queryKey: ["documents"] });
      }
      if (outcome.batch.failedCount === 0) {
        setSelectedItems([]);
      }
    },
  });

  const addFiles = (incomingList: FileList | null) => {
    if (!incomingList || incomingList.length === 0) return;
    setSelectionError(null);
    setLastOutcome(null);

    const existingKeys = new Set(selectedItems.map((i) => i.key));
    const merged = [...selectedItems];

    for (const file of Array.from(incomingList)) {
      const key = `${file.name}:${file.size}:${file.lastModified}`;
      if (existingKeys.has(key)) continue;
      if (merged.length >= MAX_FILES) {
        setSelectionError(`Maximum ${MAX_FILES} files can be queued in a single upload batch.`);
        break;
      }
      existingKeys.add(key);
      merged.push({
        key,
        file,
        validationError: validateSelectedFile(file),
      });
    }

    setSelectedItems(merged);
  };

  const removeFile = (key: string) => {
    setSelectionError(null);
    setSelectedItems((prev) => prev.filter((item) => item.key !== key));
  };

  const clearSelection = () => {
    setSelectionError(null);
    setLastOutcome(null);
    setSelectedItems([]);
    setOverallProgress(0);
  };

  const validFiles = selectedItems.filter((i) => !i.validationError);
  const hasInvalidFiles = selectedItems.some((i) => Boolean(i.validationError));

  const uploadReadyFiles = validFiles.map((i) => i.file);
  const byteRanges = computeFileByteRanges(uploadReadyFiles);
  const totalReadyBytes = byteRanges.length > 0 ? byteRanges[byteRanges.length - 1].end : 0;
  const scaledLoadedBytes =
    totalBytes > 0 && totalReadyBytes > 0
      ? Math.round((loadedBytes / totalBytes) * totalReadyBytes)
      : 0;

  const outcomeByFilename = new Map(
    (lastOutcome?.batch.items ?? []).map((item) => [item.originalName, item])
  );

  const handleUpload = () => {
    if (uploadReadyFiles.length === 0 || uploadMutation.isPending) return;
    setLastOutcome(null);
    uploadMutation.mutate(uploadReadyFiles);
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Upload EML Files
          </h3>
          <p className="text-xs text-slate-500">
            Drag and drop up to {MAX_FILES} .eml files (max 60 MB per file).
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={autoProcess}
            disabled={uploadMutation.isPending}
            onChange={(e) => setAutoProcess(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
          />
          <span>Auto-process attachments after upload</span>
        </label>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!uploadMutation.isPending) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (!uploadMutation.isPending) {
            addFiles(e.dataTransfer.files);
          }
        }}
        onClick={() => {
          if (!uploadMutation.isPending) inputRef.current?.click();
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !uploadMutation.isPending) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors ${
          isDragging
            ? "border-slate-900 bg-slate-100"
            : "border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100/70"
        } ${uploadMutation.isPending ? "cursor-not-allowed opacity-60" : ""}`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".eml,message/rfc822"
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <UploadCloud className="mb-2 h-7 w-7 text-slate-500" />
        <div className="text-sm font-medium text-slate-800">
          Drop .eml files here, or click to browse
        </div>
        <div className="mt-1 text-xs text-slate-500">
          Supports single and multi-EML batches with duplicate detection
        </div>
      </div>

      {selectionError ? (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <FileWarning className="h-4 w-4 shrink-0" />
          <span>{selectionError}</span>
        </div>
      ) : null}

      {/* Selected Files List */}
      {selectedItems.length > 0 ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              {selectedItems.length} file(s) selected ({validFiles.length} valid)
            </span>
            {!uploadMutation.isPending ? (
              <button
                type="button"
                onClick={clearSelection}
                className="font-medium text-slate-500 hover:text-slate-800"
              >
                Clear all
              </button>
            ) : null}
          </div>

          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {selectedItems.map((item) => {
              const readyIdx = uploadReadyFiles.indexOf(item.file);
              const range = readyIdx >= 0 ? byteRanges[readyIdx] : null;
              let fileProgress = 0;
              if (range && uploadMutation.isPending) {
                const span = range.end - range.start;
                fileProgress = Math.max(
                  0,
                  Math.min(100, Math.round(((scaledLoadedBytes - range.start) / span) * 100))
                );
              } else if (outcomeByFilename.get(item.file.name)?.success) {
                fileProgress = 100;
              }
              const batchOutcome = outcomeByFilename.get(item.file.name);

              return (
                <li key={item.key} className="px-3.5 py-2.5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium text-slate-900">
                          {item.file.name}
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-slate-500">
                          {formatBytes(item.file.size)}
                        </span>
                      </div>

                      {item.validationError ? (
                        <div className="mt-1 text-xs text-rose-600">
                          {item.validationError}
                        </div>
                      ) : batchOutcome ? (
                        <div className="mt-1 flex items-center gap-2 text-xs">
                          {batchOutcome.success ? (
                            <span className="text-emerald-700">
                              {batchOutcome.result?.deduplicated
                                ? "Deduplicated onto existing email"
                                : "Uploaded"}
                            </span>
                          ) : (
                            <span className="text-rose-700">
                              Failed: {batchOutcome.error}
                            </span>
                          )}
                        </div>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-2">
                      {item.validationError ? (
                        <StatusBadge label="Invalid" tone="danger" />
                      ) : uploadMutation.isPending ? (
                        <span className="w-10 text-right text-xs font-medium tabular-nums text-slate-600">
                          {fileProgress}%
                        </span>
                      ) : batchOutcome ? (
                        <StatusBadge
                          label={batchOutcome.success ? "Done" : "Failed"}
                          tone={batchOutcome.success ? "success" : "danger"}
                        />
                      ) : (
                        <StatusBadge label="Ready" tone="neutral" />
                      )}

                      {!uploadMutation.isPending ? (
                        <button
                          type="button"
                          onClick={() => removeFile(item.key)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                          aria-label={`Remove ${item.file.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {!item.validationError && uploadMutation.isPending ? (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full bg-slate-900 transition-all"
                        style={{ width: `${fileProgress}%` }}
                      />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>

          {/* Overall Upload Progress */}
          {uploadMutation.isPending ? (
            <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>Uploading batch ({uploadReadyFiles.length} file(s))...</span>
                <span className="tabular-nums">{overallProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-slate-900 transition-all"
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              {hasInvalidFiles
                ? "Invalid files above will be excluded from the upload batch."
                : "All selected files passed client validation."}
            </div>
            <button
              type="button"
              disabled={uploadReadyFiles.length === 0 || uploadMutation.isPending}
              onClick={handleUpload}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <UploadCloud className="h-4 w-4" />
              <span>
                {uploadMutation.isPending
                  ? "Uploading..."
                  : `Upload ${uploadReadyFiles.length} Valid File${
                      uploadReadyFiles.length === 1 ? "" : "s"
                    }`}
              </span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Upload Request Error (Non-207/Non-422) */}
      {uploadMutation.isError ? (
        <div
          className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          role="alert"
        >
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div>{uploadMutation.error.message}</div>
        </div>
      ) : null}

      {/* Batch Upload Results (201, Partial 207, or 422 Per-Item Failures) */}
      {lastOutcome ? (
        <div
          className={`space-y-3 rounded-lg border p-4 text-sm ${
            lastOutcome.httpStatus === 207
              ? "border-amber-200 bg-amber-50/70 text-amber-900"
              : lastOutcome.batch.succeededCount > 0
                ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold">
              {lastOutcome.batch.succeededCount > 0 ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0" />
              )}
              <span>
                {lastOutcome.message} (HTTP {lastOutcome.httpStatus})
              </span>
            </div>
            <div className="text-xs font-medium">
              {lastOutcome.batch.succeededCount} succeeded /{" "}
              {lastOutcome.batch.failedCount} failed /{" "}
              {lastOutcome.batch.deduplicatedCount} deduplicated
            </div>
          </div>

          <ul className="space-y-1.5 text-xs">
            {lastOutcome.batch.items.map((item, idx) => (
              <li
                key={`${item.originalName}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-black/10 bg-white px-3 py-2 text-slate-800"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{item.originalName}</span>
                  {item.success && item.result ? (
                    <>
                      <StatusBadge
                        label={item.result.scanStatus}
                        tone={getStatusTone(item.result.scanStatus)}
                      />
                      {item.result.deduplicated ? (
                        <StatusBadge label="Deduplicated" tone="info" />
                      ) : null}
                    </>
                  ) : (
                    <span className="text-rose-700">{item.error}</span>
                  )}
                </div>

                {item.success && item.result ? (
                  <Link
                    to={`/inbox/${item.result.id}`}
                    className="font-medium text-slate-900 underline"
                  >
                    Open Email
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
