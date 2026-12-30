
import js from "@eslint/js";
import globals from "globals";

export default [
    {
        files: ["js/**/*.js"],
        languageOptions: {
            ecmaVersion: "latest",
            sourceType: "script",
            globals: {
                ...globals.browser,
                API_BASE_URL: "readonly",
            },
        },
        rules: {
            ...js.configs.recommended.rules,
        },
    },
    {
        files: ["js/config.js"],
        rules: {
            "no-redeclare": "off",
            "no-unused-vars": "off",
        },
    },
];
