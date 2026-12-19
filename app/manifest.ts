import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Fresh Local Eggs',
    short_name: 'Egg Stand',
    description: 'Reserve fresh local eggs and farm stand goods, pay at pickup.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fafaf9',
    theme_color: '#059669',
    icons: [
      {
        src: '/icon',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}
