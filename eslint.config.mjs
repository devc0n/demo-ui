// @ts-check
import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import angular from 'angular-eslint';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

// No stylistic presets: formatting belongs to Prettier.
export default defineConfig(
  { ignores: ['dist/', '.angular/', 'coverage/', 'reports/', '.stryker-tmp/', '.claude/'] },
  {
    files: ['**/*.ts'],
    extends: [
      tseslint.configs.strictTypeChecked,
      angular.configs.tsRecommended,
      comments.recommended,
    ],
    languageOptions: { parserOptions: { projectService: true } },
    processor: angular.processInlineTemplates,
    rules: {
      '@eslint-community/eslint-comments/require-description': 'error',
      // Angular components/services are decorated classes that may legitimately be empty.
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
  },
);
