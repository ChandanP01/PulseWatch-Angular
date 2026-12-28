import { HttpErrorResponse } from '@angular/common/http';

export function extractErrorMessage(err: unknown, fallback = 'An error occurred'): string {
  if (err instanceof HttpErrorResponse) {
    return err.error?.error?.message || err.error?.message || err.message || fallback;
  }
  if (err instanceof Error) {
    return err.message || fallback;
  }
  return fallback;
}
