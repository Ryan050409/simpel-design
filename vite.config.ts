import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],

  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "translations",
              test: /[\\/]src[\\/]translations\.ts$/,
            },
          ],
        },
      },
    },
  },

  server: {
    watch: {
      ignored: ["**/FootballTracker.API/**"],
    },
  },
});