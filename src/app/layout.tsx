import type { Metadata } from "next";
import Link from "next/link";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Spielbridge: study and play football in Germany",
  description: "Spielbridge helps Indian footballers (18+) study in Germany and join an amateur club in Berlin.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-white text-zinc-900">
        <header className="border-b">
          <nav className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-5 px-4 py-3 text-sm">
            <Link href="/" className="mr-auto text-lg font-bold text-green-800">Spielbridge</Link>
            <Link href="/programmes">Programmes</Link>
            <Link href="/clubs">Clubs</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/dashboard" className="rounded-md bg-green-700 px-3 py-1.5 font-semibold text-white">My account</Link>
          </nav>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="border-t">
          <div className="mx-auto flex w-full max-w-5xl gap-5 px-4 py-6 text-xs text-zinc-600">
            <span className="mr-auto">© Spielbridge · Berlin</span>
            <Link href="/impressum">Impressum</Link>
            <Link href="/privacy">Privacy</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
