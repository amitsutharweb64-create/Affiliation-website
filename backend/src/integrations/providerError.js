/** code: NOT_CONFIGURED | AUTH | NOT_ELIGIBLE | RATE_LIMIT | BAD_REQUEST | UNAVAILABLE */
export class ProviderError extends Error {
  constructor(code, message, status) {
    super(message);
    this.code = code;
    this.status = status;
  }
}
/** These affect every request, so a job should stop instead of trying the next item. */
export const stopsJob = (error) => ['NOT_CONFIGURED', 'AUTH', 'NOT_ELIGIBLE', 'RATE_LIMIT'].includes(error.code);
