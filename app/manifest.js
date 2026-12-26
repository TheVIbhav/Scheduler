export default function manifest() {
  return {
    name: 'Vibhav ka Calendar',
    short_name: 'Vibhav ka Calendar',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#2563eb',
    icons: [192, 512].map((s) => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })),
  };
}
