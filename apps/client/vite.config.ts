import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';
import { VitePWA } from 'vite-plugin-pwa';
import packageJson from './package.json';

// `docker compose up --build` makes a production build for local dev and for
// self-hosting alike, so the build can't tell them apart without this flag.
const isDevVersion = process.env.POLKA_DEV === 'true';
const appName = isDevVersion ? 'Polka Dev' : 'Polka';
const iconName = isDevVersion ? 'icon-dev' : 'icon';
const iconUrl = `/${iconName}.svg`;

// Browsers and iOS cache icons by address, so without a hash in it "Add to Home
// Screen" can keep offering the previous image after the icon changes.
function versionedIcon(fileName: string): string {
  const content = readFileSync(new URL(`./public/${fileName}`, import.meta.url));
  const hash = createHash('sha256').update(content).digest('hex').slice(0, 8);
  return `${fileName}?v=${hash}`;
}

const smallIcon = versionedIcon(`${iconName}-192.png`);
const largeIcon = versionedIcon(`${iconName}-512.png`);

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
    __APP_ICON_URL__: JSON.stringify(iconUrl),
  },
  plugins: [
    solid(),
    {
      name: 'polka-app-identity',
      transformIndexHtml: () => [
        {
          tag: 'link',
          attrs: { rel: 'icon', type: 'image/svg+xml', href: iconUrl },
          injectTo: 'head',
        },
        { tag: 'title', children: appName, injectTo: 'head' },
        // iOS prefers this over the manifest's icons for the home screen.
        {
          tag: 'link',
          attrs: { rel: 'apple-touch-icon', href: `/${smallIcon}` },
          injectTo: 'head',
        },
      ],
    },
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: appName,
        short_name: appName,
        description: 'E-book reader for EPUB and FB2 files',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: smallIcon, sizes: '192x192', type: 'image/png' },
          {
            src: largeIcon,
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
