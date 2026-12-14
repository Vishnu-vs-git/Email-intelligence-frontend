import axios from "axios";
import type {
  ApiSuccessResponse,
  DeleteEmailResult,
  EmailDetailRecord,
  EmailListItem,
  MultiEmlBatchUploadResult,
  ProcessEmailResult,
  UploadEmlBatchOutcome,
} from "../types/api.ts";
import { apiClient, normalizeApiError } from "./api.ts";

export async function fetchEmails(): Promise<EmailListItem[]> {
  try {
    const response = await apiClient.get<ApiSuccessResponse<EmailListItem[]>>("/emails");
    return response.data.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export async function fetchEmailById(emailId: string): Promise<EmailDetailRecord> {
  try {
    const response = await apiClient.get<ApiSuccessResponse<EmailDetailRecord>>(
      `/emails/${emailId}`
    );
    return response.data.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export interface UploadEmlProgressEvent {
  percent: number;
  loaded: number;
  total: number;
}

export async function uploadEmlFiles(
  files: File[],
  options: {
    autoProcess?: boolean;
    onProgress?: (progress: UploadEmlProgressEvent) => void;
  } = {}
): Promise<UploadEmlBatchOutcome> {
  try {
    const formData = new FormData();
    if (files.length === 1) {
      formData.append("email", files[0]);
    } else {
      for (const file of files) {
        formData.append("emails", file);
      }
    }

    const totalFileBytes = files.reduce((sum, f) => sum + f.size, 0);

    const response = await apiClient.post<ApiSuccessResponse<MultiEmlBatchUploadResult>>(
      "/emails/upload",
      formData,
      {
        timeout: 120_000,
        params: options.autoProcess ? { autoProcess: "true" } : undefined,
        onUploadProgress: (evt) => {
          if (!options.onProgress) return;
          const total = evt.total && evt.total > 0 ? evt.total : totalFileBytes;
          const percent = total > 0 ? Math.min(100, Math.round((evt.loaded / total) * 100)) : 0;
          options.onProgress({ percent, loaded: evt.loaded, total });
        },
      }
    );

    return {
      httpStatus: response.status,
      success: response.data.success,
      message: response.data.message ?? "EML upload completed.",
      batch: response.data.data,
    };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 422) {
      const payload = error.response.data as
        | { success?: boolean; message?: string; data?: MultiEmlBatchUploadResult }
        | undefined;
      if (payload?.data && Array.isArray(payload.data.items)) {
        return {
          httpStatus: 422,
          success: false,
          message: payload.message ?? "All submitted EML files failed validation.",
          batch: payload.data,
        };
      }
    }
    throw normalizeApiError(error);
  }
}

export async function processEmail(
  emailId: string,
  options: { pages?: string; sync?: boolean } = {}
): Promise<ApiSuccessResponse<ProcessEmailResult>> {
  try {
    const response = await apiClient.post<ApiSuccessResponse<ProcessEmailResult>>(
      `/emails/${emailId}/process`,
      options.pages ? { pages: options.pages } : {},
      {
        timeout: 180_000,
        params: options.sync ? { sync: "true" } : undefined,
      }
    );
    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export async function deleteEmail(
  emailId: string
): Promise<ApiSuccessResponse<DeleteEmailResult>> {
  try {
    const response = await apiClient.delete<ApiSuccessResponse<DeleteEmailResult>>(
      `/emails/${emailId}`
    );
    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}
