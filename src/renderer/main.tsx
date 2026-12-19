import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { applyTheme } from "../shared/ui/tokens";
import "./styles.css";

applyTheme("dark");
const root = document.getElementById("root");
if (!root) throw new Error("Root missing");
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
