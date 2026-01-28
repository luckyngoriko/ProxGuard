import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getBlogArticles } from '@/lib/odoo';

export const metadata: Metadata = {
    title: 'Blog',
    description: 'ProxGuard blog — updates, tutorials, and engineering insights.',
};

// Fallback articles when Odoo is not available
const fallbackArticles = [
    {
        id: 1,
        name: 'Introducing ProxGuard',
        slug: 'introducing-proxguard',
        content: '',
        published_date: '2026-01-15',
        author: 'ProxGuard Team',
        category: 'Announcements',
        seo_description: 'Learn about ProxGuard, the manifest-driven deployment platform.',
    },
    {
        id: 2,
        name: 'Simulation-First Deployment: Why It Matters',
        slug: 'simulation-first-deployment',
        content: '',
        published_date: '2026-01-20',
        author: 'ProxGuard Team',
        category: 'Engineering',
        seo_description: 'How simulation-first deployment prevents production surprises.',
    },
    {
        id: 3,
        name: 'Self-Hosting ProxGuard on TrueNAS',
        slug: 'self-hosting-truenas',
        content: '',
        published_date: '2026-01-28',
        author: 'ProxGuard Team',
        category: 'Tutorials',
        seo_description: 'Step-by-step guide to deploying ProxGuard on TrueNAS SCALE.',
    },
];

export default async function BlogPage() {
    // Try to fetch from Odoo, fall back to static articles
    let articles = await getBlogArticles(10);
    if (articles.length === 0) {
        articles = fallbackArticles;
    }

    return (
        <>
            <Navbar />
            <main className="pt-24">
                <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50">
                    <div className="max-w-3xl mx-auto text-center">
                        <h1 className="text-4xl font-bold text-slate-900">Blog</h1>
                        <p className="mt-4 text-xl text-slate-600">Updates, tutorials, and engineering insights</p>
                    </div>
                </section>

                <section className="py-16 px-4 sm:px-6 lg:px-8">
                    <div className="max-w-4xl mx-auto">
                        <div className="space-y-8">
                            {articles.map((article) => (
                                <article
                                    key={article.id}
                                    className="p-6 bg-white rounded-xl border border-slate-200 hover:border-primary-300 hover:shadow-md transition-all"
                                >
                                    <div className="flex items-center gap-3 text-sm text-slate-500 mb-3">
                                        <span className="bg-primary-100 text-primary-700 px-2 py-1 rounded font-medium">
                                            {article.category}
                                        </span>
                                        <span>{article.published_date}</span>
                                        <span>•</span>
                                        <span>{article.author}</span>
                                    </div>
                                    <Link href={`/blog/${article.slug}`}>
                                        <h2 className="text-xl font-semibold text-slate-900 hover:text-primary-600 transition-colors">
                                            {article.name}
                                        </h2>
                                    </Link>
                                    {article.seo_description && (
                                        <p className="mt-2 text-slate-600">{article.seo_description}</p>
                                    )}
                                </article>
                            ))}
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    );
}
