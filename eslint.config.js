import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  // video-build & hostinger_deploy_bundle hold encrypted HLS segments (*.ts = MPEG-TS, not TypeScript)
  // Haqdara_Website/dist and Haqdara_Website/node_modules are prebuilt/vendor artifacts
  globalIgnores(['dist', 'video-build', 'hostinger_deploy_bundle', 'Haqdara_Website/dist', 'Haqdara_Website/node_modules']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
  },
])
