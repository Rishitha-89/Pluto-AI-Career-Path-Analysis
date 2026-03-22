/**
 * Topic Learning Resources Scraper
 * 
 * Fetches real-time learning content from multiple sources:
 * - YouTube (tutorials, courses)
 * - W3Schools (web dev tutorials)
 * - GeeksforGeeks (CS fundamentals, DSA, programming)
 * - MDN Web Docs (web standards)
 * - freeCodeCamp (free courses)
 * - Dev.to (articles)
 * - GitHub (repositories, examples)
 */

const axios = require('axios');
const cheerio = require('cheerio');

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

// Cache for resources (30 minutes TTL)
const resourceCache = new Map();
const CACHE_TTL = 1800000;

/**
 * Fetch YouTube tutorials for a topic
 */
async function fetchYouTubeResources(topic, limit = 6) {
    const cacheKey = `youtube_${topic}`;
    if (resourceCache.has(cacheKey)) {
        const cached = resourceCache.get(cacheKey);
        if (Date.now() - cached.timestamp < CACHE_TTL) {
            return cached.data;
        }
    }

    try {
        const searchQuery = encodeURIComponent(`${topic} tutorial`);
        const response = await axios.get(
            `https://www.youtube.com/results?search_query=${searchQuery}`,
            {
                headers: { 'User-Agent': USER_AGENT },
                timeout: 10000
            }
        );

        const html = response.data;
        const resources = [];

        // Extract video data from YouTube's initial data
        const ytInitialDataMatch = html.match(/var ytInitialData = ({.+?});/);
        if (ytInitialDataMatch) {
            try {
                const ytData = JSON.parse(ytInitialDataMatch[1]);
                const contents = ytData?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents || [];
                
                for (const item of contents) {
                    if (resources.length >= limit) break;
                    
                    const videoRenderer = item.videoRenderer;
                    if (videoRenderer) {
                        const videoId = videoRenderer.videoId;
                        const title = videoRenderer.title?.runs?.[0]?.text || '';
                        const channel = videoRenderer.ownerText?.runs?.[0]?.text || '';
                        const views = videoRenderer.viewCountText?.simpleText || '';
                        const duration = videoRenderer.lengthText?.simpleText || '';
                        const thumbnail = videoRenderer.thumbnail?.thumbnails?.[0]?.url || '';
                        
                        resources.push({
                            id: videoId,
                            title: title,
                            url: `https://www.youtube.com/watch?v=${videoId}`,
                            channel: channel,
                            views: views,
                            duration: duration,
                            thumbnail: thumbnail.replace('hqdefault', 'mqdefault'),
                            source: 'youtube',
                            type: 'video'
                        });
                    }
                }
            } catch (parseError) {
                console.log('YouTube parsing error:', parseError.message);
            }
        }

        // Fallback: Generate curated YouTube search links
        if (resources.length === 0) {
            resources.push(
                {
                    id: 'yt-search-1',
                    title: `${topic} - Full Tutorial`,
                    url: `https://www.youtube.com/results?search_query=${searchQuery}+full+course`,
                    channel: 'YouTube Search',
                    source: 'youtube',
                    type: 'search'
                },
                {
                    id: 'yt-search-2',
                    title: `${topic} for Beginners`,
                    url: `https://www.youtube.com/results?search_query=${searchQuery}+for+beginners`,
                    channel: 'YouTube Search',
                    source: 'youtube',
                    type: 'search'
                },
                {
                    id: 'yt-fcc',
                    title: `${topic} - freeCodeCamp`,
                    url: `https://www.youtube.com/results?search_query=${searchQuery}+freecodecamp`,
                    channel: 'freeCodeCamp',
                    source: 'youtube',
                    type: 'search'
                }
            );
        }

        resourceCache.set(cacheKey, { data: resources, timestamp: Date.now() });
        return resources;
    } catch (error) {
        console.error('YouTube fetch error:', error.message);
        return [{
            id: 'yt-fallback',
            title: `Search "${topic}" on YouTube`,
            url: `https://www.youtube.com/results?search_query=${encodeURIComponent(topic + ' tutorial')}`,
            source: 'youtube',
            type: 'search'
        }];
    }
}

/**
 * Fetch W3Schools tutorials
 */
