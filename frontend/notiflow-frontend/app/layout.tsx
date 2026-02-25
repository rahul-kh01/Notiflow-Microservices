import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NotiFlow - Real-time Notifications',
  description: 'Event-driven notification system',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}