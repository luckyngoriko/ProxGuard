import Link from 'next/link';
import Image from 'next/image';

export default function Footer() {
    return (
        <footer className="bg-slate-900 text-slate-300 py-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    <div className="col-span-1 md:col-span-2">
                        <Link href="/" className="flex items-center gap-2 font-bold text-xl text-white mb-4">
                            <Image src="/logo.png" alt="ProxGuard" width={120} height={32} className="h-8 w-auto brightness-0 invert" />
                        </Link>
                        <p className="text-slate-400">Deploy containers with confidence.</p>
                    </div>

                    <div>
                        <h4 className="text-white font-semibold mb-4">Product</h4>
                        <div className="flex flex-col gap-2">
                            <Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link>
                            <Link href="/docs" className="hover:text-white transition-colors">Documentation</Link>
                            <Link href="/security" className="hover:text-white transition-colors">Security</Link>
                        </div>
                    </div>

                    <div>
                        <h4 className="text-white font-semibold mb-4">Resources</h4>
                        <div className="flex flex-col gap-2">
                            <Link href="/blog" className="hover:text-white transition-colors">Blog</Link>
                            <Link href="/changelog" className="hover:text-white transition-colors">Changelog</Link>
                            <Link href="/self-hosted" className="hover:text-white transition-colors">Self-Hosted</Link>
                        </div>
                    </div>
                </div>

                <div className="border-t border-slate-700 mt-8 pt-8 text-center text-slate-500">
                    <p>© 2026 ProxGuard. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
}
