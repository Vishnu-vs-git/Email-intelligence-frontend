export interface ApiSuccessResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface ApiErrorPayload {
  success: false;
  message: string;
  errors?: Record<string, string[] | undefined>;
}

export interface HealthStatus {
  success: boolean;
  message: string;
  environment: string;
}

export interface UploadOccurrenceRecord {
  id: string;
  batchId: string | null;
  uploadedFilename: string;
  deduplicated: boolean;
  createdAt: string;
  declaredMimeType?: string | null;
  fileSize?: string | number;
}

export interface AttachmentSummary {
  id: string;
  attachmentIndex: number;
  originalName: string;
  mimeType: string | null;
  detectedMimeType: string | null;
  contentDisposition: string | null;
  isPdf: boolean;
  fileSize: number;
  fileHash: string;
  scanStatus: "PENDING" | "SCANNING" | "CLEAN" | "INFECTED" | "ERROR";
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  documentId: string | null;
  document: {
    id: string;
    status: DocumentProcessingStatus;
    pageCount: number | null;
    processedAt?: string | null;
  } | null;
}

export type EmailProcessingStatus =
  | "UPLOADED"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export type DocumentProcessingStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export interface EmailListItem {
  id: string;
  originalName: string;
  messageId: string | null;
  subject: string | null;
  from: string | null;
  to: string[];
  cc: string[];
  bcc: string[];
  receivedAt: string | null;
  status: EmailProcessingStatus;
  scanStatus: "PENDING" | "SCANNING" | "CLEAN" | "INFECTED" | "ERROR";
  createdAt: string;
  updatedAt: string;
  uploadOccurrences: UploadOccurrenceRecord[];
  attachments: AttachmentSummary[];
}

export interface EmailDetailRecord extends EmailListItem {
  bodyText: string | null;
  bodyHtml: string | null;
  scanResult: string | null;
}

export interface EmlUploadResult {
  id: string;
  uploadOccurrenceId: string;
  batchId: string | null;
  originalName: string;
  fileSize: number;
  fileHash: string;
  deduplicated: boolean;
  scanStatus: "CLEAN" | "INFECTED" | "ERROR" | "PENDING" | "SCANNING";
  status: string;
}

export interface MultiEmlBatchItemOutcome {
  originalName: string;
  success: boolean;
  result?: EmlUploadResult;
  error?: string;
}

export interface MultiEmlBatchUploadResult {
  batchId: string;
  totalSubmitted: number;
  succeededCount: number;
  failedCount: number;
  deduplicatedCount: number;
  items: MultiEmlBatchItemOutcome[];
  queuedJobs?: Array<{
    emailId: string;
    jobId?: string;
    idempotencyKey: string;
  }>;
}

export interface UploadEmlBatchOutcome {
  httpStatus: number;
  success: boolean;
  message: string;
  batch: MultiEmlBatchUploadResult;
}

export interface ProcessEmailResult {
  mode: "bullmq" | "synchronous";
  jobId?: string;
  idempotencyKey?: string;
  emailId?: string;
  status?: string;
  partialFailureCount?: number;
}

export interface DeleteEmailResult {
  emailId: string;
  deletedEmail: boolean;
  retainedDocumentIds: string[];
  deletedOrphanDocumentIds: string[];
}

export interface DocumentListItem {
  id: string;
  originalName: string;
  status: DocumentProcessingStatus;
  pageCount: number | null;
  processingError: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
  attachment: {
    id: string;
    emailId: string;
    scanStatus: string;
    approvalStatus: string;
    approvedAt: string | null;
  } | null;
  _count: {
    pages: number;
    tables: number;
    charts: number;
    images: number;
    jobs: number;
  };
}

export interface DocumentPageSummary {
  id: string;
  pageNumber: number;
  printedPageNumber: string | null;
  classification: string[];
  classificationConf: number | null;
  extractionMethod: string | null;
  extractionConfidence: number | null;
  extractionStatus: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  extractionError: string | null;
  _count: {
    chunks: number;
    tables: number;
    charts: number;
    images: number;
  };
}

export interface DocumentDetailRecord {
  id: string;
  originalName: string;
  status: DocumentProcessingStatus;
  pageCount: number | null;
  processingError: string | null;
  processedAt: string | null;
  metadata: Record<string, unknown> | null;
  attachment: {
    id: string;
    emailId: string;
    originalName: string;
    mimeType: string | null;
    scanStatus: string;
    approvalStatus: string;
    approvedAt: string | null;
  } | null;
  pages: DocumentPageSummary[];
}

