import type {
  ApiSuccessResponse,
  AskQuestionRequest,
  QuestionAnsweringResult,
} from "../types/api.ts";
import { apiClient, normalizeApiError } from "./api.ts";

export async function askQuestion(
  payload: AskQuestionRequest
): Promise<QuestionAnsweringResult> {
  try {
    const response = await apiClient.post<ApiSuccessResponse<QuestionAnsweringResult>>(
      "/questions/ask",
      payload,
      { timeout: 120_000 }
    );
    return response.data.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}