async function fetchW3SchoolsResources(topic) {
    const topicLower = topic.toLowerCase();
    const resources = [];
    
    // W3Schools topic mapping
    const w3Mapping = {
        'html': { path: 'html', title: 'HTML Tutorial' },
        'css': { path: 'css', title: 'CSS Tutorial' },
        'javascript': { path: 'js', title: 'JavaScript Tutorial' },
        'python': { path: 'python', title: 'Python Tutorial' },
        'sql': { path: 'sql', title: 'SQL Tutorial' },
        'react': { path: 'react', title: 'React Tutorial' },
        'node': { path: 'nodejs', title: 'Node.js Tutorial' },
        'typescript': { path: 'typescript', title: 'TypeScript Tutorial' },
        'git': { path: 'git', title: 'Git Tutorial' },
        'bootstrap': { path: 'bootstrap5', title: 'Bootstrap 5 Tutorial' },
        'jquery': { path: 'jquery', title: 'jQuery Tutorial' },
        'php': { path: 'php', title: 'PHP Tutorial' },
        'java': { path: 'java', title: 'Java Tutorial' },
        'c++': { path: 'cpp', title: 'C++ Tutorial' },
        'c#': { path: 'cs', title: 'C# Tutorial' },
        'mongodb': { path: 'mongodb', title: 'MongoDB Tutorial' },
        'mysql': { path: 'mysql', title: 'MySQL Tutorial' },
        'json': { path: 'js/js_json_intro', title: 'JSON Tutorial' },
        'ajax': { path: 'js/js_ajax_intro', title: 'AJAX Tutorial' },
        'api': { path: 'js/js_api_intro', title: 'Web APIs Tutorial' },
        'django': { path: 'django', title: 'Django Tutorial' },
        'numpy': { path: 'python/numpy', title: 'NumPy Tutorial' },
        'pandas': { path: 'python/pandas', title: 'Pandas Tutorial' },
        'machine learning': { path: 'python/python_ml_getting_started', title: 'Machine Learning Tutorial' }
    };

    // Find matching tutorial
    for (const [key, value] of Object.entries(w3Mapping)) {
        if (topicLower.includes(key)) {
            resources.push({
                id: `w3s-${key}`,
                title: value.title,
                url: `https://www.w3schools.com/${value.path}/`,
                description: `Learn ${key} with interactive examples and exercises`,
                source: 'w3schools',
                type: 'tutorial',
                features: ['Interactive Examples', 'Try It Yourself', 'Exercises', 'Quizzes']
            });
        }
    }

    // Add general search if no specific match
    if (resources.length === 0) {
        resources.push({
            id: 'w3s-search',
            title: `Search "${topic}" on W3Schools`,
            url: `https://www.w3schools.com/search/search_result.asp?search_result=1&search_word=${encodeURIComponent(topic)}`,
            source: 'w3schools',
            type: 'search'
        });
    }

    return resources;
}

/**
 * Fetch GeeksforGeeks articles and tutorials
 */
async function fetchGeeksforGeeksResources(topic, limit = 5) {
    const cacheKey = `gfg_${topic}`;
    if (resourceCache.has(cacheKey)) {
        const cached = resourceCache.get(cacheKey);
        if (Date.now() - cached.timestamp < CACHE_TTL) {
            return cached.data;
        }
    }

    try {
        const searchQuery = encodeURIComponent(topic);
        const response = await axios.get(
            `https://www.geeksforgeeks.org/search/${searchQuery}/`,
            {
                headers: { 'User-Agent': USER_AGENT },
                timeout: 10000
            }
        );

        const $ = cheerio.load(response.data);
        const resources = [];

        // Try to extract article links
        $('a.gc-card__title, article a, .gfg-article-card a').each((i, el) => {
            if (resources.length >= limit) return false;
            
            const title = $(el).text().trim();
            const url = $(el).attr('href');
            
            if (title && url && url.includes('geeksforgeeks.org')) {
                resources.push({
                    id: `gfg-${i}`,
                    title: title,
                    url: url.startsWith('http') ? url : `https://www.geeksforgeeks.org${url}`,
                    source: 'geeksforgeeks',
                    type: 'article'
                });
            }
        });

        // Fallback to curated links
        if (resources.length === 0) {
            const topicSlug = topic.toLowerCase().replace(/\s+/g, '-');
            resources.push(
                {
                    id: 'gfg-search',
                    title: `${topic} - GeeksforGeeks`,
                    url: `https://www.geeksforgeeks.org/${topicSlug}/`,
                    source: 'geeksforgeeks',
                    type: 'tutorial'
                },
                {
                    id: 'gfg-practice',
                    title: `Practice ${topic} Problems`,
                    url: `https://practice.geeksforgeeks.org/explore?page=1&search=${searchQuery}`,
                    source: 'geeksforgeeks',
                    type: 'practice'
                }
            );
        }

        resourceCache.set(cacheKey, { data: resources, timestamp: Date.now() });
        return resources;
    } catch (error) {
        console.error('GeeksforGeeks fetch error:', error.message);
        const searchQuery = encodeURIComponent(topic);
        return [
            {
                id: 'gfg-fallback',
                title: `Learn ${topic} on GeeksforGeeks`,
                url: `https://www.geeksforgeeks.org/search/${searchQuery}/`,
                source: 'geeksforgeeks',
                type: 'search'
            }
        ];
    }
}

