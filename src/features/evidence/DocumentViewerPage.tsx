import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileSearch,
  MessageSquareText,
  RotateCw,
  TableProperties,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { EmptyState } from "../../components/EmptyState.tsx";
import { ErrorBanner } from "../../components/ErrorBanner.tsx";
import { TableSkeleton } from "../../components/LoadingSkeleton.tsx";
import { StatusBadge } from "../../components/StatusBadge.tsx";
import {
  fetchDocumentById,
  fetchDocumentStatus,
  getDocumentFileUrl,
  retryDocumentProcessing,
} from "../../services/documents.api.ts";
import type { DocumentStatusRecord } from "../../types/api.ts";
import { formatDateTime, getStatusTone } from "../../utils/format.ts";

function isStatusActive(statusData: DocumentStatusRecord | undefined): boolean {
  if (!statusData) return false;
  if (statusData.status === "PENDING" || statusData.status === "PROCESSING") {
    return true;
  }
  if (
    statusData.pageStats.some(
      (s) => s.extractionStatus === "PENDING" || s.extractionStatus === "PROCESSING"
    )
  ) {
    return true;
  }
  if (
    statusData.chunkStats.some(
      (s) => s.embeddingStatus === "PENDING" || s.embeddingStatus === "PROCESSING"
    )
  ) {
    return true;
  }
  return statusData.jobs.some(
    (j) => j.status === "QUEUED" || j.status === "RUNNING"
  );
}

