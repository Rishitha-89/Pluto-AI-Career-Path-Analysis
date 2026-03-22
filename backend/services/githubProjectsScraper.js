/**
 * GitHub Projects Scraper
 * 
 * Fetches real GitHub repositories based on topics for project inspiration
 */

const axios = require('axios');

const GITHUB_API = 'https://api.github.com';
const USER_AGENT = 'AI-Career-Advisor/1.0';

// Cache for scraped projects (15 min TTL)
const projectCache = new Map();
const CACHE_TTL = 900000;

/**
 * Fetch repositories from GitHub API based on topics
 * @param {string[]} topics - Array of topics to search for
 * @param {number} limit - Max number of repos to return
 * @returns {Promise<Object[]>} Array of repository data
 */
async function fetchGitHubProjects(topics, limit = 12) {
    const cacheKey = topics.sort().join('_');
    
    // Check cache
    if (projectCache.has(cacheKey)) {
        const cached = projectCache.get(cacheKey);
        if (Date.now() - cached.timestamp < CACHE_TTL) {
            console.log(`📦 Using cached GitHub projects for: ${topics.join(', ')}`);
            return cached.data;
        }
    }

    console.log(`🔍 Fetching GitHub projects for topics: ${topics.join(', ')}`);

    try {
        // Use first 2 topics for better results (too many topics = no results)
        const primaryTopics = topics.slice(0, 2);
        const topicQuery = primaryTopics.map(t => `topic:${t}`).join(' ');
        const searchQuery = `${topicQuery} stars:>10`;
        
        console.log(`📝 GitHub search query: ${searchQuery}`);
        
        const response = await axios.get(`${GITHUB_API}/search/repositories`, {
            params: {
                q: searchQuery,
                sort: 'stars',
                order: 'desc',
                per_page: limit
            },
            headers: {
                'User-Agent': USER_AGENT,
                'Accept': 'application/vnd.github.v3+json',
                ...(process.env.GITHUB_PAT && {
                    'Authorization': `token ${process.env.GITHUB_PAT}`
                })
            },
            timeout: 15000
        });

        let repos = response.data.items.map(repo => ({
            id: repo.id,
            name: repo.name,
            fullName: repo.full_name,
            description: repo.description || 'No description available',
            url: repo.html_url,
            stars: repo.stargazers_count,
            forks: repo.forks_count,
            language: repo.language,
            topics: repo.topics || [],
            updatedAt: repo.updated_at,
            owner: {
                name: repo.owner.login,
                avatar: repo.owner.avatar_url,
                url: repo.owner.html_url
            },
            openIssues: repo.open_issues_count,
            license: repo.license?.spdx_id || null,
            isTemplate: repo.is_template,
            defaultBranch: repo.default_branch
        }));

        // If no results with topic search, try keyword search
        if (repos.length === 0) {
            console.log('⚠️ No results with topics, trying keyword search...');
            repos = await searchProjectsByKeywords(topics.slice(0, 2), limit);
        }

        // Cache the results
        projectCache.set(cacheKey, {
            data: repos,
            timestamp: Date.now()
        });

        console.log(`✅ Found ${repos.length} GitHub projects`);
        return repos;

    } catch (error) {
        console.error('GitHub API error:', error.message);
        
        // If no results or rate limited, try with simpler keyword search
        if (error.response?.status === 403) {
            console.log('⚠️ Rate limited, trying HTML scrape fallback...');
            return await scrapeGitHubTopicsPage(topics[0], limit);
        }
        
        // If other error, try keyword-based search as fallback
        console.log('⚠️ Topic search failed, trying keyword fallback...');
        try {
            return await searchProjectsByKeywords(topics.slice(0, 2), limit);
        } catch (fallbackError) {
            console.error('Fallback also failed:', fallbackError.message);
            return [];
        }
    }
}

/**
 * Fallback: Scrape GitHub topics page HTML
 */
