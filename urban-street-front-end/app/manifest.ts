import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/?app=rin-liu-cha', name: 'รินหลิวชา', short_name: 'รินหลิวชา',
    description: 'ขายสินค้า จัดการเมนู และดูยอดขาย รินหลิวชา',
    lang: 'th', start_url: '/', scope: '/', display: 'standalone',
    background_color: '#F8F3EB', theme_color: '#F8F3EB',
    icons: [
      { src: '/pwa-icon-v6/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-icon-v6/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa-icon-v6/512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/rin-app.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
    shortcuts: [
      { name: 'ขายสินค้า', url: '/' },
      { name: 'รายงานยอดขาย', url: '/dashboard' },
      { name: 'จัดการเมนู', url: '/menu' },
    ],
  };
}
