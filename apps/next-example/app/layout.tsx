import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import '@becket-ui/tokens/index.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/400.css';
import { defineBecketTheme } from '@becket-ui/tokens/theme';
import { theme } from './theme.mjs';

export const metadata: Metadata = {
  title: 'Becket UI — Next.js example',
  description: 'App Router consuming packed @becket-ui tarballs',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark">
      <body>
        {/* Unlayered :root wins over @layer tokens regardless of stylesheet order. */}
        <style
          dangerouslySetInnerHTML={{
            __html: defineBecketTheme(theme),
          }}
        />
        {children}
      </body>
    </html>
  );
}
