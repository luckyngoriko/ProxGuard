/** @type {import('next').NextConfig} */
const nextConfig = {
    // Enable static export for self-hosting
    output: 'standalone',

    // i18n configuration
    i18n: {
        locales: ['en', 'bg'],
        defaultLocale: 'en',
    },

    // Image optimization
    images: {
        domains: ['localhost'],
        unoptimized: process.env.NODE_ENV === 'development',
    },

    // Headers for SEO
    async headers() {
        return [
            {
                source: '/:path*',
                headers: [
                    { key: 'X-Frame-Options', value: 'DENY' },
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                ],
            },
        ];
    },
};

module.exports = nextConfig;
