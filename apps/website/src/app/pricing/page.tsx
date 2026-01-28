import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Pricing',
    description: 'Simple, transparent pricing. Pay for what you use. No hidden fees.',
};

const pricing = [
    { component: 'Base Service', unit: 'per service', price: '$5.00' },
    { component: 'Replica', unit: 'per additional', price: '$2.00' },
    { component: 'CPU', unit: 'per 100m', price: '$0.50' },
    { component: 'Memory', unit: 'per 128Mi', price: '$0.25' },
    { component: 'DNS Zone', unit: 'per zone', price: '$1.00' },
    { component: 'TLS Certificate', unit: 'per cert', price: '$2.00' },
    { component: 'Team Seat', unit: 'per additional', price: '$3.00' },
];

export default function PricingPage() {
    return (
        <>
            <Navbar />
            <main className="pt-24">
                <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50">
                    <div className="max-w-3xl mx-auto text-center">
                        <h1 className="text-4xl font-bold text-slate-900">Simple, Transparent Pricing</h1>
                        <p className="mt-4 text-xl text-slate-600">Pay for what you use. No hidden fees.</p>
                    </div>
                </section>

                <section className="py-16 px-4 sm:px-6 lg:px-8">
                    <div className="max-w-3xl mx-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b-2 border-slate-200">
                                    <th className="text-left py-4 font-semibold text-slate-900">Component</th>
                                    <th className="text-left py-4 font-semibold text-slate-900">Unit</th>
                                    <th className="text-right py-4 font-semibold text-slate-900">Price</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pricing.map((item, i) => (
                                    <tr key={item.component} className={i % 2 === 1 ? 'bg-slate-50' : ''}>
                                        <td className="py-3 text-slate-700">{item.component}</td>
                                        <td className="py-3 text-slate-500">{item.unit}</td>
                                        <td className="py-3 text-right font-semibold text-slate-900">{item.price}/mo</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div className="mt-12 p-6 bg-green-50 border border-green-200 rounded-xl">
                            <h3 className="text-lg font-semibold text-green-800 mb-3">✅ No Hidden Fees</h3>
                            <ul className="text-green-700 space-y-1">
                                <li>• No egress fees</li>
                                <li>• No build minute charges</li>
                                <li>• No surprise overages</li>
                                <li>• Standard support included</li>
                            </ul>
                        </div>

                        <div className="mt-12 text-center">
                            <h3 className="text-xl font-semibold text-slate-900">Example: Personal Blog</h3>
                            <p className="text-slate-600">1 service, 250m CPU, 256Mi memory, 1 DNS zone</p>
                            <p className="mt-4 text-4xl font-bold text-primary-600">$7.75<span className="text-xl text-slate-500">/mo</span></p>
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    );
}
