import axios from "axios";
import type { HealthStatus } from "../types/api.ts";

export class ApiClientError extends Error {
  readonly status?: number;
  readonly fieldErrors?: Record<string, string[] | undefined>;
  readonly isCanceled?: boolean;

  constructor(
    message: string,
    status?: number,
    fieldErrors?: Record<string, string[] | undefined>,
    isCanceled?: boolean
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.isCanceled = isCanceled;
  }
}

/**
 * Authentication-free Axios instance targeting the backend via `/api`
 * (proxied to localhost:5000 in Vite dev). No token storage or auth headers.
 */
export const apiClient = axios.create({
  baseURL: "/api",
  timeout: 60_000,
});

export function normalizeApiError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (axios.isCancel(error)) {
    return new ApiClientError("Request canceled by user.", 499, undefined, true);
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as
      | { message?: string; errors?: Record<string, string[] | undefined> }
      | undefined;
    const message =
      data?.message ||
      error.message ||
      "Unexpected error communicating with the backend API.";
    return new ApiClientError(message, status, data?.errors);
  }

  if (error instanceof Error) {
    return new ApiClientError(error.message);
  }

  return new ApiClientError("Unknown API error");
}

export async function fetchHealthStatus(): Promise<HealthStatus> {
  try {
    const response = await apiClient.get<HealthStatus>("/health");
    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}
