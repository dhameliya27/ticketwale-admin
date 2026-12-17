export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function request<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    redirect: "error",
    cache: "no-store",
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      typeof body?.message === "string"
        ? body.message
        : "Could not complete the request. Check the backend connection.",
      response.status,
    );
  }
  if (body?.success !== true) {
    throw new ApiError(
      "The configured backend did not return a website API response.",
      503,
    );
  }
  return body.data as T;
}
