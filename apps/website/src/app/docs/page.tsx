import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Documentation',
    description: 'ProxGuard documentation, specifications, and guides.',
};

const docs = [
    { icon: '📄', title: 'Service Manifest v1', href: '/docs/service-manifest', desc: 'The canonical format for defining services across all runtimes.' },
    { icon: '🔧', title: 'Runtime Adapters', href: '/docs/runtime-adapters', desc: 'How ProxGuard works with Docker, Kubernetes, and Nomad.' },
    { icon: '💰', title: 'Billing Model', href: '/docs/billing', desc: 'Transparent pricing breakdown and examples.' },
    { icon: '🔐', title: 'RBAC & Roles', href: '/docs/rbac', desc: 'Role-based access control for teams.' },
    { icon: '🌐', title: 'DNS Providers', href: '/docs/dns', desc: 'Multi-provider DNS integration guide.' },
    { icon: '🏠', title: 'Self-Hosted Setup', href: '/self-hosted', desc: 'Deploy ProxGuard on your own infrastructure.' },
];

export default function DocsPage() {
    return (
        <>
            <Navbar />
            <main className="pt-24">
                <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50">
                    <div className="max-w-3xl mx-auto text-center">
                        <h1 className="text-4xl font-bold text-slate-900">Documentation</h1>
                        <p className="mt-4 text-xl text-slate-600">Everything you need to deploy with ProxGuard</p>
                    </div>
                </section>

                <section className="py-16 px-4 sm:px-6 lg:px-8">
                    <div className="max-w-5xl mx-auto grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {docs.map((doc) => (
                            <Link
                                key={doc.title}
                                href={doc.href}
                                className="block p-6 bg-white rounded-xl border border-slate-200 hover:border-primary-300 hover:shadow-md transition-all"
                            >
                                <div className="text-3xl mb-4">{doc.icon}</div>
                                <h3 className="text-lg font-semibold text-slate-900">{doc.title}</h3>
                                <p className="mt-2 text-slate-600 text-sm">{doc.desc}</p>
                            </Link>
                        ))}
                    </div>
                </section>
            </main>
            <Footer />
        </>
    );
}