/**
 * Fetch MDN Web Docs resources
 */
async function fetchMDNResources(topic) {
    const resources = [];
    const topicLower = topic.toLowerCase();
    
    // MDN topic mapping for web technologies
    const mdnMapping = {
        'html': { path: 'HTML', title: 'HTML Guide' },
        'css': { path: 'CSS', title: 'CSS Guide' },
        'javascript': { path: 'JavaScript', title: 'JavaScript Guide' },
        'dom': { path: 'Web/API/Document_Object_Model', title: 'DOM Reference' },
        'api': { path: 'Web/API', title: 'Web APIs' },
        'fetch': { path: 'Web/API/Fetch_API', title: 'Fetch API Guide' },
        'async': { path: 'Learn/JavaScript/Asynchronous', title: 'Asynchronous JavaScript' },
        'promises': { path: 'Web/JavaScript/Reference/Global_Objects/Promise', title: 'Promises Guide' },
        'http': { path: 'Web/HTTP', title: 'HTTP Guide' },
        'web components': { path: 'Web/API/Web_components', title: 'Web Components' },
        'accessibility': { path: 'Web/Accessibility', title: 'Accessibility Guide' },
        'responsive': { path: 'Learn/CSS/CSS_layout/Responsive_Design', title: 'Responsive Design' }
    };

    for (const [key, value] of Object.entries(mdnMapping)) {
        if (topicLower.includes(key)) {
            resources.push({
                id: `mdn-${key}`,
                title: value.title,
                url: `https://developer.mozilla.org/en-US/docs/${value.path}`,
                description: 'Official Mozilla documentation',
                source: 'mdn',
                type: 'documentation',
                features: ['Official Docs', 'Examples', 'Browser Compatibility']
            });
        }
    }

    // Add search fallback
    if (resources.length === 0) {
        resources.push({
            id: 'mdn-search',
            title: `Search "${topic}" on MDN`,
            url: `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(topic)}`,
            source: 'mdn',
            type: 'search'
        });
    }

    return resources;
}

/**
 * Fetch freeCodeCamp resources
 */
async function fetchFreeCodeCampResources(topic) {
    const resources = [];
    const topicLower = topic.toLowerCase();
    
    // freeCodeCamp curriculum mapping
    const fccMapping = {
        'html': { path: 'responsive-web-design', title: 'Responsive Web Design Certification' },
        'css': { path: 'responsive-web-design', title: 'Responsive Web Design Certification' },
        'javascript': { path: 'javascript-algorithms-and-data-structures', title: 'JavaScript Algorithms & Data Structures' },
        'react': { path: 'front-end-development-libraries', title: 'Front End Development Libraries' },
        'node': { path: 'back-end-development-and-apis', title: 'Back End Development & APIs' },
        'python': { path: 'scientific-computing-with-python', title: 'Scientific Computing with Python' },
        'data analysis': { path: 'data-analysis-with-python', title: 'Data Analysis with Python' },
        'machine learning': { path: 'machine-learning-with-python', title: 'Machine Learning with Python' },
        'database': { path: 'relational-database', title: 'Relational Database Certification' },
        'sql': { path: 'relational-database', title: 'Relational Database Certification' },
        'api': { path: 'back-end-development-and-apis', title: 'Back End Development & APIs' }
    };

    for (const [key, value] of Object.entries(fccMapping)) {
        if (topicLower.includes(key)) {
            resources.push({
                id: `fcc-${key}`,
                title: value.title,
                url: `https://www.freecodecamp.org/learn/${value.path}/`,
                description: 'Free interactive coding curriculum',
                source: 'freecodecamp',
                type: 'course',
                features: ['Free', 'Interactive', 'Certificate']
            });
            break; // Only add one curriculum
        }
    }

    // Add news/articles search
    resources.push({
        id: 'fcc-news',
        title: `${topic} Articles on freeCodeCamp`,
        url: `https://www.freecodecamp.org/news/search/?query=${encodeURIComponent(topic)}`,
        source: 'freecodecamp',
        type: 'articles'
    });

    return resources;
}

