/// <reference types="vite/client" />

import type { LibraryData } from "./shared/persistence/library";

interface BarstencilBridge {
  library: {
    load: () => Promise<{ data: LibraryData; warning: string | null }>;
    save: (data: LibraryData) => Promise<LibraryData>;
  };
  links: {
    openExternal: (url: string) => Promise<boolean>;
  };
}

declare global {
  interface Window {
    barstencil?: BarstencilBridge;
  }
}

export {};
