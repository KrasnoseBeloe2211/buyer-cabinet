import { defineConfig } from "@playwright/test";
export default defineConfig({
  use: {
    baseURL: process.env.DEMO_URL || "http://127.0.0.1:3027/",
    channel: process.env.EDGE ? "msedge" : undefined,
  },
  webServer: process.env.DEMO_URL
    ? undefined
    : {
        command: "node build/server/main.js",
        env: { PORT: "3027" },
        url: "http://127.0.0.1:3027/api/order.json",
      },
});
