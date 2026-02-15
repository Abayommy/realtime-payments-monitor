import "./globals.css";

export const metadata = {
  title: "Real-Time Payments Monitor — Instant Payment Network Operations",
  description: "Live monitoring of FedNow, RTP, SEPA Instant, and Faster Payments — transaction feeds, settlement pipelines, and payment rail analytics. Built by Abayomi Ajayi.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

