type ErrorBody = { error?: { code?: string; message?: string; fields?: Record<string, string> } };

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

type Options = { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown };

// A full page load on purpose, so nothing from the old user stays in memory
export function goToLogin() {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/login");
}

// Every request to the API goes through here
export async function api<T = void>(path: string, { method = "GET", body }: Options = {}) {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Could not connect. Check that the dashboard is running.");
  }

  if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T;

  // The session ended, or this user was switched off
  if (res.status === 401 && window.location.pathname !== "/login") {
    goToLogin();
  }

  // When the API is not running, the reply is not JSON
  const data: ErrorBody | null = await res.json().catch(() => null);
  throw new ApiError(
    res.status,
    data?.error?.message ?? "The API did not answer. Check that it is running.",
    data?.error?.fields,
  );
}
