import { QueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

function shouldRetryRequest(failureCount: number, error: unknown) {
  const status = (error as AxiosError).response?.status;
  const isRetryable = status == null || status >= 500;
  return failureCount < 2 && isRetryable;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: shouldRetryRequest,
    },
    mutations: {
      retry: 0,
    },
  },
});
