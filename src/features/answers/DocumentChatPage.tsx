import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  Eye,
  MessageSquareText,
  RotateCcw,
  Send,
  ShieldAlert,
  Trash2,
  User,
  XCircle,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { EmptyState } from "../../components/EmptyState.tsx";
import { StatusBadge } from "../../components/StatusBadge.tsx";
import { ApiClientError } from "../../services/api.ts";
import {
  fetchDocumentById,
  fetchDocuments,
} from "../../services/documents.api.ts";
import { askQuestion } from "../../services/questions.api.ts";
import type {
  AskQuestionRequest,
  QuestionAnsweringResult,
} from "../../types/api.ts";
import { formatDateTime } from "../../utils/format.ts";
import { CitationCard } from "./CitationCard.tsx";
import { FinancialGroundingPanel } from "./FinancialGroundingPanel.tsx";

type ContentTypeFilter = "" | "NARRATIVE" | "FINANCIAL_TABLE" | "CHART" | "IMAGE";

interface ChatTurnError {
  status?: number;
  message: string;
  fieldErrors?: Record<string, string[] | undefined>;
}

interface ChatTurn {
  id: string;
  question: string;
  requestPayload: AskQuestionRequest;
  createdAt: string;
  status: "pending" | "success" | "error";
  result?: QuestionAnsweringResult;
  error?: ChatTurnError;
}

const SAMPLE_QUESTIONS = [
  "What are the key topics summarized in the uploaded documents?",
  "What were total assets and total liabilities?",
  "What values are reported in the main table?",
  "What was the SpaceX Mars launch budget in 2030?",
];

function formatHttpErrorHeading(status?: number): string {
  if (status === 400) return "Validation Error (HTTP 400)";
  if (status === 403) return "Access Denied (HTTP 403)";
  if (status === 429) return "Gemini Quota Exceeded (HTTP 429)";
  if (status === 499) return "Request Canceled";
  if (status === 503) return "Retrieval / Service Unavailable (HTTP 503)";
  return "Request Failed";
}