export function DocumentViewerPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [retryFeedback, setRetryFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const docQuery = useQuery({
    queryKey: ["documents", id],
    queryFn: () => fetchDocumentById(id!),
    enabled: Boolean(id),
  });

  const statusQuery = useQuery({
    queryKey: ["documents", id, "status"],
    queryFn: () => fetchDocumentStatus(id!),
    enabled: Boolean(id),
    refetchInterval: (query) => (isStatusActive(query.state.data) ? 4_000 : false),
  });

  const retryMutation = useMutation({
    mutationFn: () => retryDocumentProcessing(id!),
    onSuccess: (res) => {
      setRetryFeedback({
        tone: "success",
        text: `${res.message ?? "Document retry requested."} (${res.data.mode})`,
      });
      void queryClient.invalidateQueries({ queryKey: ["documents", id, "status"] });
      void queryClient.invalidateQueries({ queryKey: ["documents", id] });
      void queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (err) => {
      setRetryFeedback({ tone: "error", text: err.message });
    },
  });

  if (docQuery.isLoading) {
    return <TableSkeleton rows={6} />;
  }

  if (docQuery.isError) {
    return (
      <div className="space-y-4">
        <Link
          to="/documents"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Documents</span>
        </Link>
        <ErrorBanner
          title="Unable to load document"
          message={docQuery.error.message}
          onRetry={() => void docQuery.refetch()}
        />
      </div>
    );
  }

  const doc = docQuery.data;
  if (!doc) {
    return (
      <EmptyState
        icon={<FileSearch className="h-5 w-5" />}
        title="Document not found"
        description="This document may have been deleted or belongs outside the local operator scope."
        action={
          <Link
            to="/documents"
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white"
          >
            Back to Documents
          </Link>
        }
      />
    );
  }

  const totalPages = Math.max(1, doc.pageCount ?? doc.pages.length ?? 1);
  const rawPage = Number(searchParams.get("page") ?? "1");
  const currentPage =
    Number.isInteger(rawPage) && rawPage >= 1
      ? Math.min(rawPage, totalPages)
      : 1;

  const setPage = (pageNum: number) => {
    const clamped = Math.max(1, Math.min(totalPages, pageNum));
    setSearchParams({ page: String(clamped) });
  };

  const pdfStreamUrl = `${getDocumentFileUrl(doc.id)}#page=${currentPage}`;
  const statusData = statusQuery.data;
  const activeStatus = statusData?.status ?? doc.status;

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/documents"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Documents</span>
          </Link>
          <span className="text-slate-300">/</span>
          <h2 className="max-w-md truncate text-base font-semibold text-slate-900">
            {doc.originalName}
          </h2>
          <StatusBadge
            label={activeStatus}
            tone={getStatusTone(activeStatus)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={retryMutation.isPending || activeStatus === "PROCESSING"}
            onClick={() => {
              setRetryFeedback(null);
              retryMutation.mutate();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCw
              className={`h-3.5 w-3.5 ${retryMutation.isPending ? "animate-spin" : ""}`}
            />
            <span>{retryMutation.isPending ? "Retrying..." : "Retry Processing"}</span>
          </button>

          <Link
            to={`/documents/${doc.id}/extracted?page=${currentPage}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <TableProperties className="h-3.5 w-3.5" />
            <span>Extracted Page {currentPage}</span>
          </Link>

          <Link
            to={`/documents/${doc.id}/chat`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            <MessageSquareText className="h-3.5 w-3.5" />
            <span>AI Chat</span>
          </Link>
        </div>
      </div>

      {retryFeedback ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            retryFeedback.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
          role="status"
        >
          {retryFeedback.text}
        </div>
      ) : null}

      {doc.processingError ? (
        <ErrorBanner title="Processing Note / Error" message={doc.processingError} />
      ) : null}

      {/* Main Split Viewer Layout */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* PDF Viewer Column */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
                className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <span className="text-xs font-medium tabular-nums text-slate-700">
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(currentPage + 1)}
                className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <span>Jump to:</span>
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  value={currentPage}
                  onChange={(e) => {
                    const nextVal = Number(e.target.value);
                    if (Number.isInteger(nextVal) && nextVal >= 1) {
                      setPage(nextVal);
                    }
                  }}
                  className="w-16 rounded border border-slate-200 bg-white px-2 py-1 text-xs tabular-nums text-slate-900"
                />
              </label>

              <a
                href={pdfStreamUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <span>Open PDF</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="h-[680px] bg-slate-100">
            <iframe
              key={`${doc.id}-${currentPage}`}
              title={`PDF Preview - ${doc.originalName} Page ${currentPage}`}
              src={pdfStreamUrl}
              className="h-full w-full border-0"
            />
          </div>
        </div>

        {/* Status, Extraction/Embedding Progress & Jobs Sidebar */}
        <div className="space-y-4 lg:col-span-4">
          {/* Extraction & Embedding Telemetry */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Processing &amp; Embedding Status
              </h3>
              {isStatusActive(statusData) ? (
                <StatusBadge label="Polling" tone="info" />
              ) : null}
            </div>

            {statusQuery.isError ? (
              <p className="mt-2 text-xs text-rose-600">
                {statusQuery.error.message}
              </p>
            ) : (
              <div className="mt-3 space-y-4 text-xs">
                <div>
                  <div className="font-medium text-slate-500">
                    Extraction Progress (Pages)
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(statusData?.pageStats ?? []).length === 0 ? (
                      <span className="text-slate-400">No page metrics yet</span>
                    ) : (
                      statusData?.pageStats.map((stat) => (
                        <StatusBadge
                          key={stat.extractionStatus}
                          label={`${stat.extractionStatus}: ${stat._count._all}`}
                          tone={getStatusTone(stat.extractionStatus)}
                        />
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <div className="font-medium text-slate-500">
                    Embedding Progress (Chunks)
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(statusData?.chunkStats ?? []).length === 0 ? (
                      <span className="text-slate-400">No chunk metrics yet</span>
                    ) : (
                      statusData?.chunkStats.map((stat) => (
                        <StatusBadge
                          key={stat.embeddingStatus}
                          label={`${stat.embeddingStatus}: ${stat._count._all}`}
                          tone={getStatusTone(stat.embeddingStatus)}
                        />
                      ))
                    )}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-2 text-slate-500">
                  Processed: {formatDateTime(statusData?.processedAt ?? doc.processedAt)}
                </div>
              </div>
            )}
          </div>

          {/* Processing Job History */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Processing Jobs ({statusData?.jobs.length ?? 0})
            </h3>
            {(statusData?.jobs ?? []).length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No BullMQ jobs recorded for this document.
              </p>
            ) : (
              <ul className="mt-3 max-h-56 divide-y divide-slate-100 overflow-y-auto text-xs">
                {statusData?.jobs.map((job) => (
                  <li key={job.id} className="py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-800">
                        {job.jobType}
                      </span>
                      <StatusBadge
                        label={job.status}
                        tone={getStatusTone(job.status)}
                      />
                    </div>
                    <div className="mt-0.5 text-slate-500">
                      Attempts: {job.attempts} · {formatDateTime(job.createdAt)}
                    </div>
                    {job.error ? (
                      <div className="mt-1 text-rose-600">{job.error}</div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Page Directory */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Page Directory ({doc.pages.length})
            </h3>
            {doc.pages.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No extracted page metadata available yet.
              </p>
            ) : (
              <ul className="mt-3 max-h-64 divide-y divide-slate-100 overflow-y-auto text-xs">
                {doc.pages.map((p) => {
                  const selected = p.pageNumber === currentPage;
                  return (
                    <li
                      key={p.id}
                      className={`flex items-center justify-between gap-2 px-2 py-2 ${
                        selected ? "rounded-md bg-slate-100" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setPage(p.pageNumber)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="font-medium text-slate-900">
                          Page {p.pageNumber}
                          {p.printedPageNumber
                            ? ` (Printed ${p.printedPageNumber})`
                            : ""}
                        </div>
                        <div className="truncate text-[11px] text-slate-500">
                          {p.classification.join(", ") || "UNCLASSIFIED"} ·{" "}
                          {p._count.tables} tbl · {p._count.charts} chart
                        </div>
                      </button>

                      <Link
                        to={`/documents/${doc.id}/extracted?page=${p.pageNumber}`}
                        className="shrink-0 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Inspect
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
