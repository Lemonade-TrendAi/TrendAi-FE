import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@mock": fileURLToPath(new URL("./mock", import.meta.url)),
    },
  },
  server: {
    // /api 요청을 백엔드로 대신 전달한다 (CORS 회피). 서버 주소가 바뀌면 target만 고치면 된다.
    proxy: {
      "/api": {
        target: "http://43.201.150.115:8080",
        changeOrigin: true,
      },
    },
  },
});
