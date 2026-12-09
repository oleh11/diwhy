import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.diwhy.app",
  appName: "DiWHY",
  webDir: "dist",
  server: { androidScheme: "https" },
};

export default config;
