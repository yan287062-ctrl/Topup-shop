import type { Metadata } from 'next';
import './globals.css';
import BottomNav from '../components/BottomNav';
import ChatWidget from '../components/ChatWidget';
import { LocaleProvider } from '../components/LocaleProvider';

export const metadata: Metadata = {
  title: 'Paing Gyi Shop',
  description: 'Fast, reliable, and automated 24/7 gaming top-up store.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#2B090C] text-[#EFE3C8]">
        <LocaleProvider>
          {children}
          <ChatWidget />
          <BottomNav />
        </LocaleProvider>
      </body>
    </html>
  );
}