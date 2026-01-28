import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Link from 'next/link';

export default function Home() {
    return (
        <>
            <Navbar />
            <main>
                {/* Hero Section */}
                <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                    <div className="grid lg:grid-cols-2 gap-12 items-center">
                        <div>
                            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 leading-tight">
                                Deploy containers<br />
                                <span className="gradient-text">with confidence</span>
                            </h1>
                            <p className="mt-6 text-xl text-slate-600">
                                Manifest-driven. Simulation-first. No surprises.<br />
                                See exactly what will happen before you apply.
                            </p>
                            <div className="mt-8 flex flex-wrap gap-4">
                                <Link href="#get-started" className="bg-primary-600 text-white px-8 py-3 rounded-lg font-semibold text-lg hover:bg-primary-700 transition-colors">
                                    Start Free
                                </Link>
                                <Link href="#how-it-works" className="bg-slate-100 text-slate-700 px-8 py-3 rounded-lg font-semibold text-lg hover:bg-slate-200 transition-colors">
                                    See How It Works
                                </Link>
                            </div>
                        </div>

                        <div className="terminal-window">
                            <div className="terminal-header">
                                <span className="terminal-dot bg-red-500"></span>
                                <span className="terminal-dot bg-yellow-500"></span>
                                <span className="terminal-dot bg-green-500"></span>
                            </div>
                            <pre className="p-6 text-sm font-mono text-slate-300 overflow-x-auto">
                                {`# Define your service
kind: Service
apiVersion: proxguard.io/v1
metadata:
  name: my-app

# Simulate first → see the plan
$ proxguard simulate manifest.yaml
`}<span className="text-green-400">✓ Plan: 3 actions, $7.75/mo</span>{`

# Apply with confidence
$ proxguard apply
`}<span className="text-green-400">✓ Deployed in 12s</span>
                            </pre>
                        </div>
                    </div>
                </section>

                {/* How It Works */}
                <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-50">
                    <div className="max-w-7xl mx-auto">
                        <h2 className="text-3xl sm:text-4xl font-bold text-center text-slate-900">
                            How ProxGuard Works
                        </h2>
                        <p className="mt-4 text-xl text-slate-600 text-center">
                            Three simple steps to production-ready deployments
                        </p>

                        <div className="mt-16 grid md:grid-cols-3 gap-8">
                            {[
                                { num: 1, title: 'Define', desc: 'Write a simple manifest describing your service: image, ports, env, resources.' },
                                { num: 2, title: 'Simulate', desc: 'See exactly what will happen. Review the plan, check the cost estimate, catch errors.' },
                                { num: 3, title: 'Apply', desc: 'Deploy with confidence. Idempotent, crash-safe, audited. Rollback if needed.' },
                            ].map((step) => (
                                <div key={step.num} className="text-center">
                                    <div className="w-12 h-12 bg-primary-600 text-white text-xl font-bold rounded-full flex items-center justify-center mx-auto">
                                        {step.num}
                                    </div>
                                    <h3 className="mt-4 text-xl font-semibold text-slate-900">{step.title}</h3>
                                    <p className="mt-2 text-slate-600">{step.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Features */}
                <section className="py-20 px-4 sm:px-6 lg:px-8">
                    <div className="max-w-7xl mx-auto">
                        <h2 className="text-3xl sm:text-4xl font-bold text-center text-slate-900">
                            Why ProxGuard?
                        </h2>

                        <div className="mt-16 grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {[
                                { icon: '🎯', title: 'Manifest-Driven', desc: 'One manifest works across Docker, Kubernetes, and Nomad. No vendor lock-in.' },
                                { icon: '🔍', title: 'Simulation-First', desc: 'Always see the plan before applying. No surprises in production.' },
                                { icon: '💰', title: 'Transparent Pricing', desc: 'See cost estimates before you deploy. No hidden fees, no egress charges.' },
                                { icon: '🔐', title: 'Secure by Default', desc: 'RBAC, audit logs, encrypted secrets. Enterprise-ready from day one.' },
                                { icon: '🏠', title: 'Self-Host Ready', desc: 'Run on your own infrastructure. TrueNAS, bare metal, or any cloud.' },
                                { icon: '🤖', title: 'Managed Agent', desc: 'Optional agent mode for existing infrastructure. Non-intrusive integration.' },
                            ].map((feature) => (
                                <div key={feature.title} className="bg-white p-8 rounded-xl shadow-sm border border-slate-200">
                                    <div className="text-3xl mb-4">{feature.icon}</div>
                                    <h3 className="text-lg font-semibold text-slate-900">{feature.title}</h3>
                                    <p className="mt-2 text-slate-600">{feature.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* CTA */}
                <section id="get-started" className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-900">
                    <div className="max-w-7xl mx-auto">
                        <h2 className="text-3xl sm:text-4xl font-bold text-center text-white mb-12">
                            Choose Your Path
                        </h2>

                        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                            {[
                                { icon: '☁️', title: 'SaaS', desc: 'Managed platform. Start deploying in minutes.', featured: false },
                                { icon: '🏠', title: 'Self-Hosted', desc: 'Full control. Run on your infrastructure.', featured: true },
                                { icon: '🤖', title: 'Managed Agent', desc: 'Integrate with existing infrastructure.', featured: false },
                            ].map((option) => (
                                <div
                                    key={option.title}
                                    className={`p-8 rounded-xl text-center relative ${option.featured
                                            ? 'bg-white text-slate-900 transform scale-105'
                                            : 'bg-slate-800/50 text-white'
                                        }`}
                                >
                                    {option.featured && (
                                        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary-600 text-white text-sm px-4 py-1 rounded-full font-medium">
                                            Popular
                                        </span>
                                    )}
                                    <div className="text-3xl mb-4">{option.icon}</div>
                                    <h3 className="text-xl font-semibold mb-2">{option.title}</h3>
                                    <p className={option.featured ? 'text-slate-600' : 'text-slate-300'}>{option.desc}</p>
                                    <Link
                                        href={option.title === 'Self-Hosted' ? '/self-hosted' : '#'}
                                        className={`mt-6 inline-block px-6 py-2 rounded-lg font-semibold transition-colors ${option.featured
                                                ? 'bg-primary-600 text-white hover:bg-primary-700'
                                                : 'bg-white/10 text-white hover:bg-white/20'
                                            }`}
                                    >
                                        {option.title === 'SaaS' ? 'Start Free Trial' : option.title === 'Self-Hosted' ? 'Download' : 'Learn More'}
                                    </Link>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    );
}
