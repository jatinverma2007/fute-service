import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Preload the fonts used above the fold, so text is drawn in its final typeface instead of
// swapping (and shifting the layout) once React has rendered and the browser discovers them.
const PRELOAD_FONTS = [/source-sans-3-latin-wght-normal-.*\.woff2$/, /cormorant-garamond-latin-500-normal-.*\.woff2$/, /cormorant-garamond-latin-600-normal-.*\.woff2$/]

function preloadFonts() {
  return {
    name: 'pcd-preload-fonts',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html
        const files = Object.keys(ctx.bundle).filter((f) => PRELOAD_FONTS.some((re) => re.test(f)))
        return { html, tags: files.map((f) => ({ tag: 'link', injectTo: 'head-prepend', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${f}`, crossorigin: '' } })) }
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), preloadFonts()],
  // The Three.js scene (~137 kB gzipped) is lazy-loaded after the sign-in page is idle, so it never blocks first paint.
  build: { chunkSizeWarningLimit: 600 },
  server: { port: 5173, proxy: { '/api': 'http://127.0.0.1:8000' } },
})
