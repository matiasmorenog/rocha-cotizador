import type { Metadata } from "next";
import { Source_Sans_3 } from "next/font/google";
import { AppHeader } from "@/components/app-header";
import { CustomerLayoutFrame } from "@/components/customer/customer-layout-frame";
import type { CustomerLayoutFrameUser } from "@/components/customer/customer-layout-frame";
import { Providers } from "@/components/providers";
import { RochiAssistantHost } from "@/components/rochi/rochi-assistant-host";
import { adminThemeBlockingScript } from "@/lib/admin-theme";
import { normalizeCustomerModules } from "@/lib/customer-modules-normalize";
import { isRochiCustomerEnabled } from "@/lib/rochi/flag";
import { getOptionalSession } from "@/lib/session";
import { isAdminPanelRole } from "@/lib/staff-permissions";
import "./globals.css";

const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Rocha Cotizador",
  description: "Cotizador mayorista de productos",
  applicationName: "Rocha Cotizador",
  manifest: "/manifest.webmanifest",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#046c5d" },
    { media: "(prefers-color-scheme: dark)", color: "#046c5d" },
  ],
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Rocha Cotizador",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getOptionalSession();
  const isStaff = isAdminPanelRole(session?.user?.role);
  const customerFrameUser: CustomerLayoutFrameUser | null =
    session?.user?.role === "CUSTOMER" && session.user.customerId
      ? {
          modules: (session.user.modules ?? []) as CustomerLayoutFrameUser["modules"],
          userName: session.user.name,
          customerCode: session.user.customerCode,
        }
      : null;

  return (
    <html
      lang="es"
      className={`${sourceSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: adminThemeBlockingScript(isStaff) }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <Providers isStaff={isStaff} session={session}>
          <AppHeader />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
            <CustomerLayoutFrame customerUser={customerFrameUser}>
              {children}
            </CustomerLayoutFrame>
          </main>
          {customerFrameUser ? (
            <RochiAssistantHost
              enabled={isRochiCustomerEnabled()}
              variant="customer"
              customerModules={normalizeCustomerModules(
                customerFrameUser.modules.map(String),
              )}
            />
          ) : null}
        </Providers>
      </body>
    </html>
  );
}
