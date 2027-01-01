import type { ReactNode } from 'react';
import { Nav } from './Nav';
import { Footer } from './Footer';

interface LayoutProps {
  /** Page heading, shown in the honey band under the nav. */
  title?: string;
  lead?: string;
  children: ReactNode;
}

/** Standard page chrome: honey band with nav and heading, content, footer. */
export function Layout({ title, lead, children }: LayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="bg-honey">
        <Nav />
        {title && (
          <div className="mx-auto max-w-[1200px] px-6 pb-14 pt-8 md:pb-20 md:pt-12">
            <h1 className="title">{title}</h1>
            {lead && <p className="mt-4 max-w-2xl text-xl">{lead}</p>}
          </div>
        )}
      </div>
      <main className="flex-1 px-6 py-16 md:py-20">{children}</main>
      <Footer />
    </div>
  );
}
