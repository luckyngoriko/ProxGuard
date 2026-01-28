import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { remark } from 'remark';
import html from 'remark-html';

// Path to the repo docs directory (relative to website root, going up to repo root)
const DOCS_DIR = path.join(process.cwd(), '..', '..', 'docs');

export interface DocPage {
    slug: string;
    title: string;
    description?: string;
    content: string;
    category: string;
    lastModified?: string;
}

export interface DocMeta {
    slug: string;
    title: string;
    description?: string;
    category: string;
}

/**
 * Get all available documentation slugs for static generation
 */
export async function getDocSlugs(): Promise<string[]> {
    const slugs: string[] = [];

    const categories = ['spec', 'architecture', 'billing', 'security', 'selfhost', 'dns'];

    for (const category of categories) {
        const categoryPath = path.join(DOCS_DIR, category);
        if (fs.existsSync(categoryPath)) {
            const files = fs.readdirSync(categoryPath);
            for (const file of files) {
                if (file.endsWith('.md')) {
                    slugs.push(`${category}/${file.replace('.md', '')}`);
                }
            }
        }
    }

    return slugs;
}

/**
 * Get all docs metadata for navigation
 */
export async function getAllDocsMeta(): Promise<DocMeta[]> {
    const slugs = await getDocSlugs();
    const metas: DocMeta[] = [];

    for (const slug of slugs) {
        const [category, filename] = slug.split('/');
        const filePath = path.join(DOCS_DIR, category, `${filename}.md`);

        if (fs.existsSync(filePath)) {
            const fileContents = fs.readFileSync(filePath, 'utf8');
            const { data } = matter(fileContents);

            metas.push({
                slug,
                title: data.title || filename.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                description: data.description,
                category: formatCategory(category),
            });
        }
    }

    return metas;
}

/**
 * Get a single doc page by slug
 */
export async function getDocBySlug(slug: string): Promise<DocPage | null> {
    const [category, filename] = slug.split('/');
    const filePath = path.join(DOCS_DIR, category, `${filename}.md`);

    if (!fs.existsSync(filePath)) {
        return null;
    }

    const fileContents = fs.readFileSync(filePath, 'utf8');
    const { data, content } = matter(fileContents);

    // Process markdown to HTML
    const processedContent = await remark()
        .use(html, { sanitize: false })
        .process(content);

    const stat = fs.statSync(filePath);

    return {
        slug,
        title: data.title || filename.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        description: data.description,
        content: processedContent.toString(),
        category: formatCategory(category),
        lastModified: stat.mtime.toISOString(),
    };
}

/**
 * Format category name for display
 */
function formatCategory(category: string): string {
    const categoryNames: Record<string, string> = {
        spec: 'Specifications',
        architecture: 'Architecture',
        billing: 'Billing',
        security: 'Security',
        selfhost: 'Self-Hosted',
        dns: 'DNS',
    };
    return categoryNames[category] || category;
}

/**
 * Group docs by category for sidebar
 */
export async function getDocsByCategory(): Promise<Record<string, DocMeta[]>> {
    const allMetas = await getAllDocsMeta();
    const grouped: Record<string, DocMeta[]> = {};

    for (const meta of allMetas) {
        if (!grouped[meta.category]) {
            grouped[meta.category] = [];
        }
        grouped[meta.category].push(meta);
    }

    return grouped;
}
