import { notFound } from 'next/navigation';
import { getDocBySlug, getDocSlugs, getDocsByCategory } from '@/lib/docs';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Link from 'next/link';
import type { Metadata } from 'next';

interface Props {
    params: Promise<{ slug: string[] }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const fullSlug = slug.join('/');
    const doc = await getDocBySlug(fullSlug);

    if (!doc) {
        return { title: 'Not Found' };
    }

    return {
        title: doc.title,
        description: doc.description || `ProxGuard documentation: ${doc.title}`,
    };
}

export async function generateStaticParams() {
    const slugs = await getDocSlugs();
    return slugs.map((slug) => ({
        slug: slug.split('/'),
    }));
}

export default async function DocPage({ params }: Props) {
    const { slug } = await params;
    const fullSlug = slug.join('/');
    const doc = await getDocBySlug(fullSlug);
    const docsByCategory = await getDocsByCategory();

    if (!doc) {
        notFound();
    }

    return (
        <>
            <Navbar />
            <div className="pt-24 min-h-screen">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="flex flex-col lg:flex-row gap-8">
                        {/* Sidebar */}
                        <aside className="lg:w-64 flex-shrink-0">
                            <nav className="sticky top-24 space-y-6">
                                {Object.entries(docsByCategory).map(([category, docs]) => (
                                    <div key={category}>
                                        <h4 className="font-semibold text-slate-900 mb-2">{category}</h4>
                                        <ul className="space-y-1">
                                            {docs.map((d) => (
                                                <li key={d.slug}>
                                                    <Link
                                                        href={`/docs/${d.slug}`}
                                                        className={`block px-3 py-1.5 rounded text-sm transition-colors ${d.slug === fullSlug
                                                                ? 'bg-primary-100 text-primary-700 font-medium'
                                                                : 'text-slate-600 hover:bg-slate-100'
                                                            }`}
                                                    >
                                                        {d.title}
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </nav>
                        </aside>

                        {/* Content */}
                        <main className="flex-1 min-w-0">
                            <div className="bg-white rounded-xl border border-slate-200 p-8">
                                <div className="mb-6">
                                    <span className="text-sm text-primary-600 font-medium">{doc.category}</span>
                                    <h1 className="text-3xl font-bold text-slate-900 mt-1">{doc.title}</h1>
                                    {doc.lastModified && (
                                        <p className="text-sm text-slate-500 mt-2">
                                            Last updated: {new Date(doc.lastModified).toLocaleDateString()}
                                        </p>
                                    )}
                                </div>

                                <article
                                    className="prose prose-slate max-w-none prose-headings:font-semibold prose-a:text-primary-600 prose-code:bg-slate-100 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-pre:bg-slate-900"
                                    dangerouslySetInnerHTML={{ __html: doc.content }}
                                />
                            </div>
                        </main>
                    </div>
                </div>
            </div>
            <Footer />
        </>
    );
}
