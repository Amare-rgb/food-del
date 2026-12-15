export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"
).replace(/\/+$/, "");

export async function apiRequest<T>(
  path: string,
  token?: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        `Cannot reach the API at ${API_URL}. Check that the backend is running and NEXT_PUBLIC_API_URL matches its address.`
      );
    }
    throw error;
  }
  const text = await response.text();
  const payload: unknown = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const body = payload as { message?: string; error?: string } | null;
    throw new Error(
      body?.message || body?.error || `API request failed (${response.status})`
    );
  }

  return payload as T;
}

export function unwrapList<T>(payload: unknown, label: string): T[] {
  const root = payload as { data?: unknown } | null;
  const value = Array.isArray(payload) ? payload : root?.data;
  if (!Array.isArray(value)) {
    throw new Error(`Unexpected ${label} response from the API.`);
  }
  return value as T[];
}

export function unwrapObject<T>(payload: unknown, label: string): T {
  const root = payload as { data?: unknown } | null;
  const value = root?.data ?? payload;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Unexpected ${label} response from the API.`);
  }
  return value as T;
}
