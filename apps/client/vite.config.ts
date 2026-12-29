import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';
import { VitePWA } from 'vite-plugin-pwa';
import packageJson from './package.json';

// `docker compose up --build` makes a production build for local dev and for
// self-hosting alike, so the build can't tell them apart without this flag.
const isDevVersion = process.env.POLKA_DEV === 'true';
const iconName = isDevVersion ? 'icon-dev' : 'icon';
const iconUrl = `/${iconName}.svg`;

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
    __APP_ICON_URL__: JSON.stringify(iconUrl),
  },
  plugins: [
    solid(),
    {
      name: 'polka-tab-icon',
      transformIndexHtml: () => [
        {
          tag: 'link',
          attrs: { rel: 'icon', type: 'image/svg+xml', href: iconUrl },
          injectTo: 'head',
        },
      ],
    },
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Polka',
        short_name: 'Polka',
        description: 'E-book reader for EPUB and FB2 files',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: `${iconName}-192.png`, sizes: '192x192', type: 'image/png' },
          {
            src: `${iconName}-512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^\/api\/.*/,
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
});
