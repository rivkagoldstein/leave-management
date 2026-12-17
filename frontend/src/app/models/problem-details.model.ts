/** RFC 7807 error body returned by the API. */
export interface ProblemDetails {
  title: string;
  status: number;
  detail?: string;
}

/** ASP.NET Core validation error body: field name to its error messages. */
export interface ValidationProblemDetails extends ProblemDetails {
  errors: Record<string, string[]>;
}
