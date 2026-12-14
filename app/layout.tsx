import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "./style.css";
export const metadata = {
  metadataBase: new URL(
    process.env.SAKA_PORTFOLIO === "1"
      ? "https://gabrielpaclibar.vercel.app"
      : process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
        : "http://127.0.0.1:3163",
  ),
  openGraph: {
    title: "SAKA | Rice and corn across the Philippines",
    description:
      "Compare harvests, farmgate prices and rainfall by region. See how forecasts performed against past results.",
    siteName: "SAKA",
    type: "website",
    images: [
      {
        url: (process.env.NEXT_PUBLIC_SAKA_BASE || "") + "/saka-preview.png",
        width: 1440,
        height: 754,
        alt: "SAKA dashboard with quarterly harvests and a map of Philippine crop production",
      },
    ],
  },
  title: "SAKA · Philippine agricultural analytics",
  description:
    "Explore rice and corn production, prices, rainfall and forecast accuracy across the Philippines.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
