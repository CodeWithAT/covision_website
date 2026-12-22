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
      routeRules: {
        '/**': {
          headers: {
            'x-content-type-options': 'nosniff',
            'x-frame-options': 'SAMEORIGIN',
            'referrer-policy': 'strict-origin-when-cross-origin',
            'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
            'content-security-policy':
              "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'",
          },
        },
        '/preview/**': {
          headers: {
            'referrer-policy': 'no-referrer',
            'x-robots-tag': 'noindex, nofollow, noarchive',
          },
        },
        '/admin/**': {
          headers: {
            'cache-control': 'no-store, private, max-age=0',
            'referrer-policy': 'no-referrer',
            'x-robots-tag': 'noindex, nofollow, noarchive',
          },
        },
      },
      vercel: {
        functions: {
          runtime: 'nodejs24.x',
        },
      },
    }),
  ],
})
