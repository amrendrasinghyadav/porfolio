import type { Metadata, Viewport } from "next"
import SiteNav from "@/components/SiteNav"
import "./typography.css"
import "./globals.css"

export const metadata: Metadata = {
    metadataBase: new URL("https://amrendra-design.vercel.app"),
    title: {
        default: "Portfolio",
        template: "%s — Portfolio",
    },
    description: "Design portfolio.",
    openGraph: {
        title: "Amrendra Singh — Product Design Portfolio",
        description: "There is always a better way to do things.",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Amrendra Singh — Product Design Portfolio",
        description: "There is always a better way to do things.",
    },
    icons: {
        icon: [{ url: "/favicon.gif", type: "image/gif" }],
    },
}

export const viewport: Viewport = {
    themeColor: "#FAFAF8",
    width: "device-width",
    initialScale: 1,
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en" data-scroll-behavior="smooth">
            <body>
                <div className="content-layer">
                    <SiteNav />
                    {children}
                </div>

            </body>
        </html>
    )
}
