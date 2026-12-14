import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Inbox,
  Mail,
  Paperclip,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/EmptyState.tsx";
import { ErrorBanner } from "../../components/ErrorBanner.tsx";
import {
  CardGridSkeleton,
  TableSkeleton,
} from "../../components/LoadingSkeleton.tsx";
import { StatusBadge } from "../../components/StatusBadge.tsx";
import { fetchHealthStatus } from "../../services/api.ts";
import { fetchDocuments } from "../../services/documents.api.ts";
import { fetchEmails } from "../../services/emails.api.ts";
import { formatDateTime, getStatusTone } from "../../utils/format.ts";

export function DashboardPage() {
  const healthQuery = useQuery({
    queryKey: ["system", "health"],
    queryFn: fetchHealthStatus,
    refetchInterval: 30_000,
    retry: 0,
  });

  const emailsQuery = useQuery({
    queryKey: ["emails"],
    queryFn: fetchEmails,
    refetchInterval: (query) => {
      const items = query.state.data ?? [];
      const active = items.some(
        (e) => e.status === "PROCESSING" || e.scanStatus === "SCANNING"
      );
      return active ? 4_000 : false;
    },
  });

  const documentsQuery = useQuery({
    queryKey: ["documents"],
    queryFn: fetchDocuments,
    refetchInterval: (query) => {
      const items = query.state.data ?? [];
      const active = items.some((d) => d.status === "PROCESSING");
      return active ? 4_000 : false;
    },
  });

  const emails = emailsQuery.data ?? [];
  const documents = documentsQuery.data ?? [];

  const totalAttachments = emails.reduce(
    (sum, email) => sum + email.attachments.length,
    0
  );
  const completedDocs = documents.filter((d) => d.status === "COMPLETED").length;
  const processingDocs = documents.filter(
    (d) => d.status === "PROCESSING" || d.status === "PENDING"
  ).length;
  const failedDocs = documents.filter((d) => d.status === "FAILED").length;
  const recentEmails = emails.slice(0, 5);

  const isLoadingStats = emailsQuery.isLoading || documentsQuery.isLoading;

  return (
    <div className="space-y-6">
      {/* Header & Quick Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Local Operator Workspace
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Monitor EML ingestion, security scans, PDF extraction, and document readiness.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/inbox"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Inbox className="h-4 w-4" />
            <span>Upload &amp; Inbox</span>
          </Link>
          <Link
            to="/documents"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileText className="h-4 w-4" />
            <span>Documents</span>
          </Link>
        </div>
      </div>

      {/* Backend Health Card */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-medium text-slate-900">
              Backend Service Health
            </div>
            <div className="text-xs text-slate-500">
              {healthQuery.isSuccess
                ? `${healthQuery.data.message} (env: ${healthQuery.data.environment})`
                : healthQuery.isLoading
                  ? "Checking /api/health..."
                  : "Unable to reach backend API at /api/health."}
            </div>
          </div>
        </div>
        {healthQuery.isSuccess && healthQuery.data.success ? (
          <StatusBadge label="Healthy" tone="success" />
        ) : healthQuery.isLoading ? (
          <StatusBadge label="Checking" tone="neutral" />
        ) : (
          <StatusBadge label="Unavailable" tone="danger" />
        )}
      </div>

      {emailsQuery.isError ? (
        <ErrorBanner
          title="Failed to load email metrics"
          message={emailsQuery.error.message}
          onRetry={() => void emailsQuery.refetch()}
        />
      ) : null}

      {documentsQuery.isError ? (
        <ErrorBanner
          title="Failed to load document metrics"
          message={documentsQuery.error.message}
          onRetry={() => void documentsQuery.refetch()}
        />
      ) : null}

      {/* KPI Metrics */}
      {isLoadingStats ? (
        <CardGridSkeleton count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-500">
              <span>Total Emails</span>
              <Mail className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">
              {emails.length}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Canonical EML records in workspace
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-500">
              <span>Total Attachments</span>
              <Paperclip className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">
              {totalAttachments}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Extracted across uploaded emails
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-500">
              <span>Total Documents</span>
              <FileText className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">
              {documents.length}
            </div>
            <div className="mt-1 flex flex-wrap gap-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                {completedDocs} completed
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-blue-600" />
                {processingDocs} active
              </span>
              <span className="inline-flex items-center gap-1">
                <XCircle className="h-3.5 w-3.5 text-rose-600" />
                {failedDocs} failed
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-500">
              <span>Completed PDFs</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">
              {completedDocs}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Ready for inspection &amp; Q&amp;A
            </div>
          </div>
        </div>
      )}

      {/* Recent Uploaded Emails */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Recent Uploaded Emails
          </h3>
          <Link
            to="/inbox"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <span>View all in Inbox</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {emailsQuery.isLoading ? (
          <TableSkeleton rows={4} />
        ) : recentEmails.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-5 w-5" />}
            title="No emails uploaded yet"
            description="Upload one or more .eml files from the Inbox to inspect attachments and extract documents."
            action={
              <Link
                to="/inbox"
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                Upload EML Files
              </Link>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <ul className="divide-y divide-slate-100">
              {recentEmails.map((email) => (
                <li
                  key={email.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/inbox/${email.id}`}
                      className="block truncate text-sm font-medium text-slate-900 hover:underline"
                    >
                      {email.subject || email.originalName || "(No subject)"}
                    </Link>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span>From: {email.from || "Unknown sender"}</span>
                      <span>{email.attachments.length} attachment(s)</span>
                      <span>
                        {formatDateTime(email.receivedAt ?? email.createdAt)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      label={email.scanStatus}
                      tone={getStatusTone(email.scanStatus)}
                    />
                    <StatusBadge
                      label={email.status}
                      tone={getStatusTone(email.status)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
