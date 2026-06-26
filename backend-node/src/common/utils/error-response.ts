export type ErrorDetail = {
  field: string;
  message: string;
};

export type ErrorResponse = {
  code: string;
  message: string;
  errors?: ErrorDetail[];
  detail?: unknown;
};

export function buildErrorResponse(code: string, message: string, errors?: ErrorDetail[]): ErrorResponse {
  if (errors && errors.length > 0) {
    return { code, message, errors };
  }
  return { code, message };
}
