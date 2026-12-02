import { QueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

const isAxios = (err: unknown): err is AxiosError =>
  err instanceof AxiosError || (err as any)?.isAxiosError === true;

const shouldRetry = (failureCount: number, error: unknown): boolean => {
  if (failureCount >= 2) return false;
  if (isAxios(error)) {
    const status = error.response?.status;
    if (status === 401 || status === 403 || status === 404 || status === 422)
      return false;
    if (status && status >= 400 && status < 500) return false;
  }
  return true;
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      retry: shouldRetry,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});
