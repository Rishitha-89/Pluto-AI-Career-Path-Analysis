/**
 * LinkedIn Job Scraper
 * 
 * Uses multiple methods:
 * 1. LinkedIn RSS feeds (most reliable)
 * 2. LinkedIn public job search API
 * 3. Puppeteer scraping with stealth (fallback)
 */

const cheerio = require('cheerio');
const RssParser = require('rss-parser');
const { rateLimitedFetch, scrapePage, getRandomUserAgent } = require('./proxyManager');

const rssParser = new RssParser({
    customFields: {
        item: ['company', 'location', 'pubDate']
    }
});

// Country-specific LinkedIn domains
const LINKEDIN_DOMAINS = {
    US: 'www.linkedin.com',
    IN: 'in.linkedin.com',
    UK: 'uk.linkedin.com',
    CA: 'ca.linkedin.com',
    AU: 'au.linkedin.com',
    DE: 'de.linkedin.com',
    FR: 'fr.linkedin.com',
    SG: 'sg.linkedin.com',
    AE: 'ae.linkedin.com',
    NL: 'nl.linkedin.com'
};

/**
 * Get LinkedIn location code for country
 */
function getLocationCode(country) {
    const codes = {
        US: '103644278',
        IN: '102713980',
        UK: '101165590',
        CA: '101174742',
        AU: '101452733',
        DE: '101282230',
        FR: '105015875',
        SG: '102454443',
        AE: '104305776',
        NL: '102890719',
        JP: '101355337'
    };
    return codes[country.toUpperCase()] || codes.US;
}

/**
 * Parse experience level to LinkedIn filter
 */
function getExperienceLevelFilter(level) {
    const levels = {
        'internship': '1',
        'entry': '2',
        'associate': '3',
        'mid': '4',
        'senior': '5',
        'director': '6',
        'executive': '7'
    };
    return levels[level?.toLowerCase()] || '';
}

/**
 * Parse job type to LinkedIn filter
 */
function getJobTypeFilter(type) {
    const types = {
        'full-time': 'F',
        'part-time': 'P',
        'contract': 'C',
        'temporary': 'T',
        'internship': 'I',
        'volunteer': 'V'
    };
    return types[type?.toLowerCase()] || '';
}

/**
 * Parse work mode to LinkedIn filter
 */
function getWorkModeFilter(mode) {
    const modes = {
        'onsite': '1',
        'remote': '2',
        'hybrid': '3'
    };
    return modes[mode?.toLowerCase()] || '';
}

/**
 * Scrape LinkedIn jobs via public search page
 */
