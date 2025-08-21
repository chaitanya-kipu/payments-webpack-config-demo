import { defineConfig, type UserConfig } from "vite";
import react from "@vitejs/plugin-react";
import { federation } from "@module-federation/vite";
import fs from 'fs';


// https://vite.dev/config/
export default defineConfig(({ command }) => {
  // Use environment variable for base URL, fallback to relative paths
  const baseUrl = process.env.VITE_MODULE_BASE_URL || (command === 'build' ? './' : '/');

  const config: UserConfig = {
    base: baseUrl,
    plugins: [
      react(),
      federation({
        name: "kipuPaymentsModules",
        filename: "remoteEntry.js",
        manifest: true,
        exposes: {
          "./TerminalPaymentForm": "./src/exports/TerminalPaymentForm",
          "./OnlinePaymentWithConfirmation": "./src/exports/OnlinePayment",
          "./OnlinePaymentWithCustomAmount": "./src/exports/OnlinePaymentWithCustomAmount",
          "./AccountManagement": "./src/exports/AccountManagement",
          "./CreateAccount": "./src/exports/CreateAccount",
          "./UpdateAccount": "./src/exports/UpdateAccount",
        },
        shared: {
          react: {
            singleton: true,
          },
          "react/": {
            singleton: true,
          },
          "react-dom": {
            singleton: true,
          },
        },
      }),
    ],
    build: {
      target: "es2020",
      minify: false,
      cssCodeSplit: true,
      rollupOptions: {
        output: {
          minifyInternalExports: false,
          format: 'system',
        },
      },
    },
  };

  // Server config for dev command
  if (command === 'serve') {
    config.server = {
      port: 5173,
      https: fs.existsSync('../localhost-key.pem') && fs.existsSync('../localhost.pem') ? {
        key: fs.readFileSync('../localhost-key.pem'),
        cert: fs.readFileSync('../localhost.pem'),
      } : undefined,
      host: true,
    };
  }

  return config;
});
