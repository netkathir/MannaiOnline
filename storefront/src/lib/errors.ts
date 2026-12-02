export type ErrorCode =
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED";

export interface FieldError {
  readonly field: string;
  readonly message: string;
}

export class AppError extends Error {
  constructor(
    message: string,
    readonly code: ErrorCode,
    readonly fieldErrors: readonly FieldError[] = [],
  ) {
    super(message);
    this.name = "AppError";
  }
}

export type ActionResult<T = void> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly message: string; readonly fieldErrors?: readonly FieldError[] };
