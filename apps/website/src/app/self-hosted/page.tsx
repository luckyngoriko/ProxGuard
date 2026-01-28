import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Self-Hosted',
    description: 'Deploy ProxGuard on your own infrastructure. TrueNAS, bare metal, or any cloud.',
};

export default function SelfHostedPage() {
    return (
        <>
            <Navbar />
            <main className="pt-24">
                <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50">
                    <div className="max-w-3xl mx-auto text-center">
                        <h1 className="text-4xl font-bold text-slate-900">Self-Hosted</h1>
                        <p className="mt-4 text-xl text-slate-600">Full control. Your infrastructure.</p>
                    </div>
                </section>

                <section className="py-16 px-4 sm:px-6 lg:px-8">
                    <div className="max-w-3xl mx-auto prose prose-slate">
                        <h2>Quick Install</h2>
                        <pre className="bg-slate-900 text-slate-300 p-4 rounded-lg overflow-x-auto">
                            {`# One-command install for TrueNAS/Docker
curl -sSL https://get.proxguard.io/truenas | bash`}
                        </pre>

                        <h2>What&apos;s Included</h2>
                        <ul>
                            <li><strong>Orchestrator</strong> — API and state management</li>
                            <li><strong>Simulation</strong> — Plan preview engine</li>
                            <li><strong>Production</strong> — Runtime execution</li>
                            <li><strong>Web UI</strong> — Dashboard and controls</li>
                            <li><strong>Traefik</strong> — Reverse proxy with auto TLS</li>
                        </ul>

                        <h2>Requirements</h2>
                        <ul>
                            <li>Docker 24+ with Compose</li>
                            <li>2GB RAM minimum</li>
                            <li>Domain for TLS certificates</li>
                        </ul>

                        <h2>Storage</h2>
                        <p>Data is stored in ZFS datasets (TrueNAS) or Docker volumes:</p>
                        <ul>
                            <li><code>/data</code> — SQLite database, manifests, audit logs</li>
                            <li><code>/certs</code> — Let&apos;s Encrypt certificates</li>
                        </ul>

                        <h2>Backup</h2>
                        <pre className="bg-slate-900 text-slate-300 p-4 rounded-lg overflow-x-auto">
                            {`# ZFS snapshot
zfs snapshot tank/proxguard@$(date +%Y%m%d)`}
                        </pre>

                        <div className="mt-8 text-center">
                            <Link
                                href="https://github.com/proxguard/proxguard/tree/main/deploy/truenas"
                                className="inline-block bg-primary-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-700 transition-colors no-underline"
                            >
                                View on GitHub
                            </Link>
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    );
}
