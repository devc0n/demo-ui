// @ts-check
import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import angular from 'angular-eslint';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

// No stylistic presets: formatting belongs to Prettier.
export default defineConfig(
  {
    ignores: [
      'dist/',
      '.angular/',
      'coverage/',
      'reports/',
      '.stryker-tmp/',
      '.claude/',
      'storybook-static/',
    ],
  },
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
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/prefer-output-emitter-ref': 'error',
      // AGENTS.md rules, each message names the replacement.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Decorator Property[key.name="standalone"]',
          message:
            'Remove `standalone`: components, directives and pipes are standalone by default.',
        },
        {
          selector: 'Decorator Property[key.name="changeDetection"][value.property.name="OnPush"]',
          message: 'Remove `changeDetection: OnPush`: OnPush is the default in Angular v22+.',
        },
        {
          selector: 'Decorator[expression.callee.name=/^Host(Binding|Listener)$/]',
          message:
            'Use the `host` object of @Component/@Directive instead of @HostBinding/@HostListener.',
        },
        {
          selector: 'CallExpression[callee.property.name="mutate"]',
          message: 'Do not `mutate` signals: use `update()` or `set()`.',
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@angular/common',
              importNames: ['CommonModule'],
              message:
                'Import only the directives/pipes the template uses (e.g. AsyncPipe, DatePipe).',
            },
            {
              name: '@angular/common',
              importNames: ['NgClass'],
              message: 'Use `[class]` / `[class.x]` bindings instead of ngClass.',
            },
            {
              name: '@angular/common',
              importNames: ['NgStyle'],
              message: 'Use `[style]` / `[style.x]` bindings instead of ngStyle.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/prefer-ngsrc': 'error',
      '@angular-eslint/template/prefer-class-binding': 'error',
      '@angular-eslint/template/prefer-style-binding': 'error',
    },
  },
);
