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
      data-portal-theme="slate"
      className={`${plusJakartaSans.variable} ${jetBrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var m=localStorage.getItem("vac-portal-mode");var cs="light";if(m==="dark"){cs="dark";}else if(m==="system"){cs=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}else if(!m){var old=localStorage.getItem("vac-portal-scheme");if(old==="dark")cs="dark";}document.querySelector(\'meta[name="color-scheme"]\').content=cs;var t=localStorage.getItem("vac-portal-theme");if(t==="default"||t==="indigo"||t==="ocean"||t==="forest"||t==="sunset"||t==="slate"){document.documentElement.setAttribute("data-portal-theme",t);}var d=localStorage.getItem("vac-portal-density");if(d==="compact"||d==="comfortable"){document.documentElement.setAttribute("data-portal-density",d);}}catch(e){}',
          }}
        />
      </head>
      <body className="min-h-full bg-[var(--portal-bg)] text-[var(--portal-ink)]">
        {children}
      </body>
    </html>
  );
}
