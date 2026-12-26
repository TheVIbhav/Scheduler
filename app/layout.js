import './globals.css';

export const metadata = { title: 'Vibhav ka Calendar', icons: { apple: '/icon-192.png' } };
export const viewport = { width: 'device-width', initialScale: 1 };

export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