/**
 * Fetch GitHub learning resources
 */
async function fetchGitHubResources(topic, limit = 4) {
    const cacheKey = `github_${topic}`;
    if (resourceCache.has(cacheKey)) {
        const cached = resourceCache.get(cacheKey);
        if (Date.now() - cached.timestamp < CACHE_TTL) {
            return cached.data;
        }
    }

    try {
        // Search for learning/tutorial repositories
        const searchQuery = encodeURIComponent(`${topic} tutorial OR course OR learn`);
        const response = await axios.get(
            `https://api.github.com/search/repositories?q=${searchQuery}&sort=stars&order=desc&per_page=${limit}`,
            {
                headers: {
                    'Accept': 'application/vnd.github.v3+json',
                    'User-Agent': USER_AGENT
                },
                timeout: 10000
            }
        );

        const resources = response.data.items?.map((repo, i) => ({
            id: `gh-${repo.id}`,
            title: repo.name,
            url: repo.html_url,
            description: repo.description?.substring(0, 100) || 'Learning repository',
            stars: repo.stargazers_count,
            language: repo.language,
            source: 'github',
            type: 'repository'
        })) || [];

        resourceCache.set(cacheKey, { data: resources, timestamp: Date.now() });
        return resources;
    } catch (error) {
        console.error('GitHub fetch error:', error.message);
        return [{
            id: 'gh-search',
            title: `${topic} Learning Resources on GitHub`,
            url: `https://github.com/search?q=${encodeURIComponent(topic + ' tutorial')}&type=repositories&s=stars`,
            source: 'github',
            type: 'search'
        }];
    }
}

/**
 * Fetch Dev.to articles
 */
async function fetchDevToResources(topic, limit = 4) {
    const cacheKey = `devto_${topic}`;
    if (resourceCache.has(cacheKey)) {
        const cached = resourceCache.get(cacheKey);
        if (Date.now() - cached.timestamp < CACHE_TTL) {
            return cached.data;
        }
    }

    try {
        const response = await axios.get(
            `https://dev.to/api/articles?tag=${encodeURIComponent(topic.toLowerCase().replace(/\s+/g, ''))}&per_page=${limit}`,
            {
                headers: { 'User-Agent': USER_AGENT },
                timeout: 10000
            }
        );

        const resources = response.data?.map(article => ({
            id: `devto-${article.id}`,
            title: article.title,
            url: article.url,
            author: article.user?.name || 'Dev.to Author',
            readingTime: article.reading_time_minutes,
            reactions: article.positive_reactions_count,
            source: 'devto',
            type: 'article'
        })) || [];

        resourceCache.set(cacheKey, { data: resources, timestamp: Date.now() });
        return resources;
    } catch (error) {
        console.error('Dev.to fetch error:', error.message);
        return [{
            id: 'devto-search',
            title: `${topic} Articles on Dev.to`,
            url: `https://dev.to/search?q=${encodeURIComponent(topic)}`,
            source: 'devto',
            type: 'search'
        }];
    }
}

/**
 * Generate topic-specific subtopics for a week's learning
 */
