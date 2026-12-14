import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Eye,
  Files,
  MessageSquareText,
  RefreshCw,
  Search,
  TableProperties,
} from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/EmptyState.tsx";
import { ErrorBanner } from "../../components/ErrorBanner.tsx";
import { TableSkeleton } from "../../components/LoadingSkeleton.tsx";
import { StatusBadge } from "../../components/StatusBadge.tsx";
import { fetchDocuments } from "../../services/documents.api.ts";
import type { DocumentProcessingStatus } from "../../types/api.ts";
import { formatDateTime, getStatusTone } from "../../utils/format.ts";

type DocStatusFilter = "ALL" | DocumentProcessingStatus;

function inferFileTypeLabel(filename: string): string {
  const idx = filename.lastIndexOf(".");
  if (idx === -1 || idx === filename.length - 1) return "PDF";
  return filename.slice(idx + 1).toUpperCase();
}

export function DocumentsListPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<DocStatusFilter>("ALL");

  const docsQuery = useQuery({
    queryKey: ["documents"],
    queryFn: fetchDocuments,
    refetchInterval: (query) => {
      const items = query.state.data ?? [];
      const active = items.some(
        (d) => d.status === "PROCESSING" || d.status === "PENDING"
      );
      return active ? 4_000 : false;
    },
  });

  const documents = docsQuery.data ?? [];
  const queryNorm = searchTerm.trim().toLowerCase();
  const filtered = documents.filter((doc) => {
    if (statusFilter !== "ALL" && doc.status !== statusFilter) {
      return false;
    }
    if (!queryNorm) return true;
    return doc.originalName.toLowerCase().includes(queryNorm);
  });

  return (
    <div className="space-y-6">
      {/* Filter & Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search documents by name..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DocStatusFilter)}
            aria-label="Filter documents by processing status"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-400 focus:outline-none"
          >
            <option value="ALL">All statuses ({documents.length})</option>
            <option value="PENDING">Pending</option>
            <option value="PROCESSING">Processing</option>
            <option value="COMPLETED">Completed</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => void docsQuery.refetch()}
          disabled={docsQuery.isFetching}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${docsQuery.isFetching ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </button>
      </div>

      {docsQuery.isError ? (
        <ErrorBanner
          title="Failed to load documents"
          message={docsQuery.error.message}
          onRetry={() => void docsQuery.refetch()}
        />
      ) : null}

      {docsQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Files className="h-5 w-5" />}
          title={
            documents.length === 0
              ? "No processed documents yet"
              : "No matching documents"
          }
          description={
            documents.length === 0
              ? "Upload and process an .eml file with a clean PDF attachment from the Inbox to register a document."
              : "Adjust your search query or status filter."
          }
          action={
            documents.length === 0 ? (
              <Link
                to="/inbox"
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                Go to Inbox
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Document Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-center">Pages</th>
                <th className="px-4 py-3 text-center">Tables</th>
                <th className="px-4 py-3 text-center">Charts</th>
                <th className="px-4 py-3 text-center">Images</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/70">
                  <td className="max-w-xs px-4 py-3">
                    <Link
                      to={`/documents/${doc.id}`}
                      className="block truncate font-medium text-slate-900 hover:underline"
                    >
                      {doc.originalName}
                    </Link>
                    {doc.processingError ? (
                      <div className="truncate text-xs text-rose-600">
                        {doc.processingError}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={inferFileTypeLabel(doc.originalName)}
                      tone="neutral"
                    />
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums text-slate-700">
                    {doc.pageCount ?? doc._count.pages}
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums text-slate-700">
                    {doc._count.tables}
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums text-slate-700">
                    {doc._count.charts}
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums text-slate-700">
                    {doc._count.images}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={doc.status}
                      tone={getStatusTone(doc.status)}
                    />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                    {formatDateTime(doc.createdAt)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/documents/${doc.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Viewer</span>
                      </Link>
                      <Link
                        to={`/documents/${doc.id}/extracted`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <TableProperties className="h-3.5 w-3.5" />
                        <span>Extracted</span>
                      </Link>
                      <Link
                        to={`/documents/${doc.id}/chat`}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        <MessageSquareText className="h-3.5 w-3.5" />
                        <span>Chat</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
