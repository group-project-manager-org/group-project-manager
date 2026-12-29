import type { MetadataRoute } from 'next';

// Lets phones "Add to Home Screen". iPhones only allow device notifications for sites added this way.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Whatcha due in?',
    short_name: 'Whatcha due in?',
    description: 'Assign tasks. Track progress. Hit the deadline.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#0a0a0a',
    icons: [{ src: '/favicon.ico', sizes: 'any', type: 'image/x-icon' }],
  };
}
