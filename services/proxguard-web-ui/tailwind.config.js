/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#2563EB', // Blue 600
                    hover: '#1D4ED8',
                },
                surface: {
                    DEFAULT: '#FFFFFF',
                    secondary: '#F8FAFC', // Slate 50
                },
                status: {
                    success: '#059669', // Emerald 600
                    warning: '#D97706', // Amber 600
                    error: '#DC2626',   // Red 600
                    neutral: '#64748B', // Slate 500
                    info: '#3B82F6',    // Blue 500
                }
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            }
        },
    },
    plugins: [],
}
