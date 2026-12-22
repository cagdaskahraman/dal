import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { loadEnv, type HtmlTagDescriptor, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Uygulama yalnız kendi dosyalarını yükler. `connect-src 'self'`: kayıtlar başka bir adrese gönderilemez. */
const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' data: blob:", "font-src 'self'",
  "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'", "base-uri 'none'", "form-action 'none'",
].join('; ');

const meta = (attrs: Record<string, string>, injectTo: HtmlTagDescriptor['injectTo'] = 'head'): HtmlTagDescriptor => ({ tag: 'meta', attrs, injectTo });

/** Yalnız yayın sürümünde: güvenlik ilkesi ve bağlantı paylaşılınca çıkan ön izleme. */
function yayin(): Plugin {
  const site = loadEnv('production', '.', 'SITE_').SITE_URL?.replace(/\/*$/, '/');
  return {
    name: 'dal-yayin',
    apply: 'build',
    transformIndexHtml: () => [
      // Betiklerden önce gelmeli
      meta({ 'http-equiv': 'Content-Security-Policy', content: CSP }, 'head-prepend'),
      meta({ name: 'referrer', content: 'no-referrer' }),
      meta({ property: 'og:type', content: 'website' }),
      meta({ property: 'og:locale', content: 'tr_TR' }),
      meta({ property: 'og:title', content: 'Dal: sigarayı bırakma uygulaması' }),
      meta({ property: 'og:description', content: 'İçmediğin her dal, ağacında bir çiçek açar.' }),
      // Ön izleme görseli tam adres ister, o yüzden adres bilinmeden eklenmez
      ...(site ? [
        meta({ property: 'og:url', content: site }),
        meta({ property: 'og:image', content: `${site}paylasim.png` }),
        meta({ name: 'twitter:card', content: 'summary_large_image' }),
      ] : []),
    ],
  };
}

export default defineConfig({
  base: './',
  plugins: [
    react(),
    yayin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], globIgnores: ['paylasim.png'] },
      manifest: {
        name: 'Dal: sigarayı bırak',
        short_name: 'Dal',
        description: 'İçmediğin her dal, ağacında bir çiçek açar.',
        lang: 'tr',
        categories: ['health', 'lifestyle'],
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#1c3fa3',
        theme_color: '#1c3fa3',
        shortcuts: [{ name: 'Krizdeyim', url: './#kriz', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] }],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'] },
});
