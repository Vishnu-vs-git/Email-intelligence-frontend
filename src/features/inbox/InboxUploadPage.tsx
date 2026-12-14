import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Eye,
  Inbox,
  Play,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "../../components/ConfirmDialog.tsx";
import { EmptyState } from "../../components/EmptyState.tsx";
import { ErrorBanner } from "../../components/ErrorBanner.tsx";
import { TableSkeleton } from "../../components/LoadingSkeleton.tsx";
import { StatusBadge } from "../../components/StatusBadge.tsx";
import {
  deleteEmail,
  fetchEmails,
  processEmail,
} from "../../services/emails.api.ts";
import type { EmailListItem, EmailProcessingStatus } from "../../types/api.ts";
import { formatDateTime, getStatusTone } from "../../utils/format.ts";
import { EmlUploader } from "./EmlUploader.tsx";

type StatusFilter = "ALL" | EmailProcessingStatus;

export function InboxUploadPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [activeProcessId, setActiveProcessId] = useState<string | null>(null);
  const [emailToDelete, setEmailToDelete] = useState<EmailListItem | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const emailsQuery = useQuery({
    queryKey: ["emails"],
    queryFn: fetchEmails,
    refetchInterval: (query) => {
      const list = query.state.data ?? [];
      const hasActive = list.some(
        (email) =>
          email.status === "PROCESSING" ||
          email.scanStatus === "SCANNING" ||
          email.attachments.some(
            (att) =>
              att.scanStatus === "SCANNING" ||
              att.document?.status === "PROCESSING"
          )
      );
      return hasActive ? 4_000 : false;
    },
  });

  const processMutation = useMutation({
    mutationFn: (emailId: string) => processEmail(emailId),
    onMutate: (emailId) => {
      setActiveProcessId(emailId);
      setActionFeedback(null);
    },
    onSuccess: (res) => {
      setActionFeedback({
        tone: "success",
        text: `${res.message ?? "Email processing triggered."} (${res.data.mode})`,
      });
      void queryClient.invalidateQueries({ queryKey: ["emails"] });
      void queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (err) => {
      setActionFeedback({ tone: "error", text: err.message });
    },
    onSettled: () => {
      setActiveProcessId(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (emailId: string) => deleteEmail(emailId),
    onSuccess: (res) => {
      setEmailToDelete(null);
      const orphanCount = res.data.deletedOrphanDocumentIds.length;
      const retainedCount = res.data.retainedDocumentIds.length;
      setActionFeedback({
        tone: "success",
        text: `Email deleted (${orphanCount} orphan document(s) removed, ${retainedCount} shared document(s) retained).`,
      });
      void queryClient.invalidateQueries({ queryKey: ["emails"] });
      void queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (err) => {
      setActionFeedback({ tone: "error", text: err.message });
    },
  });

  const emails = emailsQuery.data ?? [];
  const queryNorm = searchTerm.trim().toLowerCase();
  const filteredEmails = emails.filter((email) => {
    if (statusFilter !== "ALL" && email.status !== statusFilter) {
      return false;
    }
    if (!queryNorm) return true;
    const subjectMatch = (email.subject ?? email.originalName ?? "")
      .toLowerCase()
      .includes(queryNorm);
    const senderMatch = (email.from ?? "").toLowerCase().includes(queryNorm);
    return subjectMatch || senderMatch;
  });

  return (
    <div className="space-y-6">
      <EmlUploader />

      {actionFeedback ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            actionFeedback.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
          role="status"
        >
          {actionFeedback.text}
        </div>
      ) : null}

      {/* Inbox Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by subject or sender..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            aria-label="Filter emails by status"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-400 focus:outline-none"
          >
            <option value="ALL">All statuses ({emails.length})</option>
            <option value="UPLOADED">Uploaded</option>
            <option value="PROCESSING">Processing</option>
            <option value="COMPLETED">Completed</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => void emailsQuery.refetch()}
          disabled={emailsQuery.isFetching}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${emailsQuery.isFetching ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </button>
      </div>

      {emailsQuery.isError ? (
        <ErrorBanner
          title="Failed to load inbox"
          message={emailsQuery.error.message}
          onRetry={() => void emailsQuery.refetch()}
        />
      ) : null}

      {/* Email List */}
      {emailsQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : filteredEmails.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title={
            emails.length === 0 ? "Your Inbox is empty" : "No matching emails"
          }
          description={
            emails.length === 0
              ? "Upload an .eml file above to start security scanning, attachment extraction, and document indexing."
              : "Try clearing the search query or changing the status filter."
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Sender</th>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3">Received</th>
                <th className="px-4 py-3 text-center">Attachments</th>
                <th className="px-4 py-3 text-center">Occurrences</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmails.map((email) => {
                const isProcessingThis = activeProcessId === email.id;
                const recipients =
                  email.to.length > 0 ? email.to.join(", ") : "—";

                return (
                  <tr key={email.id} className="hover:bg-slate-50/70">
                    <td className="max-w-xs px-4 py-3">
                      <Link
                        to={`/inbox/${email.id}`}
                        className="block truncate font-medium text-slate-900 hover:underline"
                      >
                        {email.subject || "(No subject)"}
                      </Link>
                      <div className="truncate text-xs text-slate-400">
                        {email.originalName}
                      </div>
                    </td>
                    <td className="max-w-[180px] truncate px-4 py-3 text-slate-700">
                      {email.from || "—"}
                    </td>
                    <td className="max-w-[180px] truncate px-4 py-3 text-slate-600">
                      {recipients}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(email.receivedAt ?? email.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums text-slate-700">
                      {email.attachments.length}
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums text-slate-700">
                      {email.uploadOccurrences.length}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge
                          label={email.status}
                          tone={getStatusTone(email.status)}
                        />
                        <StatusBadge
                          label={email.scanStatus}
                          tone={getStatusTone(email.scanStatus)}
                        />
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/inbox/${email.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Details</span>
                        </Link>
                        <button
                          type="button"
                          disabled={
                            isProcessingThis ||
                            email.scanStatus !== "CLEAN" ||
                            email.status === "PROCESSING"
                          }
                          onClick={() => processMutation.mutate(email.id)}
                          title={
                            email.scanStatus !== "CLEAN"
                              ? "Only CLEAN emails can be processed"
                              : "Process email attachments"
                          }
                          className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>{isProcessingThis ? "Running" : "Process"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEmailToDelete(email)}
                          className="inline-flex items-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Delete email ${email.subject || email.originalName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(emailToDelete)}
        title="Delete Email Record"
        description={
          emailToDelete
            ? `Delete "${emailToDelete.subject || emailToDelete.originalName}"? Orphaned documents referencing only this email will be cleaned up, while shared documents remain preserved.`
            : ""
        }
        confirmLabel="Delete Email"
        destructive
        busy={deleteMutation.isPending}
        onCancel={() => setEmailToDelete(null)}
        onConfirm={() => {
          if (emailToDelete) {
            deleteMutation.mutate(emailToDelete.id);
          }
        }}
      />
    </div>
  );
}
