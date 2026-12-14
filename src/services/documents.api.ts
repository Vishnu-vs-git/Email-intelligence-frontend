import type {
  ApiSuccessResponse,
  DocumentDetailRecord,
  DocumentExtractionRecord,
  DocumentListItem,
  DocumentStatusRecord,
} from "../types/api.ts";
import { apiClient, normalizeApiError } from "./api.ts";

export async function fetchDocuments(): Promise<DocumentListItem[]> {
  try {
    const response = await apiClient.get<ApiSuccessResponse<DocumentListItem[]>>(
      "/documents"
    );
    return response.data.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export async function fetchDocumentById(
  documentId: string
): Promise<DocumentDetailRecord> {
  try {
    const response = await apiClient.get<ApiSuccessResponse<DocumentDetailRecord>>(
      `/documents/${documentId}`
    );
    return response.data.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export async function fetchDocumentStatus(
  documentId: string
): Promise<DocumentStatusRecord> {
  try {
    const response = await apiClient.get<ApiSuccessResponse<DocumentStatusRecord>>(
      `/documents/${documentId}/status`
    );
    return response.data.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export async function fetchDocumentExtraction(
  documentId: string,
  page?: number
): Promise<DocumentExtractionRecord> {
  try {
    const response = await apiClient.get<ApiSuccessResponse<DocumentExtractionRecord>>(
      `/documents/${documentId}/extraction`,
      { params: page !== undefined ? { page } : undefined }
    );
    return response.data.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export async function retryDocumentProcessing(
  documentId: string,
  options: { pages?: string; sync?: boolean } = {}
): Promise<ApiSuccessResponse<Record<string, unknown>>> {
  try {
    const response = await apiClient.post<ApiSuccessResponse<Record<string, unknown>>>(
      `/documents/${documentId}/retry`,
      options.pages ? { pages: options.pages } : {},
      { params: options.sync ? { sync: "true" } : undefined }
    );
    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export function getDocumentFileUrl(documentId: string): string {
  return `/api/documents/${encodeURIComponent(documentId)}/file`;
}

export function getDocumentAssetUrl(
  documentId: string,
  assetType: "chart" | "image",
  key: string
): string {
  return `/api/documents/${encodeURIComponent(documentId)}/assets/${assetType}/${encodeURIComponent(key)}`;
}
