import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { createHtmlPlugin } from 'vite-plugin-html'

const __dirname = dirname(fileURLToPath(import.meta.url))

/**
 * Rewrites trailing-slash directory requests (e.g. `/privacy/`) to `/privacy/index.html`
 * before `vite-plugin-html` runs history fallback in the Vite dev server.
 */
function trailingSlashHtmlPlugin() {
  return {
    name: 'trailing-slash-html',
    enforce: 'pre',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [pathname, query] = (req.url || '').split('?')
        if (pathname && pathname !== '/' && pathname.endsWith('/')) {
          const rewritten = `${pathname}index.html${query ? `?${query}` : ''}`
          req.url = rewritten
          if (req.originalUrl) {
            req.originalUrl = rewritten
          }
        }
        next()
      })
    },
  }
}

/**
 * Prevents light/dark theme flash (FOUC) by setting `data-theme` synchronously in <head>.
 */
function injectThemeHead() {
  return {
    name: 'inject-theme-head',
    enforce: 'post',
    transformIndexHtml() {
      return [
        {
          tag: 'script',
          attrs: {},
          children: `
            (function () {
              try {
                var theme = localStorage.getItem('theme') || 'light'
                document.documentElement.setAttribute('data-theme', theme)
              } catch (e) {
                document.documentElement.setAttribute('data-theme', 'light')
              }
            })()
          `,
          injectTo: 'head',
        },
      ]
    },
  }
}

/**
 * Prevents language blink by hiding translatable text (`data-loading`) before first paint
 * whenever `?lang=` or `localStorage.lang` resolves to a non-English supported locale.
 */
function injectI18nHead() {
  return {
    name: 'inject-i18n-head',
    enforce: 'post',
    transformIndexHtml() {
      return [
        {
          tag: 'style',
          attrs: {},
          children: 'html[data-loading] [data-i18n]{visibility:hidden;}',
          injectTo: 'head',
        },
        {
          tag: 'script',
          attrs: {},
          children: `
            (function () {
              try {
                var supported = ['en', 'fr', 'de', 'es', 'it', 'pt-br', 'pt-pt', 'zh', 'ja', 'ko']
                // Legacy code: old ?lang=pt links and saved preferences map to pt-pt
                var normalize = function (lang) { return lang === 'pt' ? 'pt-pt' : lang }
                var urlLang = normalize(new URLSearchParams(window.location.search).get('lang'))
                var lang = supported.indexOf(urlLang) !== -1 ? urlLang : normalize(localStorage.getItem('lang'))
                if (lang && lang !== 'en' && supported.indexOf(lang) !== -1) {
                  document.documentElement.lang = lang
                  document.documentElement.setAttribute('data-loading', '')
                }
              } catch (e) {}
            })()
          `,
          injectTo: 'head',
        },
      ]
    },
  }
}

export default defineConfig({
  base: '/',
  root: '.',
  build: {
    outDir: './dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        privacy: resolve(__dirname, 'privacy/index.html'),
      },
    },
    minify: 'terser',
    terserOptions: {
      compress: {
        passes: 3,
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.info', 'console.debug', 'console.warn'],
        unsafe: true,
        unsafe_arrows: true,
        unsafe_comps: true,
        unsafe_Function: true,
        unsafe_math: true,
        unsafe_symbols: true,
        unsafe_proto: true,
        hoist_funs: true,
        hoist_vars: true,
        sequences: true,
        dead_code: true,
      },
      mangle: {
        toplevel: true,
      },
      format: {
        comments: false,
        ascii_only: true,
      },
    },
  },
  plugins: [
    trailingSlashHtmlPlugin(),
    injectThemeHead(),
    injectI18nHead(),
    createHtmlPlugin({
      minify: {
        removeComments: true,
        collapseWhitespace: true,
        removeRedundantAttributes: true,
        useShortDoctype: true,
        removeEmptyAttributes: true,
        minifyCSS: true,
        minifyJS: true,
      },
    }),
  ],
})
