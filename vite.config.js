import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const SITE_ORIGIN = 'https://www.mobilelibraries.org'
const STATIC_ROUTES = ['accessibility', 'api', 'data', 'privacy']

const escapeHtmlAttr = value =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

const staticRoutesSeoPlugin = () => ({
  name: 'static-routes-seo',
  closeBundle () {
    const outDir = path.resolve('build')
    const indexPath = path.join(outDir, 'index.html')
    if (!fs.existsSync(indexPath)) return

    const locale = JSON.parse(
      fs.readFileSync(path.resolve('src/locales/en-GB.json'), 'utf8')
    )
    const template = fs.readFileSync(indexPath, 'utf8')

    for (const route of STATIC_ROUTES) {
      const seo = locale.seo?.[route]
      if (!seo) continue

      const canonicalUrl = `${SITE_ORIGIN}/${route}`
      const title = escapeHtmlAttr(seo.title)
      const description = escapeHtmlAttr(seo.description)

      const html = template
        .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
        .replace(
          /<meta name="description" content="[^"]*"\s*\/>/,
          `<meta name="description" content="${description}" />`
        )
        .replace(
          /<link rel="canonical" href="[^"]*"\s*\/>/,
          `<link rel="canonical" href="${canonicalUrl}" />`
        )
        .replace(
          /<meta property="og:url" content="[^"]*"\s*\/>/,
          `<meta property="og:url" content="${canonicalUrl}" />`
        )
        .replace(
          /<meta property="og:title" content="[^"]*"\s*\/>/,
          `<meta property="og:title" content="${title}" />`
        )
        .replace(
          /<meta property="og:description" content="[^"]*"\s*\/>/,
          `<meta property="og:description" content="${description}" />`
        )
        .replace(
          /<meta name="twitter:title" content="[^"]*"\s*\/>/,
          `<meta name="twitter:title" content="${title}" />`
        )
        .replace(
          /<meta name="twitter:description" content="[^"]*"\s*\/>/,
          `<meta name="twitter:description" content="${description}" />`
        )

      const routeDir = path.join(outDir, route)
      fs.mkdirSync(routeDir, { recursive: true })
      fs.writeFileSync(path.join(routeDir, 'index.html'), html)
    }
  }
})

export default defineConfig(() => {
  return {
    build: {
      outDir: 'build',
      rolldownOptions: {
        output: {
          manualChunks: id => {
            if (id.includes('node_modules/maplibre-gl')) return 'maplibre-gl'
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/react-router')
            ) {
              return 'react-vendor'
            }
            if (
              id.includes('node_modules/@mui/') ||
              id.includes('node_modules/@emotion/')
            ) {
              return 'mui-vendor'
            }
          }
        }
      }
    },
    plugins: [react(), staticRoutesSeoPlugin()],
    assetsInclude: ['**/*.md']
  }
})
