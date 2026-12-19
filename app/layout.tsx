import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import BottomNav from '../components/BottomNav';
import ChatWidget from '../components/ChatWidget';
import { LocaleProvider } from '../components/LocaleProvider';
import TelegramMiniAppProvider from '../components/TelegramMiniAppProvider';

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
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="afterInteractive"
        />
        <LocaleProvider>
          <TelegramMiniAppProvider>
            {children}
            <ChatWidget />
            <BottomNav />
          </TelegramMiniAppProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}