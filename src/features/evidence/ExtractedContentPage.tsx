import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Image as ImageIcon,
  MessageSquareText,
  TableProperties,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { EmptyState } from "../../components/EmptyState.tsx";
import { ErrorBanner } from "../../components/ErrorBanner.tsx";
import { TableSkeleton } from "../../components/LoadingSkeleton.tsx";
import { StatusBadge } from "../../components/StatusBadge.tsx";
import {
  fetchDocumentById,
  fetchDocumentExtraction,
} from "../../services/documents.api.ts";
import { getStatusTone } from "../../utils/format.ts";
import { ChartAssetCard, ImageAssetCard } from "./AssetPreviewCard.tsx";
import { TablePreviewCard } from "./TablePreviewCard.tsx";

export function ExtractedContentPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const docQuery = useQuery({
    queryKey: ["documents", id],
    queryFn: () => fetchDocumentById(id!),
    enabled: Boolean(id),
  });

  const doc = docQuery.data;
  const totalPages = Math.max(1, doc?.pageCount ?? doc?.pages.length ?? 1);
  const rawPage = Number(searchParams.get("page") ?? "1");
  const currentPage =
    Number.isInteger(rawPage) && rawPage >= 1
      ? Math.min(rawPage, totalPages)
      : 1;

  // Load ONLY the requested page (?page=N) to avoid fetching hundreds of pages at once.
  const extractionQuery = useQuery({
    queryKey: ["documents", id, "extraction", currentPage],
    queryFn: () => fetchDocumentExtraction(id!, currentPage),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      const pageStatus = query.state.data?.pages[0]?.extractionStatus;
      const docStatus = query.state.data?.document.status ?? doc?.status;
      if (
        docStatus === "PROCESSING" ||
        docStatus === "PENDING" ||
        pageStatus === "PROCESSING" ||
        pageStatus === "PENDING"
      ) {
        return 4_000;
      }
      return false;
    },
  });

  const setPage = (pageNum: number) => {
    const clamped = Math.max(1, Math.min(totalPages, pageNum));
    setSearchParams({ page: String(clamped) });
  };

  if (docQuery.isLoading || extractionQuery.isLoading) {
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

  if (extractionQuery.isError) {
    return (
      <div className="space-y-4">
        <Link
          to={`/documents/${id}?page=${currentPage}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to PDF Viewer</span>
        </Link>
        <ErrorBanner
          title={`Unable to load extraction for page ${currentPage}`}
          message={extractionQuery.error.message}
          onRetry={() => void extractionQuery.refetch()}
        />
      </div>
    );
  }

  const extraction = extractionQuery.data;
  if (!extraction) {
    return (
      <EmptyState
        icon={<TableProperties className="h-5 w-5" />}
        title="No extraction available"
        description="Extraction data could not be found for this document."
      />
    );
  }

  const pageData = extraction.pages[0];
  const narrativeBlocks = pageData?.structuredContent?.narrative?.blocks ?? [];

  return (
    <div className="space-y-6">
      {/* Top Navigation & Page Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`/documents/${extraction.document.id}?page=${currentPage}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <Eye className="h-4 w-4" />
            <span>PDF Viewer</span>
          </Link>
          <span className="text-slate-300">/</span>
          <h2 className="max-w-md truncate text-base font-semibold text-slate-900">
            {extraction.document.originalName}
          </h2>
          <StatusBadge
            label={extraction.document.status}
            tone={getStatusTone(extraction.document.status)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage(currentPage - 1)}
            className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <select
            aria-label="Select extracted page"
            value={currentPage}
            onChange={(e) => setPage(Number(e.target.value))}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
          >
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => {
              const summary = doc?.pages.find((p) => p.pageNumber === num);
              return (
                <option key={num} value={num}>
                  Page {num}
                  {summary?.printedPageNumber
                    ? ` (Printed ${summary.printedPageNumber})`
                    : ""}
                </option>
              );
            })}
          </select>

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage(currentPage + 1)}
            className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <Link
            to={`/documents/${extraction.document.id}/chat`}
            className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            <MessageSquareText className="h-3.5 w-3.5" />
            <span>Ask AI</span>
          </Link>
        </div>
      </div>

      {/* 1. Page Information */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Page {currentPage} Information
              {pageData?.printedPageNumber
                ? ` (Printed Page ${pageData.printedPageNumber})`
                : ""}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Method: {pageData?.extractionMethod || "Not recorded"}
              {pageData?.extractionConfidence !== null &&
              pageData?.extractionConfidence !== undefined
                ? ` · Extraction confidence: ${pageData.extractionConfidence.toFixed(1)}%`
                : ""}
              {pageData?.classificationConf !== null &&
              pageData?.classificationConf !== undefined
                ? ` · Classification confidence: ${(pageData.classificationConf * (pageData.classificationConf <= 1 ? 100 : 1)).toFixed(1)}%`
                : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {pageData ? (
              <StatusBadge
                label={pageData.extractionStatus}
                tone={getStatusTone(pageData.extractionStatus)}
              />
            ) : (
              <StatusBadge label="NOT EXTRACTED" tone="warning" />
            )}
            {(pageData?.classification ?? []).map((cls) => (
              <StatusBadge key={cls} label={cls} tone="info" />
            ))}
          </div>
        </div>
      </section>

      {/* 2. Narrative */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <FileText className="h-4 w-4 text-slate-500" />
          <h3 className="text-sm font-semibold text-slate-900">
            Narrative Content
          </h3>
        </div>

        {narrativeBlocks.length > 0 ? (
          <div className="mt-4 space-y-2.5">
            {narrativeBlocks.map((block, idx) => {
              const role = block.role ?? "paragraph";
              if (role === "heading") {
                return (
                  <h4 key={idx} className="pt-2 text-base font-semibold text-slate-900">
                    {block.text}
                  </h4>
                );
              }
              if (role === "subheading") {
                return (
                  <h5 key={idx} className="pt-1 text-sm font-semibold text-slate-800">
                    {block.text}
                  </h5>
                );
              }
              if (role === "running_header" || role === "footer") {
                return (
                  <p key={idx} className="text-xs italic text-slate-400">
                    {block.text}
                  </p>
                );
              }
              return (
                <p key={idx} className="text-sm leading-relaxed text-slate-700">
                  {block.text}
                </p>
              );
            })}
          </div>
        ) : pageData?.extractedText ? (
          <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700">
            {pageData.extractedText}
          </pre>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            No narrative text extracted for Page {currentPage}.
          </p>
        )}
      </section>

      {/* 3. Extracted Tables */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TableProperties className="h-4 w-4 text-slate-500" />
            <h3 className="text-sm font-semibold text-slate-900">
              Extracted Tables ({extraction.tables.length})
            </h3>
          </div>
          <div className="text-xs text-slate-500">
            Cell markers: <span className="font-mono">[EMPTY]</span> ·{" "}
            <span className="font-mono text-amber-700">[MISSING]</span> ·{" "}
            <span className="font-mono font-semibold text-slate-800">0</span> ·{" "}
            <span className="font-mono text-slate-400">-</span>
          </div>
        </div>

        {extraction.tables.length === 0 ? (
          <EmptyState
            icon={<TableProperties className="h-5 w-5" />}
            title="No tables on this page"
            description={`Page ${currentPage} did not contain structured financial or general tables.`}
          />
        ) : (
          <div className="space-y-4">
            {extraction.tables.map((table) => (
              <TablePreviewCard key={table.id} table={table} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Charts & Images */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-slate-500" />
          <h3 className="text-sm font-semibold text-slate-900">
            Charts &amp; Embedded Images (
            {extraction.charts.length + extraction.images.length})
          </h3>
        </div>

        {extraction.charts.length === 0 && extraction.images.length === 0 ? (
          <EmptyState
            icon={<ImageIcon className="h-5 w-5" />}
            title="No charts or embedded images on this page"
            description={`No chart or image assets were extracted on Page ${currentPage}.`}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {extraction.charts.map((chart) => (
              <ChartAssetCard
                key={chart.id}
                documentId={extraction.document.id}
                chart={chart}
              />
            ))}
            {extraction.images.map((img) => (
              <ImageAssetCard
                key={img.id}
                documentId={extraction.document.id}
                image={img}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
