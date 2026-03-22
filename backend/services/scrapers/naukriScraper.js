/**
 * Naukri.com Job Scraper
 * 
 * India's largest job portal.
 * Uses RSS feeds and HTML scraping.
 */

const cheerio = require('cheerio');
const RssParser = require('rss-parser');
const { rateLimitedFetch, fetchViaScraperAPI, getRandomUserAgent } = require('./proxyManager');

const rssParser = new RssParser();
const BASE_URL = 'https://www.naukri.com';

// Naukri experience level mapping
const EXPERIENCE_LEVELS = {
    'fresher': '0-1',
    'entry': '1-3',
    'mid': '3-5',
    'senior': '5-10',
    'lead': '10-15',
    'executive': '15-50'
};

/**
 * Fetch jobs from Naukri RSS feed
 */
async function fetchNaukriRSS(query, options = {}) {
    const {
        location = '',
        experience = null,
        limit = 50
    } = options;
    
    try {
        console.log(`🔍 Naukri RSS for: "${query}"`);
        
        // Build RSS URL
        let rssUrl = `${BASE_URL}/jobboard/rss.php?farea=${encodeURIComponent(query)}`;
        if (location) {
            rssUrl += `&ql=${encodeURIComponent(location)}`;
        }
        if (experience) {
            const expRange = EXPERIENCE_LEVELS[experience.toLowerCase()] || experience;
            rssUrl += `&xt=${expRange}`;
        }
        
        const feed = await rssParser.parseURL(rssUrl);
        
        const jobs = feed.items.slice(0, limit).map((item, idx) => {
            const titleParts = parseNaukriTitle(item.title);
            
            return {
                externalId: extractNaukriJobId(item.link) || `naukri_${Date.now()}_${idx}`,
                title: titleParts.title || item.title,
                company: titleParts.company || 'Company',
                location: item.source || extractLocationFromContent(item.contentSnippet),
                country: 'IN',
                description: cleanContent(item.contentSnippet || item.content),
                experience: titleParts.experience,
                applyUrl: item.link,
                postedDate: item.pubDate ? new Date(item.pubDate) : null,
                source: 'naukri',
                workMode: determineWorkMode(item.title, item.contentSnippet),
                skills: extractSkillsFromContent(item.contentSnippet)
            };
        });
        
        console.log(`   ✅ Found ${jobs.length} Naukri RSS jobs`);
        return { success: true, jobs };
        
    } catch (error) {
        console.error('Naukri RSS failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

/**
 * Scrape Naukri search results
 */
async function scrapeNaukri(query, options = {}) {
    const {
        location = '',
        experience = null,
        workMode = null,
        salaryMin = null,
        limit = 30
    } = options;
    
    try {
        console.log(`🔍 Naukri scraping for: "${query}"`);
        
        // Build search URL
        const slug = query.toLowerCase().replace(/\s+/g, '-');
        let searchUrl = `${BASE_URL}/${slug}-jobs`;
        
        if (location) {
            searchUrl += `-in-${location.toLowerCase().replace(/\s+/g, '-')}`;
        }
        
        // Add query parameters
        const params = new URLSearchParams();
        if (experience) {
            const expRange = EXPERIENCE_LEVELS[experience.toLowerCase()];
            if (expRange) params.append('experience', expRange);
        }
        if (workMode === 'remote') {
            params.append('wfhType', '2'); // Work from home
        }
        if (salaryMin) {
            params.append('ctcFrom', Math.floor(salaryMin / 100000).toString());
        }
        
        const queryString = params.toString();
        if (queryString) {
            searchUrl += `?${queryString}`;
        }
        
        // Use ScraperAPI for anti-bot handling
        const html = await rateLimitedFetch('naukri', async () => {
            return await fetchViaScraperAPI(searchUrl, {
                country: 'in',
                render: true
            });
        });
        
        const jobs = parseNaukriHTML(html, limit);
        
        console.log(`   ✅ Scraped ${jobs.length} Naukri jobs`);
        return { success: true, jobs };
        
    } catch (error) {
        console.error('Naukri scraping failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

/**
 * Parse Naukri HTML to extract jobs
 */
function parseNaukriHTML(html, limit = 30) {
    const $ = cheerio.load(html);
    const jobs = [];
    
    // Naukri job card selectors
    const selectors = [
        '.jobTuple',
        '.srp-jobtuple-wrapper',
        'article.jobTuple',
        '[data-job-id]'
    ];
    
    for (const selector of selectors) {
        $(selector).each((i, el) => {
            if (jobs.length >= limit) return false;
            
            const $job = $(el);
            
            // Job ID
            const jobId = $job.attr('data-job-id') || 
                         $job.attr('data-jd-id') || 
                         `naukri_${Date.now()}_${i}`;
            
            // Title
            const title = $job.find('.title, .jobTitle, .desig').text().trim() ||
                         $job.find('a.title').attr('title');
            
            // Company
            const company = $job.find('.companyInfo .name, .subTitle .org, a.subTitle').text().trim();
            
            // Experience
            const experience = $job.find('.exp, .experience').text().trim();
            
            // Salary
            const salary = $job.find('.salary, .sal').text().trim();
            const salaryInfo = parseSalary(salary);
            
            // Location
            const location = $job.find('.location, .loc').text().trim();
            
            // Skills
            const skills = [];
            $job.find('.tags .tag, .skills .skill, .ellipsis.fleft.fs12.grey-text').each((_, el) => {
                const skill = $(el).text().trim();
                if (skill) skills.push(skill);
            });
            
            // Description snippet
            const description = $job.find('.job-description, .jobDescp').text().trim();
            
            // Link
            const link = $job.find('a.title, a[title]').first().attr('href');
            
            // Posted date
            const postedText = $job.find('.jobtupleHeader .ni-job-tuple-icon').next().text().trim() ||
                              $job.find('.date').text().trim();
            
            if (title) {
                jobs.push({
                    externalId: jobId.toString(),
                    title,
                    company: company || 'Company',
                    location: location || 'India',
                    country: 'IN',
                    experience,
                    ...salaryInfo,
                    currency: 'INR',
                    description,
                    applyUrl: link?.startsWith('http') ? link : `${BASE_URL}${link}`,
                    source: 'naukri',
                    workMode: determineWorkMode(title, location),
                    experienceLevel: mapExperienceToLevel(experience),
                    skills,
                    postedInfo: postedText
                });
            }
        });
        
        if (jobs.length > 0) break;
    }
    
    return jobs;
}

/**
 * Generate Naukri direct search URL
 */
function generateNaukriUrl(query, options = {}) {
    const { location = '', workMode = null, experience = null } = options;
    
    const slug = query.toLowerCase().replace(/\s+/g, '-');
    let url = `${BASE_URL}/${slug}-jobs`;
    
    if (location) {
        url += `-in-${location.toLowerCase().replace(/\s+/g, '-')}`;
    }
    
    const params = [];
    if (workMode === 'remote') {
        params.push('wfhType=2');
    }
    if (experience) {
        const expRange = EXPERIENCE_LEVELS[experience.toLowerCase()];
        if (expRange) params.push(`experience=${expRange}`);
    }
    
    if (params.length > 0) {
        url += `?${params.join('&')}`;
    }
    
    return url;
}

// Helper functions
function parseNaukriTitle(title) {
    // Naukri RSS titles often include company and experience
    // Format: "Job Title - Company Name - Experience"
    const parts = title?.split(' - ') || [title];
    
    return {
        title: parts[0]?.trim(),
        company: parts[1]?.trim(),
        experience: parts[2]?.trim()
    };
}

function extractNaukriJobId(url) {
    if (!url) return null;
    // Extract job ID from URL like /job-listing/...-jid-xxxxx
    const match = url.match(/jid[-_]?(\d+)|\/(\d+)\?/);
    return match ? (match[1] || match[2]) : null;
}

function extractLocationFromContent(content) {
    const match = content?.match(/(?:Location|City):\s*([^|,\n]+)/i);
    return match ? match[1].trim() : 'India';
}

function cleanContent(html) {
    if (!html) return '';
    return cheerio.load(html).text().trim().substring(0, 500);
}

function determineWorkMode(title, location) {
    const text = `${title} ${location}`.toLowerCase();
    if (text.includes('remote') || text.includes('work from home') || text.includes('wfh')) {
        return 'remote';
    }
    if (text.includes('hybrid')) {
        return 'hybrid';
    }
    return 'onsite';
}

function extractSkillsFromContent(content) {
    if (!content) return [];
    
    const skills = [];
    const keywords = [
        'Python', 'Java', 'JavaScript', 'React', 'Angular', 'Node.js', 'SQL',
        'MongoDB', 'AWS', 'Azure', 'Docker', 'Kubernetes', 'Machine Learning',
        'Data Science', 'AI', 'Deep Learning', 'TensorFlow', 'PyTorch',
        'Spring Boot', 'Microservices', 'REST API', 'GraphQL', 'Django',
        'Flask', 'FastAPI', 'Vue.js', 'TypeScript', 'Go', 'Rust', 'Scala'
    ];
    
    for (const keyword of keywords) {
        if (content.toLowerCase().includes(keyword.toLowerCase())) {
            skills.push(keyword);
        }
    }
    
    return skills;
}

function parseSalary(text) {
    if (!text) return { salaryDisplay: 'Not disclosed' };
    
    // Parse patterns like "3-6 Lacs PA" or "₹3,00,000 - ₹6,00,000"
    const lacMatch = text.match(/(\d+(?:\.\d+)?)\s*-?\s*(\d+(?:\.\d+)?)?\s*(?:Lacs?|Lakhs?|L)/i);
    const rupeeMatch = text.match(/₹?\s*(\d{1,3}(?:,\d{2,3})*)\s*-?\s*₹?\s*(\d{1,3}(?:,\d{2,3})*)?/);
    
    if (lacMatch) {
        const min = parseFloat(lacMatch[1]) * 100000;
        const max = lacMatch[2] ? parseFloat(lacMatch[2]) * 100000 : min;
        
        return {
            salaryMin: Math.round(min),
            salaryMax: Math.round(max),
            salaryDisplay: text
        };
    }
    
    if (rupeeMatch) {
        const min = parseInt(rupeeMatch[1].replace(/,/g, ''), 10);
        const max = rupeeMatch[2] ? parseInt(rupeeMatch[2].replace(/,/g, ''), 10) : min;
        
        return {
            salaryMin: min,
            salaryMax: max,
            salaryDisplay: text
        };
    }
    
    return { salaryDisplay: text };
}

function mapExperienceToLevel(expText) {
    if (!expText) return null;
    
    const match = expText.match(/(\d+)/);
    if (!match) return null;
    
    const years = parseInt(match[1], 10);
    if (years === 0) return 'fresher';
    if (years <= 2) return 'entry';
    if (years <= 5) return 'mid';
    if (years <= 10) return 'senior';
    return 'lead';
}

module.exports = {
    fetchNaukriRSS,
    scrapeNaukri,
    parseNaukriHTML,
    generateNaukriUrl
};
