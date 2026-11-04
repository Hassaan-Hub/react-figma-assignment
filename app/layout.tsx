import type { Metadata } from "next";
import "./globals.css";
import "@/components/Sidebar/Sidebar.css";
import "@/components/CardFolder/Cards.css";
import "@/components/searchFol/search.css";
import "remixicon/fonts/remixicon.css";
import { AuthProvider } from "@/context/AuthContext";
import CardsDataProvider from "@/context/CardsDataContext";

export const metadata: Metadata = {
  title: "SetTub",
  description: "SetTub — watch, search and collect videos.",
  icons: { icon: "/logo.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <CardsDataProvider>{children}</CardsDataProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
