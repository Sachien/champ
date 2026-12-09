import js from "@eslint/js";
import globals from "globals";

export default [
  {
    files: ["src/**/*.js", "assets/styles/tailwind-config.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals.browser,
    },
    rules: js.configs.recommended.rules,
  },
];
