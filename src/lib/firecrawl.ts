export interface SearchResult {
    title: string;
    url: string;
    description: string;
    markdown?: string;
}

export async function searchWeb(query: string, limit: number = 5): Promise<SearchResult[]> {
    const apiKey = process.env.FIRECRAWL_API_KEY;

    if (apiKey && apiKey !== 'your_firecrawl_api_key_here') {
        try {
            const response = await fetch('https://api.firecrawl.dev/v1/search', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    query,
                    limit,
                    lang: 'th',
                    scrapeOptions: {
                        formats: ['markdown'],
                        onlyMainContent: true,
                    },
                }),
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success && data.data?.length > 0) {
                    return data.data.map((item: Record<string, unknown>) => ({
                        title: item.title || 'No Title',
                        url: item.url || '',
                        description: item.description || (item.markdown as string)?.substring(0, 300) || '',
                        markdown: item.markdown || '',
                    }));
                }
            }
            console.warn('Firecrawl failed:', response.status, '- using fallback');
        } catch (error) {
            console.warn('Firecrawl error:', error);
        }
    }

    // Fallback: Google search via scraping
    return fallbackGoogleSearch(query, limit);
}

async function fallbackGoogleSearch(query: string, limit: number): Promise<SearchResult[]> {
    try {
        console.log('Using Google search fallback for:', query);

        const encodedQuery = encodeURIComponent(query);
        const url = `https://www.google.com/search?q=${encodedQuery}&num=${limit}&hl=th`;

        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml',
                'Accept-Language': 'th,en;q=0.9',
            },
        });

        if (!response.ok) {
            console.error('Google search failed:', response.status);
            return fallbackDuckDuckGo(query, limit);
        }

        const html = await response.text();
        return parseGoogleResults(html, limit);
    } catch (error) {
        console.error('Google search error:', error);
        return fallbackDuckDuckGo(query, limit);
    }
}

function parseGoogleResults(html: string, limit: number): SearchResult[] {
    const results: SearchResult[] = [];

    // Extract search result blocks - Google wraps each result in divs with specific patterns
    // Match URLs and titles from Google search HTML
    const resultPattern = /<a[^>]+href="\/url\?q=([^"&]+)[^"]*"[^>]*>(.*?)<\/a>/g;
    const snippetPattern = /<span[^>]*class="[^"]*"[^>]*>((?:(?!<\/span>).)+)<\/span>/g;

    // Alternative: match result divs more robustly
    const linkRegex = /href="\/url\?q=(https?:\/\/[^"&]+)/g;
    const urls: string[] = [];
    let linkMatch;
    while ((linkMatch = linkRegex.exec(html)) !== null) {
        const decodedUrl = decodeURIComponent(linkMatch[1]);
        // Filter out Google's own URLs
        if (!decodedUrl.includes('google.com') &&
            !decodedUrl.includes('youtube.com/redirect') &&
            !decodedUrl.includes('accounts.google') &&
            !decodedUrl.includes('support.google')) {
            urls.push(decodedUrl);
        }
    }

    // Extract text snippets from the page
    const textParts: string[] = [];
    const textCleanRegex = /<[^>]+>/g;
    const divBlocks = html.split(/<div[^>]*class="[^"]*"/);
    for (const block of divBlocks) {
        const cleaned = block.replace(textCleanRegex, ' ').replace(/\s+/g, ' ').trim();
        if (cleaned.length > 50 && cleaned.length < 500) {
            textParts.push(cleaned);
        }
    }

    // Combine URLs with available text
    const uniqueUrls = [...new Set(urls)].slice(0, limit);
    for (let i = 0; i < uniqueUrls.length; i++) {
        const url = uniqueUrls[i];
        const domain = extractDomain(url);
        results.push({
            title: domain,
            url,
            description: textParts[i] || `ผลการค้นหาจาก ${domain}`,
            markdown: textParts[i] || '',
        });
    }

    console.log(`Google search found ${results.length} results`);
    return results;
}

async function fallbackDuckDuckGo(query: string, limit: number): Promise<SearchResult[]> {
    try {
        console.log('Using DuckDuckGo fallback for:', query);

        // DuckDuckGo Instant Answer API (no API key needed)
        const encodedQuery = encodeURIComponent(query);
        const response = await fetch(
            `https://api.duckduckgo.com/?q=${encodedQuery}&format=json&no_redirect=1`,
            {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                },
            }
        );

        if (!response.ok) {
            console.error('DuckDuckGo failed:', response.status);
            return [];
        }

        const data = await response.json();
        const results: SearchResult[] = [];

        // Abstract
        if (data.Abstract && data.AbstractURL) {
            results.push({
                title: data.Heading || 'Result',
                url: data.AbstractURL,
                description: data.Abstract,
                markdown: data.Abstract,
            });
        }

        // Related topics
        if (data.RelatedTopics) {
            for (const topic of data.RelatedTopics.slice(0, limit - results.length)) {
                if (topic.FirstURL && topic.Text) {
                    results.push({
                        title: topic.Text.substring(0, 80),
                        url: topic.FirstURL,
                        description: topic.Text,
                        markdown: topic.Text,
                    });
                }
            }
        }

        console.log(`DuckDuckGo found ${results.length} results`);
        return results;
    } catch (error) {
        console.error('DuckDuckGo error:', error);
        return [];
    }
}

export function extractDomain(url: string): string {
    try {
        return new URL(url).hostname.replace('www.', '');
    } catch {
        return url;
    }
}