async function scrapeLinkedInJobs(query, options = {}) {
    const {
        country = 'US',
        location = '',
        workMode = null,
        experienceLevel = null,
        jobType = null,
        limit = 25,
        useProxy = false
    } = options;
    
    try {
        console.log(`🔍 LinkedIn scraping for: "${query}" in ${country}`);
        
        // Build search URL
        const domain = LINKEDIN_DOMAINS[country.toUpperCase()] || LINKEDIN_DOMAINS.US;
        const locationCode = getLocationCode(country);
        
        const params = new URLSearchParams({
            keywords: query,
            location: location || '',
            geoId: locationCode,
            trk: 'public_jobs_jobs-search-bar_search-submit',
            position: '1',
            pageNum: '0'
        });
        
        // Add filters
        const filters = [];
        if (workMode) {
            const wm = getWorkModeFilter(workMode);
            if (wm) filters.push(`f_WT=${wm}`);
        }
        if (experienceLevel) {
            const el = getExperienceLevelFilter(experienceLevel);
            if (el) filters.push(`f_E=${el}`);
        }
        if (jobType) {
            const jt = getJobTypeFilter(jobType);
            if (jt) filters.push(`f_JT=${jt}`);
        }
        
        const filterString = filters.length > 0 ? `&${filters.join('&')}` : '';
        const searchUrl = `https://${domain}/jobs/search/?${params.toString()}${filterString}`;
        
        // Try to scrape using Puppeteer with stealth
        const result = await rateLimitedFetch('linkedin', async () => {
            return await scrapePage(searchUrl, {
                useProxy,
                country: country.toLowerCase(),
                waitFor: 'networkidle2',
                timeout: 45000,
                scrollToBottom: true
            });
        });
        
        if (!result.success) {
            console.error('LinkedIn scrape failed:', result.error);
            return { success: false, jobs: [], error: result.error };
        }
        
        // Parse jobs from HTML
        const jobs = parseLinkedInHTML(result.html, limit);
        
        console.log(`   ✅ Found ${jobs.length} LinkedIn jobs`);
        return { success: true, jobs, source: 'linkedin' };
        
    } catch (error) {
        console.error('LinkedIn scraper error:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

/**
 * Parse LinkedIn HTML to extract job listings
 */
function parseLinkedInHTML(html, limit = 25) {
    const $ = cheerio.load(html);
    const jobs = [];
    
    // LinkedIn job card selectors
    const selectors = [
        '.jobs-search__results-list li',
        '.job-card-container',
        '.base-card',
        '[data-entity-urn*="jobPosting"]'
    ];
    
    for (const selector of selectors) {
        $(selector).each((i, el) => {
            if (jobs.length >= limit) return false;
            
            const $job = $(el);
            
            // Extract job details
            const title = $job.find('.base-search-card__title, .job-card-list__title, h3').first().text().trim();
            const company = $job.find('.base-search-card__subtitle, .job-card-container__company-name, h4').first().text().trim();
            const location = $job.find('.job-card-container__metadata-item, .job-search-card__location').first().text().trim();
            const link = $job.find('a').first().attr('href');
            const postedDate = $job.find('time').attr('datetime') || $job.find('.job-search-card__listdate').text().trim();
            const logo = $job.find('img').first().attr('data-delayed-url') || $job.find('img').first().attr('src');
            
            // Get job ID from link or data attribute
            let jobId = '';
            if (link) {
                const match = link.match(/view\/(\d+)/);
                jobId = match ? match[1] : '';
            }
            if (!jobId) {
                jobId = $job.attr('data-entity-urn')?.split(':').pop() || `linkedin_${Date.now()}_${i}`;
            }
            
            if (title && company) {
                jobs.push({
                    externalId: jobId,
                    title,
                    company,
                    location: location || 'Not specified',
                    applyUrl: link?.startsWith('http') ? link : `https://www.linkedin.com${link}`,
                    postedDate: postedDate ? new Date(postedDate) : null,
                    companyLogo: logo,
                    source: 'linkedin',
                    workMode: determineWorkMode(location, title),
                    skills: extractSkillsFromTitle(title)
                });
            }
        });
        
        if (jobs.length > 0) break;
    }
    
    return jobs;
}

/**
 * Fetch LinkedIn jobs via RSS-like public endpoints
 */
async function fetchLinkedInRSS(query, country = 'US') {
    try {
        // LinkedIn doesn't have official RSS, but we can try the public API
        const locationCode = getLocationCode(country);
        const url = `https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=${encodeURIComponent(query)}&location=&geoId=${locationCode}&start=0`;
        
        const response = await fetch(url, {
            headers: {
                'User-Agent': getRandomUserAgent(),
                'Accept': 'text/html,application/xhtml+xml',
                'Accept-Language': 'en-US,en;q=0.9'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const html = await response.text();
        const jobs = parseLinkedInHTML(html, 50);
        
        return { success: true, jobs };
        
    } catch (error) {
        console.error('LinkedIn RSS fetch failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

/**
 * Generate LinkedIn direct search URL
 */
function generateLinkedInUrl(query, options = {}) {
    const { country = 'US', location = '', workMode = null } = options;
    const domain = LINKEDIN_DOMAINS[country.toUpperCase()] || LINKEDIN_DOMAINS.US;
    const locationCode = getLocationCode(country);
    
    let url = `https://${domain}/jobs/search/?keywords=${encodeURIComponent(query)}&geoId=${locationCode}`;
    
    if (location) {
        url += `&location=${encodeURIComponent(location)}`;
    }
    if (workMode) {
        const wm = getWorkModeFilter(workMode);
        if (wm) url += `&f_WT=${wm}`;
    }
    
    return url;
}

/**
 * Determine work mode from location/title text
 */
function determineWorkMode(location, title) {
    const text = `${location} ${title}`.toLowerCase();
    if (text.includes('remote') || text.includes('work from home') || text.includes('wfh')) {
        return 'remote';
    }
    if (text.includes('hybrid')) {
        return 'hybrid';
    }
    return 'onsite';
}

/**
 * Extract potential skills from job title
 */
function extractSkillsFromTitle(title) {
    const skills = [];
    const titleLower = title.toLowerCase();
    
    const skillKeywords = {
        'react': 'React',
        'angular': 'Angular',
        'vue': 'Vue.js',
        'node': 'Node.js',
        'python': 'Python',
        'java ': 'Java',
        'javascript': 'JavaScript',
        'typescript': 'TypeScript',
        'aws': 'AWS',
        'azure': 'Azure',
        'gcp': 'GCP',
        'devops': 'DevOps',
        'kubernetes': 'Kubernetes',
        'docker': 'Docker',
        'ml': 'Machine Learning',
        'ai': 'AI',
        'data science': 'Data Science',
        'full stack': 'Full Stack',
        'frontend': 'Frontend',
        'backend': 'Backend',
        'mobile': 'Mobile',
        'ios': 'iOS',
        'android': 'Android',
        'golang': 'Go',
        ' go ': 'Go',
        'rust': 'Rust',
        'scala': 'Scala',
        'kotlin': 'Kotlin',
        'swift': 'Swift'
    };
    
    for (const [keyword, skill] of Object.entries(skillKeywords)) {
        if (titleLower.includes(keyword)) {
            skills.push(skill);
        }
    }
    
    return skills;
}

module.exports = {
    scrapeLinkedInJobs,
    fetchLinkedInRSS,
    generateLinkedInUrl,
    parseLinkedInHTML,
    LINKEDIN_DOMAINS
};
