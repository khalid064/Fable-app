import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.khalid064.fable",
  appName: "FABLE",
  webDir: "out",
  android: {
    // Keep the app on the secure HTTPS origin used by Capacitor's local server.
    androidScheme: "https",
  },
};

export default config;
