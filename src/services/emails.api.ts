import type {
  ApiSuccessResponse,
  EmailDetailRecord,
  EmailListItem,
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

export async function uploadEmlFiles(
  files: File[],
  options: {
    autoProcess?: boolean;
    onProgress?: (percent: number) => void;
  } = {}
): Promise<ApiSuccessResponse<unknown>> {
  try {
    const formData = new FormData();
    if (files.length === 1) {
      formData.append("email", files[0]);
    } else {
      for (const file of files) {
        formData.append("emails", file);
      }
    }

    const response = await apiClient.post<ApiSuccessResponse<unknown>>(
      "/emails/upload",
      formData,
      {
        params: options.autoProcess ? { autoProcess: "true" } : undefined,
        onUploadProgress: (evt) => {
          if (options.onProgress && evt.total && evt.total > 0) {
            options.onProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        },
      }
    );
    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export async function processEmail(
  emailId: string,
  options: { pages?: string; sync?: boolean } = {}
): Promise<ApiSuccessResponse<Record<string, unknown>>> {
  try {
    const response = await apiClient.post<ApiSuccessResponse<Record<string, unknown>>>(
      `/emails/${emailId}/process`,
      options.pages ? { pages: options.pages } : {},
      { params: options.sync ? { sync: "true" } : undefined }
    );
    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export async function deleteEmail(emailId: string): Promise<ApiSuccessResponse<unknown>> {
  try {
    const response = await apiClient.delete<ApiSuccessResponse<unknown>>(
      `/emails/${emailId}`
    );
    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}
