import { defineConfig } from "@playwright/test";
export default defineConfig({
  use: {
    baseURL: process.env.DEMO_URL || "http://127.0.0.1:3018/",
    channel: process.env.EDGE ? "msedge" : undefined,
  },
  webServer: process.env.DEMO_URL
    ? undefined
    : {
        command: "node build/server/main.js",
        env: { PORT: "3018" },
        url: "http://127.0.0.1:3018/api/order.json",
      },
});
