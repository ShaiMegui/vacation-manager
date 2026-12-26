import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

// The browser only ever talks to this server, so the session cookie stays same-origin and CEF's
// CORS headers, which leave out PATCH, never come into play.
const proxy = {
  "/api": {
    target: process.env.API_URL ?? "http://localhost:8888",
    rewrite: (path: string) => path.replace(/^\/api/, ""),
  },
};

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { proxy },
  preview: { proxy },
});
