"use client";

import { createTheme, MantineProvider, type MantineColorsTuple } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

/** globals.css のアクセント色（#1f3a8a）に合わせた Mantine のカラーパレット */
const ink: MantineColorsTuple = [
  "#eef2fb",
  "#dce3f4",
  "#b5c3e8",
  "#8ba1dc",
  "#6884d1",
  "#5272cb",
  "#4568c9",
  "#3657b2",
  "#2d4da0",
  "#1f3a8a",
];

export const mantineTheme = createTheme({
  primaryColor: "ink",
  primaryShade: 9,
  colors: { ink },
  fontFamily: 'var(--font-noto), "Hiragino Sans", system-ui, sans-serif',
  fontFamilyMonospace: "var(--font-mono-num), ui-monospace, monospace",
  defaultRadius: "md",
  cursorType: "pointer",
});

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 5 * 60 * 1000, refetchOnWindowFocus: false },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <MantineProvider theme={mantineTheme} defaultColorScheme="light">
        <ModalsProvider>
          <Notifications position="bottom-right" />
          {children}
        </ModalsProvider>
      </MantineProvider>
    </QueryClientProvider>
  );
}
