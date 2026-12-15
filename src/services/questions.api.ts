import type {
  ApiSuccessResponse,
  AskQuestionRequest,
  QuestionAnsweringResult,
} from "../types/api.ts";
import { apiClient, normalizeApiError } from "./api.ts";

export const QUESTION_ASK_TIMEOUT_MS = 600_000;

export async function askQuestion(
  payload: AskQuestionRequest,
  options: { signal?: AbortSignal } = {}
): Promise<QuestionAnsweringResult> {
  try {
    const response = await apiClient.post<ApiSuccessResponse<QuestionAnsweringResult>>(
      "/questions/ask",
      payload,
      { timeout: QUESTION_ASK_TIMEOUT_MS, signal: options.signal }
    );
    return response.data.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}
