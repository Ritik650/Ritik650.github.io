import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

// client:intent hydrates the command palette on first use instead of on page load.
const intentDirective = {
  name: "client-intent",
  hooks: {
    "astro:config:setup": ({ addClientDirective }) => {
      addClientDirective({ name: "intent", entrypoint: "./src/directives/intent.ts" });
    },
  },
};

export default defineConfig({
  site: "https://ritik650.github.io",
  trailingSlash: "ignore",
  integrations: [react(), intentDirective],
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: { exclude: ["@duckdb/duckdb-wasm"] },
  },
});
