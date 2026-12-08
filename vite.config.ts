import { defineConfig } from "vite";

export default defineConfig({
  server: {
    port: 3000,
    open: true,
  },
  optimizeDeps: {
    include: ["@babylonjs/core", "@babylonjs/loaders", "@babylonjs/materials"],
  },
  build: {
    chunkSizeWarningLimit: 2500,
  },
});