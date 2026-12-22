import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App";
import { FlowProvider } from "./lib/flow";
import "./index.css";

// Hash routing for the hosted preview (no server rewrites there); normal routing on Vercel.
const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Router>
      <FlowProvider>
        <App />
      </FlowProvider>
    </Router>
  </StrictMode>
);