export function DocumentChatPage() {
  const { id: routeDocumentId } = useParams<{ id?: string }>();

  const [questionInput, setQuestionInput] = useState("");
  const [selectedDocumentId, setSelectedDocumentId] = useState("");
  const [contentType, setContentType] = useState<ContentTypeFilter>("");
  const [pageFilterInput, setPageFilterInput] = useState("");
  const [maxContextChunks, setMaxContextChunks] = useState(3);
  const [formValidationError, setFormValidationError] = useState<string | null>(
    null
  );
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Synchronous ref guards prevent rapid double-clicks on Send or Retry from overlapping.
  const inFlightLockRef = useRef(false);
  const activeAbortControllerRef = useRef<AbortController | null>(null);

  const docsQuery = useQuery({
    queryKey: ["documents"],
    queryFn: fetchDocuments,
  });

  const scopedDocQuery = useQuery({
    queryKey: ["documents", routeDocumentId],
    queryFn: () => fetchDocumentById(routeDocumentId!),
    enabled: Boolean(routeDocumentId),
  });

  const askMutation = useMutation({
    mutationFn: ({
      payload,
      signal,
    }: {
      turnId: string;
      payload: AskQuestionRequest;
      signal: AbortSignal;
    }) => askQuestion(payload, { signal }),
    onSuccess: (data, variables) => {
      setTurns((prev) =>
        prev.map((t) =>
          t.id === variables.turnId
            ? { ...t, status: "success", result: data, error: undefined }
            : t
        )
      );
    },
    onError: (err, variables) => {
      const normalized =
        err instanceof ApiClientError
          ? {
              status: err.status,
              message: err.message,
              fieldErrors: err.fieldErrors,
            }
          : {
              message:
                err instanceof Error
                  ? err.message
                  : "Network error communicating with question-answering API.",
            };
      setTurns((prev) =>
        prev.map((t) =>
          t.id === variables.turnId
            ? { ...t, status: "error", error: normalized }
            : t
        )
      );
    },
    onSettled: () => {
      inFlightLockRef.current = false;
      activeAbortControllerRef.current = null;
      setElapsedSeconds(0);
    },
  });

  useEffect(() => {
    if (!askMutation.isPending) {
      return;
    }
    const startMs = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startMs) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [askMutation.isPending]);

  useEffect(() => {
    return () => {
      activeAbortControllerRef.current?.abort();
    };
  }, []);

  const effectiveDocumentId = routeDocumentId ?? (selectedDocumentId || undefined);
  const documents = docsQuery.data ?? [];

  const cancelActiveRequest = () => {
    activeAbortControllerRef.current?.abort();
  };

  const submitQuestion = (rawQuestion: string) => {
    if (askMutation.isPending || inFlightLockRef.current) {
      return;
    }
    setFormValidationError(null);
    const trimmed = rawQuestion.trim();
    if (!trimmed) {
      setFormValidationError("Please enter a question.");
      return;
    }
    if (trimmed.length > 1000) {
      setFormValidationError("Question cannot exceed 1000 characters.");
      return;
    }

    let parsedPage: number | undefined;
    if (pageFilterInput.trim()) {
      const pNum = Number(pageFilterInput.trim());
      if (!Number.isInteger(pNum) || pNum < 1 || pNum > 2000) {
        setFormValidationError("Page filter must be an integer between 1 and 2000.");
        return;
      }
      parsedPage = pNum;
    }

    const payload: AskQuestionRequest = {
      question: trimmed,
      ...(effectiveDocumentId ? { documentId: effectiveDocumentId } : {}),
      ...(contentType ? { contentType } : {}),
      ...(parsedPage !== undefined ? { pageNumber: parsedPage } : {}),
      maxContextChunks,
    };

    const controller = new AbortController();
    inFlightLockRef.current = true;
    activeAbortControllerRef.current = controller;

    const turnId = `turn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setTurns((prev) => [
      ...prev,
      {
        id: turnId,
        question: trimmed,
        requestPayload: payload,
        createdAt: new Date().toISOString(),
        status: "pending",
      },
    ]);
    setQuestionInput("");
    askMutation.mutate({ turnId, payload, signal: controller.signal });
  };

  const retryTurn = (turn: ChatTurn) => {
    if (askMutation.isPending || inFlightLockRef.current) return;
    const controller = new AbortController();
    inFlightLockRef.current = true;
    activeAbortControllerRef.current = controller;
    setTurns((prev) =>
      prev.map((t) =>
        t.id === turn.id ? { ...t, status: "pending", error: undefined } : t
      )
    );
    askMutation.mutate({
      turnId: turn.id,
      payload: turn.requestPayload,
      signal: controller.signal,
    });
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitQuestion(questionInput);
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitQuestion(questionInput);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Scoped Document Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {routeDocumentId ? (
              <Link
                to={`/documents/${routeDocumentId}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Document Viewer</span>
              </Link>
            ) : null}
            <h2 className="text-base font-semibold text-slate-900">
              {routeDocumentId
                ? `Document Chat: ${
                    scopedDocQuery.data?.originalName ?? routeDocumentId
                  }`
                : "AI Document Intelligence Chat"}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Grounded answers backed by hybrid vector + keyword retrieval, deterministic financial verification, and page citations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {routeDocumentId ? (
            <>
              <Link
                to={`/documents/${routeDocumentId}/extracted`}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Extracted Content</span>
              </Link>
              <Link
                to="/chat"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                All Documents Chat
              </Link>
            </>
          ) : null}

          <button
            type="button"
            disabled={turns.length === 0 || askMutation.isPending}
            onClick={() => setTurns([])}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Conversation</span>
          </button>
        </div>
      </div>

      {/* Retrieval Filters */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Document Scope
          </label>
          {routeDocumentId ? (
            <div className="mt-1 truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
              {scopedDocQuery.data?.originalName ?? routeDocumentId}
            </div>
          ) : (
            <select
              value={selectedDocumentId}
              onChange={(e) => setSelectedDocumentId(e.target.value)}
              aria-label="Filter by document"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-slate-400 focus:outline-none"
            >
              <option value="">
                All local documents ({documents.length})
              </option>
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.originalName} ({d.status})
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Content Type
          </label>
          <select
            value={contentType}
            onChange={(e) => setContentType(e.target.value as ContentTypeFilter)}
            aria-label="Filter by content type"
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-slate-400 focus:outline-none"
          >
            <option value="">All content types</option>
            <option value="NARRATIVE">NARRATIVE</option>
            <option value="FINANCIAL_TABLE">FINANCIAL_TABLE</option>
            <option value="CHART">CHART</option>
            <option value="IMAGE">IMAGE</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Specific Page (Optional)
          </label>
          <input
            type="number"
            min={1}
            max={2000}
            value={pageFilterInput}
            onChange={(e) => setPageFilterInput(e.target.value)}
            placeholder="Any page"
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs tabular-nums text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Max Context Chunks
          </label>
          <select
            value={maxContextChunks}
            onChange={(e) => setMaxContextChunks(Number(e.target.value))}
            aria-label="Max context chunks"
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-slate-400 focus:outline-none"
          >
            {[3, 5, 8, 10, 15, 20].map((val) => (
              <option key={val} value={val}>
                Top {val} chunks
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Conversation History */}
      <div className="space-y-4">
        {turns.length === 0 ? (
          <EmptyState
            icon={<MessageSquareText className="h-5 w-5" />}
            title="Ask a question about your uploaded documents"
            description="Questions run hybrid semantic + keyword retrieval and display exact page citations and verification statuses."
            action={
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {SAMPLE_QUESTIONS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setQuestionInput(sample)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 hover:border-slate-300 hover:bg-white"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            }
          />
        ) : (
          turns.map((turn) => (
            <div key={turn.id} className="space-y-3">
              {/* User Question Bubble */}
              <div className="flex justify-end">
                <div className="max-w-3xl rounded-xl bg-slate-900 px-4 py-3 text-sm text-white">
                  <div className="flex items-center gap-2 text-[11px] text-slate-300">
                    <User className="h-3.5 w-3.5" />
                    <span>Question · {formatDateTime(turn.createdAt)}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap leading-relaxed">
                    {turn.question}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-slate-300">
                    {turn.requestPayload.documentId ? (
                      <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono">
                        doc: {turn.requestPayload.documentId.slice(0, 8)}...
                      </span>
                    ) : (
                      <span className="rounded bg-white/10 px-1.5 py-0.5">
                        All documents
                      </span>
                    )}
                    {turn.requestPayload.contentType ? (
                      <span className="rounded bg-white/10 px-1.5 py-0.5">
                        type: {turn.requestPayload.contentType}
                      </span>
                    ) : null}
                    {turn.requestPayload.pageNumber ? (
                      <span className="rounded bg-white/10 px-1.5 py-0.5">
                        page: {turn.requestPayload.pageNumber}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* AI Answer / Pending / Error Card */}
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                {turn.status === "pending" ? (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600">
                      <div className="flex items-center gap-2">
                        <Bot className="h-4 w-4 animate-pulse text-slate-700" />
                        <span>
                          Retrieving evidence, reranking, and running local Qwen 3.5 CPU inference + verification ({elapsedSeconds}s elapsed — complex multi-table queries may take 2–5 minutes)...
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={cancelActiveRequest}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <XCircle className="h-3.5 w-3.5 text-slate-500" />
                        <span>Cancel</span>
                      </button>
                    </div>
                    <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                    <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
                  </div>
                ) : turn.status === "error" && turn.error ? (
                  <div className="space-y-2 text-sm text-rose-800" role="alert">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold">
                        <ShieldAlert className="h-4 w-4 text-rose-600" />
                        <span>{formatHttpErrorHeading(turn.error.status)}</span>
                      </div>
                      <button
                        type="button"
                        disabled={askMutation.isPending}
                        onClick={() => retryTurn(turn)}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Retry</span>
                      </button>
                    </div>
                    <p className="text-rose-700">{turn.error.message}</p>
                    {turn.error.fieldErrors ? (
                      <ul className="list-disc pl-5 text-xs text-rose-700">
                        {Object.entries(turn.error.fieldErrors).map(
                          ([field, msgs]) =>
                            msgs && msgs.length > 0 ? (
                              <li key={field}>
                                <span className="font-mono font-medium">
                                  {field}
                                </span>
                                : {msgs.join(", ")}
                              </li>
                            ) : null
                        )}
                      </ul>
                    ) : null}
                  </div>
                ) : turn.result ? (
                  <div className="space-y-4">
                    {/* Verification & Provider Status Badges */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                        <Bot className="h-4 w-4 text-slate-500" />
                        <span>Assistant Response</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {turn.result.isVerified ? (
                          <StatusBadge label="Verified" tone="success" />
                        ) : (
                          <StatusBadge label="Unverified" tone="warning" />
                        )}

                        <StatusBadge
                          label={
                            turn.result.isCitationValid
                              ? "Citations Valid"
                              : "Citations Invalid"
                          }
                          tone={turn.result.isCitationValid ? "success" : "danger"}
                        />

                        {turn.result.insufficientEvidence ? (
                          <StatusBadge
                            label="Insufficient Evidence"
                            tone="warning"
                          />
                        ) : null}

                        {turn.result.generationUnavailable ? (
                          <StatusBadge
                            label="Gemini Quota Unavailable"
                            tone="danger"
                          />
                        ) : null}

                        {turn.result.answerProvider ? (
                          <StatusBadge
                            label={`Provider: ${turn.result.answerProvider}`}
                            tone="neutral"
                          />
                        ) : null}

                        <StatusBadge
                          label={`Rerank: ${turn.result.rerankingStrategy}`}
                          tone="neutral"
                        />
                      </div>
                    </div>

                    {/* Explicit Warning Banner when Generation Unavailable or Unverified */}
                    {turn.result.generationUnavailable ? (
                      <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                        <span>
                          LLM answer generation is temporarily unavailable (Gemini quota/service error). Retrieved source evidence cards below remain grounded and inspectable.
                        </span>
                      </div>
                    ) : !turn.result.isVerified &&
                      !turn.result.insufficientEvidence ? (
                      <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                        <span>
                          This response did not pass full end-to-end verification. Review the cited source pages and grounding details below before relying on it.
                        </span>
                      </div>
                    ) : turn.result.isVerified ? (
                      <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          All citations, numerical grounding, and evidence checks passed.
                        </span>
                      </div>
                    ) : null}

                    {/* Answer Prose */}
                    <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                      {turn.result.answer}
                    </div>

                    {/* Source Citation Cards */}
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <div className="text-xs font-semibold text-slate-700">
                        Source Citations ({turn.result.sources.length})
                      </div>
                      {turn.result.sources.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          No matching source chunks returned for this query.
                        </p>
                      ) : (
                        <div className="grid gap-2.5 md:grid-cols-2">
                          {turn.result.sources.map((src) => (
                            <CitationCard
                              key={`${turn.id}-${src.sourceId}`}
                              source={src}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Financial Grounding & Deterministic Calculations */}
                    <FinancialGroundingPanel
                      verifiedCalculations={turn.result.verifiedCalculations}
                      numericalGrounding={turn.result.numericalGrounding}
                      verificationErrors={turn.result.verificationErrors}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Chat Composer */}
      <form
        onSubmit={handleFormSubmit}
        className="sticky bottom-4 space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        {formValidationError ? (
          <div className="text-xs font-medium text-rose-600" role="alert">
            {formValidationError}
          </div>
        ) : null}

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
          <textarea
            rows={2}
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            onKeyDown={handleTextareaKeyDown}
            disabled={askMutation.isPending}
            maxLength={1050}
            placeholder="Ask a question about narrative text, financial balances, or extracted tables... (Enter to send, Shift+Enter for new line)"
            className="min-h-[60px] flex-1 resize-y rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={askMutation.isPending || !questionInput.trim()}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
            <span>{askMutation.isPending ? "Asking..." : "Send"}</span>
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>
            Scoped to local operator workspace (`local:org / local:operator`)
          </span>
          <span className="tabular-nums">
            {questionInput.trim().length} / 1000
          </span>
        </div>
      </form>
    </div>
  );
}
