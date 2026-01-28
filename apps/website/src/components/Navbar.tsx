import Link from 'next/link';
import Image from 'next/image';

export default function Navbar() {
    return (
        <nav className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-b border-slate-200 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <Link href="/" className="flex items-center">
                        <Image src="/logo.png" alt="ProxGuard" width={200} height={48} className="h-12 w-auto" priority />
                    </Link>

                    <div className="hidden md:flex items-center gap-8">
                        <Link href="/#how-it-works" className="text-slate-600 hover:text-primary-600 font-medium">
                            How it Works
                        </Link>
                        <Link href="/pricing" className="text-slate-600 hover:text-primary-600 font-medium">
                            Pricing
                        </Link>
                        <Link href="/docs" className="text-slate-600 hover:text-primary-600 font-medium">
                            Docs
                        </Link>
                        <Link href="/security" className="text-slate-600 hover:text-primary-600 font-medium">
                            Security
                        </Link>
                    </div>

                    <Link
                        href="/#get-started"
                        className="bg-primary-600 text-white px-5 py-2 rounded-lg font-semibold hover:bg-primary-700 transition-colors"
                    >
                        Get Started
                    </Link>
                </div>
            </div>
        </nav>
    );
}
