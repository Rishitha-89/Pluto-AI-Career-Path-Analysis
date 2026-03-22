/**
 * Global Job Scrapers Index
 * 
 * Aggregates all platform-specific scrapers:
 * - RemoteOK (Global remote jobs)
 * - Glassdoor (Jobs + salary data)
 * - Wellfound/AngelList (Startup jobs)
 * - WeWorkRemotely (Remote jobs)
 * - Additional regional scrapers
 */

const cheerio = require('cheerio');
const { rateLimitedFetch, fetchViaScraperAPI, getRandomUserAgent } = require('./proxyManager');

// ============================================================================
// RemoteOK Scraper (API-based, most reliable)
// ============================================================================

async function fetchRemoteOKJobs(query, options = {}) {
    const { limit = 30, tags = [] } = options;
    
    try {
        console.log(`🔍 RemoteOK for: "${query}"`);
        
        const response = await rateLimitedFetch('default', async () => {
            return await fetch('https://remoteok.com/api', {
                headers: {
                    'User-Agent': getRandomUserAgent(),
                    'Accept': 'application/json'
                }
            });
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        
        // Filter and map jobs
        const jobs = data
            .slice(1) // First item is metadata
            .filter(job => {
                const searchText = `${job.position} ${job.company} ${job.description} ${(job.tags || []).join(' ')}`.toLowerCase();
                return searchText.includes(query.toLowerCase());
            })
            .slice(0, limit)
            .map(job => ({
                externalId: job.id?.toString() || `remoteok_${Date.now()}_${Math.random()}`,
                title: job.position,
                company: job.company,
                companyLogo: job.logo,
                location: job.location || 'Remote (Worldwide)',
                country: 'REMOTE',
                salaryMin: job.salary_min,
                salaryMax: job.salary_max,
                currency: 'USD',
                salaryDisplay: job.salary_min && job.salary_max 
                    ? `$${job.salary_min.toLocaleString()} - $${job.salary_max.toLocaleString()}` 
                    : 'Not disclosed',
                description: job.description?.substring(0, 500),
                applyUrl: job.apply_url || job.url || `https://remoteok.com/remote-jobs/${job.id}`,
                postedDate: job.date ? new Date(job.date) : null,
                source: 'remoteok',
                jobType: 'full-time',
                workMode: 'remote',
                skills: job.tags || []
            }));
        
        console.log(`   ✅ Found ${jobs.length} RemoteOK jobs`);
        return { success: true, jobs };
        
    } catch (error) {
        console.error('RemoteOK failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

// ============================================================================
// WeWorkRemotely Scraper
// ============================================================================

async function fetchWeWorkRemotelyJobs(query, options = {}) {
    const { category = null, limit = 30 } = options;
    
    try {
        console.log(`🔍 WeWorkRemotely for: "${query}"`);
        
        // WWR has category-based RSS feeds
        const categories = {
            'programming': 'programming',
            'design': 'design',
            'devops': 'devops-sysadmin',
            'product': 'product',
            'data': 'data',
            'marketing': 'marketing',
            'sales': 'sales',
            'customer-support': 'customer-support'
        };
        
        const categorySlug = category ? categories[category.toLowerCase()] : 'programming';
        const rssUrl = `https://weworkremotely.com/categories/${categorySlug}.rss`;
        
        const response = await fetch(rssUrl, {
            headers: { 'User-Agent': getRandomUserAgent() },
            redirect: 'follow'  // Follow redirects automatically
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const xml = await response.text();
        const $ = cheerio.load(xml, { xmlMode: true });
        
        const jobs = [];
        $('item').each((i, el) => {
            if (jobs.length >= limit) return false;
            
            const $item = $(el);
            const title = $item.find('title').text();
            const link = $item.find('link').text();
            const pubDate = $item.find('pubDate').text();
            const description = $item.find('description').text();
            
            // Filter by query
            if (!title.toLowerCase().includes(query.toLowerCase()) &&
                !description.toLowerCase().includes(query.toLowerCase())) {
                return;
            }
            
            // Parse company from title (format: "Company: Job Title")
            const titleParts = title.split(':');
            const company = titleParts.length > 1 ? titleParts[0].trim() : 'Company';
            const jobTitle = titleParts.length > 1 ? titleParts.slice(1).join(':').trim() : title;
            
            jobs.push({
                externalId: `wwr_${link.split('/').pop() || Date.now()}_${i}`,
                title: jobTitle,
                company,
                location: 'Remote (Worldwide)',
                country: 'REMOTE',
                description: cheerio.load(description).text().substring(0, 500),
                applyUrl: link,
                postedDate: pubDate ? new Date(pubDate) : null,
                source: 'weworkremotely',
                jobType: 'full-time',
                workMode: 'remote',
                skills: extractSkillsFromText(title + ' ' + description)
            });
        });
        
        console.log(`   ✅ Found ${jobs.length} WWR jobs`);
        return { success: true, jobs };
        
    } catch (error) {
        console.error('WeWorkRemotely failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

// ============================================================================
// Wellfound (AngelList) Scraper
// ============================================================================

async function fetchWellfoundJobs(query, options = {}) {
    const { location = '', limit = 25 } = options;
    
    try {
        console.log(`🔍 Wellfound for: "${query}"`);
        
        // Wellfound uses client-side rendering, use ScraperAPI
        const searchUrl = `https://wellfound.com/role/${encodeURIComponent(query.toLowerCase().replace(/\s+/g, '-'))}`;
        
        const html = await rateLimitedFetch('default', async () => {
            return await fetchViaScraperAPI(searchUrl, {
                render: true,
                country: 'us'
            });
        });
        
        const $ = cheerio.load(html);
        const jobs = [];
        
        // Wellfound job card selectors
        $('.styles_component__sCOQb, [data-test="StartupResult"], .styles_jobListing__v7lHp').each((i, el) => {
            if (jobs.length >= limit) return false;
            
            const $job = $(el);
            
            const title = $job.find('.styles_title__OWgbM, [data-test="JobListingName"]').text().trim();
            const company = $job.find('.styles_companyName__sHZDT, [data-test="StartupName"]').text().trim();
            const loc = $job.find('.styles_location__Sj1QT').text().trim();
            const salary = $job.find('.styles_compensation__dRW_j').text().trim();
            const link = $job.find('a').first().attr('href');
            const logo = $job.find('img').first().attr('src');
            
            if (title) {
                jobs.push({
                    externalId: `wellfound_${Date.now()}_${i}`,
                    title,
                    company: company || 'Startup',
                    companyLogo: logo,
                    location: loc || 'Remote',
                    country: 'US',
                    salaryDisplay: salary,
                    ...parseSalaryRange(salary),
                    applyUrl: link?.startsWith('http') ? link : `https://wellfound.com${link}`,
                    source: 'wellfound',
                    jobType: 'full-time',
                    workMode: loc?.toLowerCase().includes('remote') ? 'remote' : 'onsite',
                    skills: []
                });
            }
        });
        
        console.log(`   ✅ Found ${jobs.length} Wellfound jobs`);
        return { success: true, jobs };
        
    } catch (error) {
        console.error('Wellfound failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

// ============================================================================
// Glassdoor Scraper
// ============================================================================

async function fetchGlassdoorJobs(query, options = {}) {
    const { country = 'US', location = '', limit = 25 } = options;
    
    try {
        console.log(`🔍 Glassdoor for: "${query}" in ${country}`);
        
        // Glassdoor domains by country
        const domains = {
            US: 'www.glassdoor.com',
            UK: 'www.glassdoor.co.uk',
            IN: 'www.glassdoor.co.in',
            CA: 'www.glassdoor.ca',
            AU: 'www.glassdoor.com.au',
            DE: 'www.glassdoor.de'
        };
        
        const domain = domains[country.toUpperCase()] || domains.US;
        const searchUrl = `https://${domain}/Job/jobs.htm?sc.keyword=${encodeURIComponent(query)}`;
        
        const html = await rateLimitedFetch('glassdoor', async () => {
            return await fetchViaScraperAPI(searchUrl, {
                render: true,
                country: country.toLowerCase()
            });
        });
        
        const $ = cheerio.load(html);
        const jobs = [];
        
        // Glassdoor job card selectors
        $('.react-job-listing, [data-test="jobListing"], .JobCard_jobCard___1tLk').each((i, el) => {
            if (jobs.length >= limit) return false;
            
            const $job = $(el);
            
            const title = $job.find('[data-test="job-title"], .job-title, .JobCard_seoLink__WdqHZ').text().trim();
            const company = $job.find('[data-test="employer-name"], .employer-name').text().trim();
            const loc = $job.find('[data-test="emp-location"], .location').text().trim();
            const salary = $job.find('[data-test="salary-estimate"], .salary-estimate').text().trim();
            const rating = $job.find('[data-test="employer-rating"], .rating').text().trim();
            const link = $job.find('a').first().attr('href');
            
            if (title) {
                jobs.push({
                    externalId: `glassdoor_${Date.now()}_${i}`,
                    title,
                    company: company || 'Company',
                    location: loc || country,
                    country: country.toUpperCase(),
                    companyRating: rating ? parseFloat(rating) : null,
                    salaryDisplay: salary,
                    ...parseSalaryRange(salary),
                    applyUrl: link?.startsWith('http') ? link : `https://${domain}${link}`,
                    source: 'glassdoor',
                    workMode: loc?.toLowerCase().includes('remote') ? 'remote' : 'onsite',
                    skills: []
                });
            }
        });
        
        console.log(`   ✅ Found ${jobs.length} Glassdoor jobs`);
        return { success: true, jobs };
        
    } catch (error) {
        console.error('Glassdoor failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

// ============================================================================
// Helper Functions
// ============================================================================

function extractSkillsFromText(text) {
    if (!text) return [];
    
    const skills = [];
    const keywords = [
        'Python', 'Java', 'JavaScript', 'TypeScript', 'React', 'Angular', 'Vue',
        'Node.js', 'Go', 'Golang', 'Rust', 'Ruby', 'Rails', 'Django', 'Flask',
        'FastAPI', 'Spring', 'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes',
        'PostgreSQL', 'MongoDB', 'Redis', 'GraphQL', 'REST', 'Machine Learning',
        'AI', 'Data Science', 'TensorFlow', 'PyTorch', 'iOS', 'Android', 'Swift',
        'Kotlin', 'Flutter', 'React Native', 'DevOps', 'CI/CD', 'Terraform'
    ];
    
    const lowerText = text.toLowerCase();
    for (const keyword of keywords) {
        if (lowerText.includes(keyword.toLowerCase())) {
            skills.push(keyword);
        }
    }
    
    return [...new Set(skills)];
}

function parseSalaryRange(text) {
    if (!text) return {};
    
    // Parse patterns like "$100K - $150K" or "€80,000 - €120,000"
    const match = text.match(/[\$€£₹]?\s*(\d{1,3}(?:,\d{3})*(?:K)?)\s*-?\s*[\$€£₹]?\s*(\d{1,3}(?:,\d{3})*(?:K)?)?/i);
    
    if (match) {
        let min = match[1].replace(/,/g, '');
        let max = match[2]?.replace(/,/g, '') || min;
        
        // Handle K notation
        if (min.includes('K') || min.includes('k')) {
            min = parseFloat(min) * 1000;
        } else {
            min = parseFloat(min);
        }
        
        if (max.includes('K') || max.includes('k')) {
            max = parseFloat(max) * 1000;
        } else {
            max = parseFloat(max);
        }
        
        // Determine currency
        let currency = 'USD';
        if (text.includes('€')) currency = 'EUR';
        else if (text.includes('£')) currency = 'GBP';
        else if (text.includes('₹')) currency = 'INR';
        
        return {
            salaryMin: Math.round(min),
            salaryMax: Math.round(max),
            currency
        };
    }
    
    return {};
}

// ============================================================================
// Exports
// ============================================================================

module.exports = {
    fetchRemoteOKJobs,
    fetchWeWorkRemotelyJobs,
    fetchWellfoundJobs,
    fetchGlassdoorJobs,
    extractSkillsFromText,
    parseSalaryRange
};
