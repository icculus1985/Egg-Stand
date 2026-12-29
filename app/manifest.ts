import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Porch N Pasture',
    short_name: 'Porch N Pasture',
    description: 'Find and reserve fresh local eggs and produce from neighborhood farm stands.',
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
