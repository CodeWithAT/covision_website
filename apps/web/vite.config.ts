import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'

export default defineConfig({
  resolve: {
    alias: {
      '@covision/shared': fileURLToPath(new URL('../../packages/shared/src/index.ts', import.meta.url)),
      zod: fileURLToPath(new URL('./node_modules/zod', import.meta.url)),
    },
  },
  plugins: [
    tanstackStart(),
    viteReact(),
    tailwindcss(),
    nitro({
      vercel: {
        functions: {
          runtime: 'nodejs24.x',
        },
      },
    }),
  ],
})
