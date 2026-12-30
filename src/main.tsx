import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import "./index.css";
import { api } from "../convex/_generated/api";
import { reportFailure } from "./reportFailure";
import App from "./App.tsx";

const url = import.meta.env.VITE_CONVEX_URL;
const client = url ? new ConvexReactClient(url) : null;
if (client) {
  window.addEventListener("museum:failure", (e) => {
    const category = (e as CustomEvent).detail as Parameters<
      typeof reportFailure
    >[0];
    void client.mutation(api.monitoring.report, { category }).catch(() => {});
  });
  window.addEventListener("error", () => reportFailure("runtime"));
  window.addEventListener("unhandledrejection", () => reportFailure("promise"));
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {client ? (
      <ConvexProvider client={client}>
        <App connected />
      </ConvexProvider>
    ) : (
      <App connected={false} />
    )}
  </StrictMode>,
);
