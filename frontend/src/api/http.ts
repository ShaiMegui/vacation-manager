import axios, { isAxiosError } from "axios";

/** The session travels in an HttpOnly cookie that the browser adds by itself. */
export const http = axios.create({ baseURL: "/api" });

// The API refuses any write that is not JSON, and axios only sets that content type with a body.
http.interceptors.request.use((config) => {
  if (config.method !== "get") config.data ??= {};
  return config;
});

/** The API words its errors for the user. Anything else means it could not be reached. */
export function errorMessage(error: unknown): string {
  const message = isAxiosError(error) ? error.response?.data?.error?.message : undefined;
  return message ?? "The server cannot be reached. Check your connection and try again.";
}
