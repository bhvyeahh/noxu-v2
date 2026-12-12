import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Noxu — Your friends are busy. The city isn't.", description: "A local social discovery concept for Chandigarh and the Tri-City.", robots: { index: false, follow: false } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
