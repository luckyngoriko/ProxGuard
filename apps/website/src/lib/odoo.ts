/**
 * Odoo Headless API Client
 * T-446/T-448: Integration with headless Odoo for blog, pricing, FAQ
 */

const ODOO_URL = process.env.ODOO_URL || 'http://localhost:8069';
const ODOO_DB = process.env.ODOO_DB || 'proxguard';
const ODOO_API_KEY = process.env.ODOO_API_KEY || '';

interface OdooArticle {
    id: number;
    name: string;
    slug: string;
    content: string;
    published_date: string;
    author: string;
    category: string;
    seo_description?: string;
}

interface OdooFAQ {
    id: number;
    question: string;
    answer: string;
    category: string;
}

/**
 * Fetch blog articles from Odoo
 */
export async function getBlogArticles(limit = 10): Promise<OdooArticle[]> {
    try {
        const response = await fetch(`${ODOO_URL}/api/v1/blog/articles?limit=${limit}`, {
            headers: {
                'Authorization': `Bearer ${ODOO_API_KEY}`,
                'Content-Type': 'application/json',
            },
            next: { revalidate: 3600 }, // Cache for 1 hour
        });

        if (!response.ok) {
            console.warn('Odoo API not available, returning empty articles');
            return [];
        }

        return response.json();
    } catch (error) {
        console.warn('Odoo connection failed:', error);
        return [];
    }
}

/**
 * Fetch single blog article by slug
 */
export async function getBlogArticle(slug: string): Promise<OdooArticle | null> {
    try {
        const response = await fetch(`${ODOO_URL}/api/v1/blog/articles/${slug}`, {
            headers: {
                'Authorization': `Bearer ${ODOO_API_KEY}`,
                'Content-Type': 'application/json',
            },
            next: { revalidate: 3600 },
        });

        if (!response.ok) return null;

        return response.json();
    } catch (error) {
        return null;
    }
}

/**
 * Fetch FAQ entries from Odoo
 */
export async function getFAQs(): Promise<OdooFAQ[]> {
    try {
        const response = await fetch(`${ODOO_URL}/api/v1/faq`, {
            headers: {
                'Authorization': `Bearer ${ODOO_API_KEY}`,
                'Content-Type': 'application/json',
            },
            next: { revalidate: 3600 },
        });

        if (!response.ok) {
            return [];
        }

        return response.json();
    } catch (error) {
        return [];
    }
}

/**
 * Webhook revalidation endpoint handler
 * Call this from /api/revalidate when Odoo content changes
 */
export function createRevalidateHandler() {
    return async function handler(req: Request) {
        const secret = req.headers.get('x-revalidate-secret');

        if (secret !== process.env.REVALIDATE_SECRET) {
            return new Response('Unauthorized', { status: 401 });
        }

        try {
            const body = await req.json();
            const { type, slug } = body;

            // This would trigger Next.js revalidation
            // In a real implementation, use revalidatePath or revalidateTag
            console.log(`Revalidating ${type}: ${slug}`);

            return new Response(JSON.stringify({ revalidated: true }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            });
        } catch (error) {
            return new Response('Invalid request', { status: 400 });
        }
    };
}
