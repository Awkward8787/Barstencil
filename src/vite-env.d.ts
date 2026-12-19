/// <reference types="vite/client" />

import type { LibraryData } from "./shared/persistence/library";

interface BarstencilBridge {
  library: {
    load: () => Promise<LibraryData>;
    save: (data: LibraryData) => Promise<LibraryData>;
  };
}

declare global {
  interface Window {
    barstencil?: BarstencilBridge;
  }
}

export {};