function generateTopicsForWeek(weekTitle, weekDescription, weekIndex) {
    const title = weekTitle.toLowerCase();
    const desc = weekDescription?.toLowerCase() || '';
    
    // Topic mappings based on common week titles
    const topicMappings = {
        // DevOps topics
        'ci/cd': ['Jenkins Basics', 'GitHub Actions', 'GitLab CI Pipelines'],
        'cloud': ['AWS Fundamentals', 'Cloud Architecture', 'Serverless Computing'],
        'docker': ['Docker Basics', 'Dockerfile Creation', 'Docker Compose'],
        'kubernetes': ['K8s Architecture', 'Pods and Services', 'Deployments'],
        'terraform': ['IaC Basics', 'Terraform Syntax', 'State Management'],
        'monitoring': ['Prometheus Setup', 'Grafana Dashboards', 'Log Management'],
        
        // Web Development
        'html': ['HTML Structure', 'Semantic HTML', 'HTML Forms'],
        'css': ['CSS Selectors', 'Flexbox Layout', 'CSS Grid'],
        'javascript': ['JS Fundamentals', 'DOM Manipulation', 'Async JavaScript'],
        'react': ['React Components', 'React Hooks', 'State Management'],
        'node': ['Node.js Basics', 'Express.js', 'REST APIs'],
        'typescript': ['TS Basics', 'Type System', 'Interfaces'],
        
        // Data Science / ML
        'python': ['Python Basics', 'Data Types', 'Functions & OOP'],
        'data analysis': ['Pandas Basics', 'Data Cleaning', 'Visualization'],
        'machine learning': ['ML Fundamentals', 'Supervised Learning', 'Model Training'],
        'deep learning': ['Neural Networks', 'TensorFlow/PyTorch', 'CNN/RNN'],
        'sql': ['SQL Queries', 'Joins & Subqueries', 'Database Design'],
        
        // General
        'fundamentals': ['Core Concepts', 'Best Practices', 'Hands-on Practice'],
        'advanced': ['Advanced Patterns', 'Optimization', 'Real-world Projects'],
        'getting started': ['Environment Setup', 'First Project', 'Basic Concepts'],
        'introduction': ['Overview', 'Key Concepts', 'Getting Started'],
        'basics': ['Fundamentals', 'Core Concepts', 'First Steps']
    };

    // Find matching topics
    for (const [key, topics] of Object.entries(topicMappings)) {
        if (title.includes(key) || desc.includes(key)) {
            return topics.map((topic, i) => ({
                id: `${weekIndex}_topic${i + 1}`,
                name: topic,
                searchTerm: topic
            }));
        }
    }

    // Default topics based on week title
    const mainTopic = weekTitle.replace(/week\s*\d+:?\s*/i, '').trim();
    return [
        { id: `${weekIndex}_topic1`, name: `${mainTopic} Basics`, searchTerm: `${mainTopic} basics tutorial` },
        { id: `${weekIndex}_topic2`, name: `${mainTopic} Practice`, searchTerm: `${mainTopic} examples` },
        { id: `${weekIndex}_topic3`, name: `${mainTopic} Projects`, searchTerm: `${mainTopic} project tutorial` }
    ];
}

/**
 * Fetch all resources for a topic from multiple sources
 */
async function fetchAllResources(topic) {
    console.log(`📚 Fetching learning resources for: "${topic}"`);
    
    const [youtube, w3schools, gfg, mdn, fcc, github, devto] = await Promise.allSettled([
        fetchYouTubeResources(topic),
        fetchW3SchoolsResources(topic),
        fetchGeeksforGeeksResources(topic),
        fetchMDNResources(topic),
        fetchFreeCodeCampResources(topic),
        fetchGitHubResources(topic),
        fetchDevToResources(topic)
    ]);

    return {
        youtube: youtube.status === 'fulfilled' ? youtube.value : [],
        w3schools: w3schools.status === 'fulfilled' ? w3schools.value : [],
        geeksforgeeks: gfg.status === 'fulfilled' ? gfg.value : [],
        mdn: mdn.status === 'fulfilled' ? mdn.value : [],
        freecodecamp: fcc.status === 'fulfilled' ? fcc.value : [],
        github: github.status === 'fulfilled' ? github.value : [],
        devto: devto.status === 'fulfilled' ? devto.value : [],
        meta: {
            topic,
            fetchedAt: new Date().toISOString(),
            sources: 7
        }
    };
}

module.exports = {
    fetchAllResources,
    fetchYouTubeResources,
    fetchW3SchoolsResources,
    fetchGeeksforGeeksResources,
    fetchMDNResources,
    fetchFreeCodeCampResources,
    fetchGitHubResources,
    fetchDevToResources,
    generateTopicsForWeek
};