async function scrapeGitHubTopicsPage(topic, limit = 12) {
    try {
        const cheerio = require('cheerio');
        const url = `https://github.com/topics/${topic}?o=desc&s=stars`;
        
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'text/html'
            },
            timeout: 10000
        });

        const $ = cheerio.load(response.data);
        const repos = [];

        // GitHub topics page structure
        $('article.border').each((i, el) => {
            if (repos.length >= limit) return false;

            const $el = $(el);
            const repoLink = $el.find('h3 a').last();
            const fullName = repoLink.attr('href')?.replace(/^\//, '') || '';
            const [owner, name] = fullName.split('/');
            
            if (!name) return;

            const description = $el.find('p.color-fg-muted').first().text().trim();
            const starsText = $el.find('a[href*="stargazers"]').text().trim();
            const stars = parseStarCount(starsText);
            const language = $el.find('[itemprop="programmingLanguage"]').text().trim();

            repos.push({
                id: i,
                name,
                fullName,
                description: description || 'No description available',
                url: `https://github.com/${fullName}`,
                stars,
                forks: 0,
                language: language || null,
                topics: [topic],
                updatedAt: null,
                owner: {
                    name: owner,
                    avatar: `https://github.com/${owner}.png`,
                    url: `https://github.com/${owner}`
                }
            });
        });

        console.log(`✅ Scraped ${repos.length} repos from GitHub topics page`);
        return repos;

    } catch (error) {
        console.error('GitHub HTML scrape error:', error.message);
        return [];
    }
}

/**
 * Parse star count string (e.g., "1.2k" -> 1200)
 */
function parseStarCount(text) {
    if (!text) return 0;
    const cleaned = text.toLowerCase().replace(/,/g, '').trim();
    if (cleaned.includes('k')) {
        return Math.round(parseFloat(cleaned) * 1000);
    }
    return parseInt(cleaned) || 0;
}

/**
 * Fetch trending repositories
 */
async function fetchTrendingProjects(language = null, since = 'weekly', limit = 10) {
    try {
        // GitHub doesn't have official trending API, use search with date filter
        const dateFilter = since === 'daily' ? 1 : since === 'weekly' ? 7 : 30;
        const sinceDate = new Date();
        sinceDate.setDate(sinceDate.getDate() - dateFilter);
        const dateStr = sinceDate.toISOString().split('T')[0];

        let query = `created:>${dateStr} stars:>10`;
        if (language) {
            query += ` language:${language}`;
        }

        const response = await axios.get(`${GITHUB_API}/search/repositories`, {
            params: {
                q: query,
                sort: 'stars',
                order: 'desc',
                per_page: limit
            },
            headers: {
                'User-Agent': USER_AGENT,
                'Accept': 'application/vnd.github.v3+json',
                ...(process.env.GITHUB_PAT && {
                    'Authorization': `token ${process.env.GITHUB_PAT}`
                })
            },
            timeout: 10000
        });

        return response.data.items.map(repo => ({
            id: repo.id,
            name: repo.name,
            fullName: repo.full_name,
            description: repo.description || 'No description available',
            url: repo.html_url,
            stars: repo.stargazers_count,
            forks: repo.forks_count,
            language: repo.language,
            topics: repo.topics || [],
            owner: {
                name: repo.owner.login,
                avatar: repo.owner.avatar_url
            }
        }));

    } catch (error) {
        console.error('Trending fetch error:', error.message);
        return [];
    }
}

/**
 * Get repository README content
 */
async function getRepoReadme(owner, repo) {
    try {
        const response = await axios.get(`${GITHUB_API}/repos/${owner}/${repo}/readme`, {
            headers: {
                'User-Agent': USER_AGENT,
                'Accept': 'application/vnd.github.v3.raw',
                ...(process.env.GITHUB_PAT && {
                    'Authorization': `token ${process.env.GITHUB_PAT}`
                })
            },
            timeout: 10000
        });

        return response.data;
    } catch (error) {
        return null;
    }
}

/**
 * Search repos by keywords (more flexible than topics)
 */
async function searchProjectsByKeywords(keywords, limit = 12) {
    try {
        const query = `${keywords.join(' ')} in:name,description,readme stars:>20`;
        
        const response = await axios.get(`${GITHUB_API}/search/repositories`, {
            params: {
                q: query,
                sort: 'stars',
                order: 'desc',
                per_page: limit
            },
            headers: {
                'User-Agent': USER_AGENT,
                'Accept': 'application/vnd.github.v3+json',
                ...(process.env.GITHUB_PAT && {
                    'Authorization': `token ${process.env.GITHUB_PAT}`
                })
            },
            timeout: 10000
        });

        return response.data.items.map(repo => ({
            id: repo.id,
            name: repo.name,
            fullName: repo.full_name,
            description: repo.description || 'No description available',
            url: repo.html_url,
            stars: repo.stargazers_count,
            forks: repo.forks_count,
            language: repo.language,
            topics: repo.topics || [],
            owner: {
                name: repo.owner.login,
                avatar: repo.owner.avatar_url,
                url: repo.owner.html_url
            }
        }));

    } catch (error) {
        console.error('Keyword search error:', error.message);
        return [];
    }
}

module.exports = {
    fetchGitHubProjects,
    fetchTrendingProjects,
    getRepoReadme,
    searchProjectsByKeywords
};
