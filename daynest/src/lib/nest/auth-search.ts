export interface AuthSearch {
  next?: string;
  error?: string;
  error_description?: string;
}

export function authSearch(search: Record<string, unknown>): AuthSearch {
  const result: AuthSearch = {};
  for (const key of ["next", "error", "error_description"] as const) {
    const value = search[key];
    if (typeof value === "string") result[key] = value;
  }
  return result;
}
