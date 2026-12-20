import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "local-workspace-entry",
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          if (request.url === "/" || request.url?.startsWith("/?")) {
            response.writeHead(302, { Location: "/local.html" });
            response.end();
            return;
          }
          next();
        });
      },
    },
  ],
  server: { host: "127.0.0.1" },
});
