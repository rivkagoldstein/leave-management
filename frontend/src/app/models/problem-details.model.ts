/** RFC 7807 error body returned by the API. */
export interface ProblemDetails {
  title: string;
  status: number;
  detail?: string;
}
