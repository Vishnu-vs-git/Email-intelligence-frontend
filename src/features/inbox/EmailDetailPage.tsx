import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  Mail,
  Paperclip,
  Play,
  Trash2,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmDialog } from "../../components/ConfirmDialog.tsx";
import { EmptyState } from "../../components/EmptyState.tsx";
import { ErrorBanner } from "../../components/ErrorBanner.tsx";
import { TableSkeleton } from "../../components/LoadingSkeleton.tsx";
import { StatusBadge } from "../../components/StatusBadge.tsx";
import {
  deleteEmail,
  fetchEmailById,
  processEmail,
} from "../../services/emails.api.ts";
import {
  formatBytes,
  formatDateTime,
  getStatusTone,
} from "../../utils/format.ts";

export function EmailDetailPage() {
  const { emailId } = useParams<{ emailId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const emailQuery = useQuery({
    queryKey: ["emails", emailId],
    queryFn: () => fetchEmailById(emailId!),
    enabled: Boolean(emailId),
    refetchInterval: (query) => {
      const email = query.state.data;
      if (!email) return false;
      const active =
        email.status === "PROCESSING" ||
        email.scanStatus === "SCANNING" ||
        email.attachments.some(
          (att) =>
            att.scanStatus === "SCANNING" ||
            att.document?.status === "PROCESSING"
        );
      return active ? 4_000 : false;
    },
  });

  const processMutation = useMutation({
    mutationFn: () => processEmail(emailId!),
    onSuccess: (res) => {
      setFeedback({
        tone: "success",
        text: `${res.message ?? "Processing triggered."} (${res.data.mode})`,
      });
      void queryClient.invalidateQueries({ queryKey: ["emails", emailId] });
      void queryClient.invalidateQueries({ queryKey: ["emails"] });
      void queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (err) => {
      setFeedback({ tone: "error", text: err.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteEmail(emailId!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["emails"] });
      void queryClient.invalidateQueries({ queryKey: ["documents"] });
      navigate("/inbox", { replace: true });
    },
    onError: (err) => {
      setConfirmDeleteOpen(false);
      setFeedback({ tone: "error", text: err.message });
    },
  });

  if (emailQuery.isLoading) {
    return <TableSkeleton rows={6} />;
  }

  if (emailQuery.isError) {
    return (
      <div className="space-y-4">
        <Link
          to="/inbox"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Inbox</span>
        </Link>
        <ErrorBanner
          title="Unable to load email details"
          message={emailQuery.error.message}
          onRetry={() => void emailQuery.refetch()}
        />
      </div>
    );
  }

  const email = emailQuery.data;
  if (!email) {
    return (
      <EmptyState
        icon={<Mail className="h-5 w-5" />}
        title="Email not found"
        description="This email record may have been deleted or is outside the local operator workspace."
        action={
          <Link
            to="/inbox"
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white"
          >
            Back to Inbox
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/inbox"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Inbox</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={
              processMutation.isPending ||
              email.scanStatus !== "CLEAN" ||
              email.status === "PROCESSING"
            }
            onClick={() => processMutation.mutate()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Play className="h-3.5 w-3.5" />
            <span>
              {processMutation.isPending ? "Processing..." : "Process Email"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-rose-600 hover:border-rose-200 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {feedback ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Header Metadata Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {email.subject || "(No subject)"}
            </h2>
            <div className="mt-1 text-xs text-slate-500">
              File: {email.originalName}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge
              label={`Processing: ${email.status}`}
              tone={getStatusTone(email.status)}
            />
            <StatusBadge
              label={`Scan: ${email.scanStatus}`}
              tone={getStatusTone(email.scanStatus)}
            />
          </div>
        </div>

        <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
              From
            </dt>
            <dd className="mt-0.5 text-slate-800">{email.from || "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Received Date
            </dt>
            <dd className="mt-0.5 text-slate-800">
              {formatDateTime(email.receivedAt ?? email.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
              To
            </dt>
            <dd className="mt-0.5 break-all text-slate-800">
              {email.to.length > 0 ? email.to.join(", ") : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Message ID
            </dt>
            <dd className="mt-0.5 break-all font-mono text-xs text-slate-600">
              {email.messageId || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
              CC
            </dt>
            <dd className="mt-0.5 break-all text-slate-700">
              {email.cc.length > 0 ? email.cc.join(", ") : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
              BCC
            </dt>
            <dd className="mt-0.5 break-all text-slate-700">
              {email.bcc.length > 0 ? email.bcc.join(", ") : "—"}
            </dd>
          </div>
        </dl>

        {email.scanResult ? (
          <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-600">
            Scan Result: {email.scanResult}
          </div>
        ) : null}
      </div>

      {/* Body Preview */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-sm font-semibold text-slate-900">
          Email Body Preview
        </h3>
        {email.bodyText ? (
          <pre className="mt-3 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-100 bg-slate-50 p-4 font-sans text-sm leading-relaxed text-slate-700">
            {email.bodyText}
          </pre>
        ) : (
          <p className="mt-2 text-sm text-slate-500">
            No plain-text email body recorded. Trigger processing if this email has not been parsed yet.
          </p>
        )}
      </div>

      {/* Attachments */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-slate-500" />
            <h3 className="text-sm font-semibold text-slate-900">
              Attachments ({email.attachments.length})
            </h3>
          </div>
        </div>

        {email.attachments.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-slate-500">
            No attachments extracted for this email yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Filename</th>
                  <th className="px-4 py-3">MIME Type</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Security Scan</th>
                  <th className="px-4 py-3">Approval</th>
                  <th className="px-4 py-3">Linked Document</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {email.attachments.map((att) => (
                  <tr key={att.id}>
                    <td className="px-4 py-3 tabular-nums text-slate-500">
                      {att.attachmentIndex}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {att.originalName}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {att.detectedMimeType || att.mimeType || "—"}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-xs text-slate-600">
                      {formatBytes(att.fileSize)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={att.scanStatus}
                        tone={getStatusTone(att.scanStatus)}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={att.approvalStatus}
                        tone={getStatusTone(att.approvalStatus)}
                      />
                    </td>
                    <td className="px-4 py-3">
                      {att.document ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge
                            label={att.document.status}
                            tone={getStatusTone(att.document.status)}
                          />
                          <Link
                            to={`/documents/${att.document.id}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-900 underline"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>View Document</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {att.isPdf ? "Not linked yet" : "Non-PDF attachment"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Upload Occurrence History */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Upload Occurrence History ({email.uploadOccurrences.length})
          </h3>
        </div>
        {email.uploadOccurrences.length === 0 ? (
          <div className="px-6 py-6 text-sm text-slate-500">
            No upload occurrences recorded.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Uploaded Filename</th>
                  <th className="px-4 py-3">Deduplication</th>
                  <th className="px-4 py-3">Batch ID</th>
                  <th className="px-4 py-3">Uploaded At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {email.uploadOccurrences.map((occ) => (
                  <tr key={occ.id}>
                    <td className="px-4 py-2.5 font-medium text-slate-800">
                      {occ.uploadedFilename}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge
                        label={occ.deduplicated ? "Duplicate" : "Original"}
                        tone={occ.deduplicated ? "info" : "neutral"}
                      />
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-500">
                      {occ.batchId || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {formatDateTime(occ.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete Email Record"
        description={`Delete "${email.subject || email.originalName}"? Orphaned documents referencing only this email will be deleted cleanly, while shared documents are preserved.`}
        confirmLabel="Delete Email"
        destructive
        busy={deleteMutation.isPending}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}
