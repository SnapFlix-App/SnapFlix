"use client";

import { PropsWithChildren } from "react";
import { HeroUIProvider, ToastProvider } from "@heroui/react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppProgressProvider as ProgressProvider } from "@bprogress/next";
import { useRouter } from "next/navigation";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 60 * 5, // 5 hours cache
      gcTime: 1000 * 60 * 60 * 6, // 6 hours memory persistence
      refetchOnWindowFocus: false, // Prevents heavy reload spikes when switching windows/tabs
      refetchOnReconnect: false,
      retry: 1,
    },
  },
});

export default function Providers({ children }: PropsWithChildren) {
  const { push } = useRouter();

  return (
    <QueryClientProvider client={queryClient}>
      <HeroUIProvider navigate={push}>
        <ToastProvider
          placement="top-right"
          maxVisibleToasts={1}
          toastOffset={10}
          toastProps={{
            shouldShowTimeoutProgress: true,
            timeout: 5000,
            classNames: {
              content: "mr-7",
              closeButton:
                "opacity-100 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-auto",
            },
          }}
        />
        <NextThemesProvider attribute="class" defaultTheme="dark" enableSystem>
          <ProgressProvider options={{ showSpinner: false }} color="#E50914">
            {children}
          </ProgressProvider>
        </NextThemesProvider>
      </HeroUIProvider>
    </QueryClientProvider>
  );
}
