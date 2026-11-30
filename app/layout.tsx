import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  weight: ["300", "400", "500", "600"],
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-playfair",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "Mi querida Juliana - Calendario de Adviento Romántico",
  description: "24 días, 24 recuerdos nuestros y un pedacito de mi corazón",
  keywords: ["calendario de adviento", "romántico", "regalos", "diciembre"],
  authors: [{ name: "Creador", url: "/" }],
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Mi querida Juliana - Calendario de Adviento Romántico",
    description: "24 días, 24 recuerdos nuestros y un pedacito de mi corazón",
    images: [
      {
        url: "/cover.jpg",
        width: 1200,
        height: 630,
        alt: "Mi querida Juliana - Calendario de Adviento Romántico",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mi querida Juliana - Calendario de Adviento Romántico",
    description: "24 días, 24 recuerdos nuestros y un pedacito de mi corazón",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      className={`${plusJakarta.className} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-gradient-warm antialiased">{children}</body>
    </html>
  );
}
