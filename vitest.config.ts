import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "tests/**/*.test.ts",
      "shared/**/*.test.ts",
      "server/**/*.test.ts",
      "client/**/*.test.ts",
    ],
    exclude: ["node_modules/**", "dist/**", "evals/**", ".eval-tmp/**"],
    environment: "node",
  },
});
