import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
    title: {
        default: 'ProxGuard — Deploy containers with confidence',
        template: '%s | ProxGuard',
    },
    description: 'Manifest-driven deployment platform. Simulate first, apply with confidence. No surprises.',
    keywords: ['container deployment', 'kubernetes', 'docker', 'nomad', 'simulation', 'devops'],
    authors: [{ name: 'ProxGuard' }],
    openGraph: {
        type: 'website',
        locale: 'en_US',
        url: 'https://proxguard.io',
        siteName: 'ProxGuard',
        title: 'ProxGuard — Deploy containers with confidence',
        description: 'Manifest-driven deployment platform. Simulate first, apply with confidence.',
        images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ProxGuard' }],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'ProxGuard — Deploy containers with confidence',
        description: 'Manifest-driven deployment platform. Simulate first, apply with confidence.',
    },
    robots: {
        index: true,
        follow: true,
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <head>
                <link rel="icon" href="/favicon.ico" />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'SoftwareApplication',
                            name: 'ProxGuard',
                            applicationCategory: 'DeveloperApplication',
                            operatingSystem: 'Linux, Docker, Kubernetes',
                            description: 'Manifest-driven container deployment platform',
                            offers: {
                                '@type': 'Offer',
                                price: '5.00',
                                priceCurrency: 'USD',
                            },
                        }),
                    }}
                />
            </head>
            <body className={inter.className}>{children}</body>
        </html>
    );
}
