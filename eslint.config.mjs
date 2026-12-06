import js from "@eslint/js";
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import prettier from "eslint-config-prettier/flat";

export default [
	{
		ignores: ["**/*.js", "vendor/**", "node_modules/**/*", "eslint.config.mjs"],
	},
	js.configs.recommended,
	...typescriptEslint.configs["flat/recommended-type-checked"],
	prettier,
	{
		languageOptions: {
			ecmaVersion: 2022,
			sourceType: "module",

			parserOptions: {
				tsconfigRootDir: import.meta.dirname,
				project: ["./tsconfig.json"],
			},
		},

		rules: {
			"@typescript-eslint/no-unused-vars": [
				"error",
				{
					argsIgnorePattern: "^_",
					varsIgnorePattern: "^_",
				},
			],

			"@typescript-eslint/no-misused-promises": [
				"error",
				{
					checksVoidReturn: false,
				},
			],
			"@typescript-eslint/prefer-promise-reject-errors": [
				"error",
				{
					allowEmptyReject: true,
				},
			],
		},
	},
];
