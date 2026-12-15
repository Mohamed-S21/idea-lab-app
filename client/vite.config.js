import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development, Vite forwards /api to the Express server.
// So the browser sees ONE site (localhost:5173), exactly like on Vercel in production,
// and the session cookie works the same way in both cases.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:4000",
    },
  },
});