export interface DocumentStatusRecord {
  id: string;
  originalName: string;
  status: DocumentProcessingStatus;
  pageCount: number | null;
  processingError: string | null;
  processedAt: string | null;
  updatedAt: string;
  pageStats: Array<{ extractionStatus: string; _count: { _all: number } }>;
  chunkStats: Array<{ embeddingStatus: string; _count: { _all: number } }>;
  jobs: Array<{
    id: string;
    jobType: string;
    status: string;
    attempts: number;
    error: string | null;
    startedAt: string | null;
    completedAt: string | null;
    createdAt: string;
  }>;
}

export interface NarrativeBlock {
  role?: string;
  text?: string;
  bbox?: number[];
  confidence?: number;
}

export interface ExtractedTableCell {
  text?: string | null;
  status?: string;
  confidence?: number;
  is_dash?: boolean;
  is_missing?: boolean;
  source?: string;
}

export interface ExtractedTableNote {
  text?: string;
  original_text?: string;
  note_type?: string;
  status?: string;
  ocr_confidence?: number;
  needs_review?: boolean;
}

export interface ExtractedTableRowRecord {
  id: string;
  rowNumber: number;
  yCoord: number;
  description: string;
  notes: ExtractedTableNote[] | null;
  cells: Record<string, ExtractedTableCell>;
  unassignedTokens: unknown;
  validationStatus: string;
  validationIssues: unknown;
}

export interface ExtractedTableRecord {
  id: string;
  tableKey: string;
  pageNumber: number;
  numColumns: number;
  headerLines: string[] | null;
  summary: {
    table_type?: string;
    column_labels?: string[];
    [key: string]: unknown;
  } | null;
  extractionMethod: string;
  rows: ExtractedTableRowRecord[];
}

export interface ExtractedChartRecord {
  id: string;
  chartKey: string;
  pageNumber: number;
  title: string;
  axisLabels: string[] | null;
  legendItems: string[] | null;
  dataLabels: string[] | null;
  rawText: string | null;
  confidence: number | null;
  needsReview: boolean;
}

export interface ExtractedImageRecord {
  id: string;
  imageKey: string;
  pageNumber: number;
  format: string;
  width: number;
  height: number;
  confidence: number | null;
}

export interface DocumentPageFullRecord {
  id: string;
  pageNumber: number;
  printedPageNumber: string | null;
  extractedText: string | null;
  classification: string[];
  classificationConf: number | null;
  extractionMethod: string | null;
  extractionConfidence: number | null;
  extractionStatus: string;
  width?: number | null;
  height?: number | null;
  rotation?: number | null;
  structuredContent: {
    narrative?: {
      extraction_method?: string;
      average_confidence?: number;
      blocks?: NarrativeBlock[];
      headings?: NarrativeBlock[];
    } | null;
    inspection?: Record<string, unknown> | null;
    routing?: Record<string, unknown> | null;
  } | null;
}

export interface DocumentExtractionRecord {
  document: {
    id: string;
    originalName: string;
    status: DocumentProcessingStatus;
    pageCount: number | null;
    metadata: Record<string, unknown> | null;
  };
  requestedPage?: number;
  pages: DocumentPageFullRecord[];
  tables: ExtractedTableRecord[];
  charts: ExtractedChartRecord[];
  images: ExtractedImageRecord[];
}

export interface ContextSource {
  sourceId: string;
  documentId: string;
  documentName: string;
  pageNumber: number;
  relevanceScore: number;
  contentType?: string;
  tableId?: string | null;
  tableType?: string | null;
  headingContext?: string | null;
  confidence?: number | null;
  snippet?: string;
}

export interface VerifiedCalculation {
  label: string;
  operation: string;
  sourceIds: string[];
  formattedResult: string;
  currency?: string | null;
  unit?: string | null;
  period: string | null;
  entity: string | null;
  isDerived?: boolean;
  operands: Array<{
    sourceId: string;
    rowLabel: string;
    columnLabel: string;
    rawSourceValue: string;
  }>;
}

export interface AskQuestionRequest {
  question: string;
  documentId?: string;
  contentType?: "NARRATIVE" | "FINANCIAL_TABLE" | "CHART" | "IMAGE";
  pageNumber?: number;
  maxContextChunks?: number;
}

export interface QuestionAnsweringResult {
  question: string;
  answer: string;
  isVerified: boolean;
  isCitationValid: boolean;
  insufficientEvidence: boolean;
  generationUnavailable?: boolean;
  rerankingStrategy: "fastembed" | "gemini" | "fallback";
  answerProvider?: "ollama" | "gemini" | "ollama_fallback" | "unavailable";
  sources: ContextSource[];
  verificationErrors: string[];
  verifiedCalculations: VerifiedCalculation[];
  numericalGrounding: {
    directFigures: string[];
    derivedFigures: string[];
    ungroundedFigures: string[];
  };
}
