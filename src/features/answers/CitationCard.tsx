import { ExternalLink, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { StatusBadge } from "../../components/StatusBadge.tsx";
import type { ContextSource } from "../../types/api.ts";

interface CitationCardProps {
  source: ContextSource;
}

export function CitationCard({ source }: CitationCardProps) {
  const hasValidTarget =
    Boolean(source.documentId) &&
    Number.isInteger(source.pageNumber) &&
    source.pageNumber >= 1;

  const contentTypeLabel =
    source.contentType === "FINANCIAL_TABLE" &&
    source.tableType === "non_financial"
      ? "NON_FINANCIAL_TABLE"
      : source.contentType || "NARRATIVE";

  const body = (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex shrink-0 items-center rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
            {source.sourceId}
          </span>
          <span className="inline-flex items-center gap-1 truncate text-xs font-semibold text-slate-900">
            <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{source.documentName || "Document"}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {Number.isInteger(source.pageNumber) && source.pageNumber >= 1 ? (
            <StatusBadge label={`Page ${source.pageNumber}`} tone="info" />
          ) : (
            <StatusBadge label="Page unavailable" tone="neutral" />
          )}
          <StatusBadge label={contentTypeLabel} tone="neutral" />
          {hasValidTarget ? (
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
          ) : null}
        </div>
      </div>

      {source.headingContext || source.tableId ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
          {source.headingContext ? (
            <span className="truncate">{source.headingContext}</span>
          ) : null}
          {source.tableId ? (
            <span className="font-mono">Table: {source.tableId}</span>
          ) : null}
          {source.confidence !== null && source.confidence !== undefined ? (
            <span>Conf: {source.confidence}%</span>
          ) : null}
        </div>
      ) : null}

      {source.snippet ? (
        <p className="line-clamp-3 text-xs leading-relaxed text-slate-600">
          {source.snippet}
        </p>
      ) : null}
    </div>
  );

  if (hasValidTarget) {
    return (
      <Link
        to={`/documents/${encodeURIComponent(source.documentId)}/extracted?page=${source.pageNumber}`}
        className="block rounded-lg border border-slate-200 bg-slate-50/70 p-3 transition-colors hover:border-slate-400 hover:bg-white"
      >
        {body}
      </Link>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
      {body}
    </div>
  );
}
