import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ATS — Applicant Tracking Dashboard",
  description:
    "A minimalist, drag-and-drop applicant tracking Kanban board for technical recruiters.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
