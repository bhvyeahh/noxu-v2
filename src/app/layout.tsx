import type { Metadata } from "next";
import "./globals.css";
import {RealtimeProvider} from "@/components/communication/RealtimeProvider";

export const metadata: Metadata = {
  title: "Noxu — Your friends are busy. The city isn't.",
  description: "Find people nearby for coffee, movies, sports and whatever you feel like doing. An activity-first social platform for Chandigarh and the Tri-City.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-IN" data-scroll-behavior="smooth"><body><RealtimeProvider>{children}</RealtimeProvider></body></html>;
}
