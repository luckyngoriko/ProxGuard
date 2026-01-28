import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Security',
    description: 'How ProxGuard protects your deployments. RBAC, audit logs, encryption. What we are and what we are NOT.',
};

export default function SecurityPage() {
    return (
        <>
            <Navbar />
            <main className="pt-24">
                <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50">
                    <div className="max-w-3xl mx-auto text-center">
                        <h1 className="text-4xl font-bold text-slate-900">Security</h1>
                        <p className="mt-4 text-xl text-slate-600">How we protect your deployments</p>
                    </div>
                </section>

                <section className="py-16 px-4 sm:px-6 lg:px-8">
                    <div className="max-w-3xl mx-auto prose prose-slate">
                        <h2>🔐 Security by Design</h2>
                        <ul>
                            <li><strong>RBAC</strong> — Role-based access control with 5 roles (Owner, Admin, Operator, Viewer, Billing)</li>
                            <li><strong>Audit Logs</strong> — Every action is logged with correlation IDs</li>
                            <li><strong>Encrypted Secrets</strong> — Secrets are encrypted at rest and never logged</li>
                            <li><strong>Simulation-First</strong> — See changes before they happen</li>
                            <li><strong>Idempotent Operations</strong> — Safe to retry, crash-safe</li>
                        </ul>

                        <h2>🚫 What ProxGuard is NOT</h2>
                        <p>To avoid confusion:</p>
                        <ul>
                            <li><strong>Not a PaaS</strong> — We don&apos;t run your apps. We help you deploy them to your infrastructure.</li>
                            <li><strong>Not a CDN</strong> — We don&apos;t cache or serve your content.</li>
                            <li><strong>Not a Firewall</strong> — We don&apos;t filter traffic. Use your cloud&apos;s network policies.</li>
                            <li><strong>Not DDoS Protection</strong> — Use Cloudflare, AWS Shield, or similar.</li>
                            <li><strong>Not a VPN</strong> — We don&apos;t provide network tunneling.</li>
                        </ul>

                        <h2>✅ What ProxGuard IS</h2>
                        <ul>
                            <li>A <strong>deployment orchestrator</strong> that manages manifests across runtimes</li>
                            <li>A <strong>simulation engine</strong> that shows you what will happen</li>
                            <li>An <strong>audit trail</strong> for all deployment actions</li>
                            <li>A <strong>DNS control plane</strong> for multi-provider record management</li>
                        </ul>

                        <h2>📧 Security Contact</h2>
                        <p>Report vulnerabilities to <strong>security@proxguard.io</strong></p>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    );
}
