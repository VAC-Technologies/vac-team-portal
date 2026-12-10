import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VAC Technologies — Team Workspace Portal",
  description:
    "Internal project workspace, sprint tracker, team feed, and operations portal for VAC Technologies.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${jetBrainsMono.variable} h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="light" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var s=localStorage.getItem("vac-portal-scheme");if(s==="light"||s==="dark"){document.querySelector(\'meta[name="color-scheme"]\').content=s;}}catch(e){}',
          }}
        />
      </head>
      <body className="min-h-full bg-[var(--portal-bg)] text-[var(--portal-ink)]">
        {children}
      </body>
    </html>
  );
}
