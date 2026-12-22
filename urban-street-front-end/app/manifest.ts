import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', name: 'รินหลิวชา', short_name: 'รินหลิวชา',
    description: 'ขายสินค้า จัดการเมนู และดูยอดขาย รินหลิวชา',
    lang: 'th', start_url: '/', scope: '/', display: 'standalone',
    background_color: '#F8F3EB', theme_color: '#F8F3EB',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/rin-app.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
    shortcuts: [
      { name: 'ขายสินค้า', url: '/' },
      { name: 'รายงานยอดขาย', url: '/dashboard' },
      { name: 'จัดการเมนู', url: '/menu' },
    ],
  };
}
