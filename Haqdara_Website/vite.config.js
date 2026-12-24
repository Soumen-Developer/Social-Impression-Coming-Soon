import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  // without a .env file the address is simply left empty
  if (loadEnv(mode, process.cwd()).VITE_SITE_URL === undefined) process.env.VITE_SITE_URL = ''
  // relative paths, so the build works on a domain, a subdomain or in a folder such as /haqdara/
  return { base: './', plugins: [react()], build: { assetsInlineLimit: 2048 } }
})
