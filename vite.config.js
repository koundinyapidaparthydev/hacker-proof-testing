import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { publicArchitecture } from './public-architecture.js'

export default defineConfig({
  plugins: [publicArchitecture(), viteSingleFile()],
  server: {
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.hackerproof/**', '**/*.sqlite*', '**/inbox/**'],
    },
  },
})
