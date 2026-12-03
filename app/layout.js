import "./globals.css";

export const metadata = {
  title: "Stack School IT Jobs · Verified Job Finder",
  description: "AI-powered job search, link verification & WhatsApp formatter",
  robots: "noindex, nofollow",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-gray-950 text-gray-100 min-h-screen antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
