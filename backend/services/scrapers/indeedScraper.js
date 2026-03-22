/**
 * Indeed Job Scraper
 * 
 * Uses multiple methods:
 * 1. Indeed RSS feeds (per country)
 * 2. Indeed API via RapidAPI (JSearch)
 * 3. Direct scraping with proxy rotation
 */

const cheerio = require('cheerio');
const RssParser = require('rss-parser');
const { rateLimitedFetch, fetchViaScraperAPI, fetchFromJSearch, getRandomUserAgent } = require('./proxyManager');

const rssParser = new RssParser();

// Country-specific Indeed domains
const INDEED_DOMAINS = {
    US: 'www.indeed.com',
    IN: 'www.indeed.co.in',
    UK: 'uk.indeed.com',
    CA: 'ca.indeed.com',
    AU: 'au.indeed.com',
    DE: 'de.indeed.com',
    FR: 'fr.indeed.com',
    SG: 'sg.indeed.com',
    AE: 'ae.indeed.com',
    NL: 'nl.indeed.com',
    JP: 'jp.indeed.com',
    PH: 'ph.indeed.com',
    ID: 'id.indeed.com'
};

/**
 * Fetch jobs from Indeed RSS feed
 */
async function fetchIndeedRSS(query, options = {}) {
    const { country = 'US', location = '', jobType = null, limit = 50 } = options;
    
    try {
        console.log(`🔍 Indeed RSS for: "${query}" in ${country}`);
        
        const domain = INDEED_DOMAINS[country.toUpperCase()] || INDEED_DOMAINS.US;
        
        // Build RSS URL
        let rssUrl = `https://${domain}/rss?q=${encodeURIComponent(query)}`;
        if (location) {
            rssUrl += `&l=${encodeURIComponent(location)}`;
        }
        if (jobType) {
            rssUrl += `&jt=${jobType}`;
        }
        rssUrl += `&sort=date&limit=${limit}`;
        
        const feed = await rssParser.parseURL(rssUrl);
        
        const jobs = feed.items.map((item, idx) => ({
            externalId: extractIndeedJobId(item.link) || `indeed_${Date.now()}_${idx}`,
            title: item.title || '',
            company: extractCompanyFromTitle(item.title) || 'Company',
            location: item.source || extractLocationFromContent(item.content) || country,
            description: cleanDescription(item.content || item.contentSnippet || ''),
            applyUrl: item.link,
            postedDate: item.pubDate ? new Date(item.pubDate) : null,
            source: 'indeed',
            country: country.toUpperCase(),
            workMode: determineWorkMode(item.title, item.content),
            skills: []
        }));
        
        console.log(`   ✅ Found ${jobs.length} Indeed RSS jobs`);
        return { success: true, jobs };
        
    } catch (error) {
        console.error('Indeed RSS failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

/**
 * Fetch jobs via JSearch API (RapidAPI)
 */
async function fetchIndeedViaAPI(query, options = {}) {
    const {
        country = 'US',
        page = 1,
        remoteOnly = false,
        datePosted = 'all',
        employmentTypes = null
    } = options;
    
    try {
        console.log(`🔍 Indeed API (JSearch) for: "${query}" in ${country}`);
        
        const result = await fetchFromJSearch(query, {
            page,
            numPages: 1,
            country: country.toLowerCase(),
            datePosted,
            remoteOnly,
            employmentTypes
        });
        
        if (!result.success) {
            return result;
        }
        
        const jobs = (result.data.data || []).map(job => ({
            externalId: job.job_id || `jsearch_${Date.now()}_${Math.random()}`,
            title: job.job_title || '',
            company: job.employer_name || 'Company',
            companyLogo: job.employer_logo,
            location: job.job_city ? `${job.job_city}, ${job.job_state || ''} ${job.job_country || ''}`.trim() : job.job_country,
            country: (job.job_country || country).toUpperCase(),
            salaryMin: job.job_min_salary,
            salaryMax: job.job_max_salary,
            currency: job.job_salary_currency || 'USD',
            description: job.job_description,
            requirements: job.job_highlights?.Qualifications?.join('\n'),
            benefits: job.job_highlights?.Benefits?.join('\n'),
            applyUrl: job.job_apply_link || job.job_google_link,
            postedDate: job.job_posted_at_datetime_utc ? new Date(job.job_posted_at_datetime_utc) : null,
            expiresAt: job.job_offer_expiration_datetime_utc ? new Date(job.job_offer_expiration_datetime_utc) : null,
            source: 'indeed_api',
            jobType: job.job_employment_type?.toLowerCase() || 'full-time',
            workMode: job.job_is_remote ? 'remote' : 'onsite',
            experienceLevel: mapExperienceLevel(job.job_required_experience?.required_experience_in_months),
            skills: job.job_required_skills || []
        }));
        
        console.log(`   ✅ Found ${jobs.length} JSearch API jobs`);
        return { success: true, jobs };
        
    } catch (error) {
        console.error('Indeed API failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

/**
 * Scrape Indeed directly using ScraperAPI
 */
async function scrapeIndeed(query, options = {}) {
    const {
        country = 'US',
        location = '',
        workMode = null,
        limit = 25
    } = options;
    
    try {
        console.log(`🔍 Indeed scraping for: "${query}" in ${country}`);
        
        const domain = INDEED_DOMAINS[country.toUpperCase()] || INDEED_DOMAINS.US;
        let searchUrl = `https://${domain}/jobs?q=${encodeURIComponent(query)}`;
        
        if (location) {
            searchUrl += `&l=${encodeURIComponent(location)}`;
        }
        if (workMode === 'remote') {
            searchUrl += '&remotejob=032b3046-06a3-4876-8dfd-474eb5e7ed11';
        }
        
        // Use ScraperAPI for anti-bot handling
        const html = await rateLimitedFetch('indeed', async () => {
            return await fetchViaScraperAPI(searchUrl, {
                country: country.toLowerCase(),
                render: true
            });
        });
        
        const jobs = parseIndeedHTML(html, limit, country);
        
        console.log(`   ✅ Scraped ${jobs.length} Indeed jobs`);
        return { success: true, jobs };
        
    } catch (error) {
        console.error('Indeed scraping failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

/**
 * Parse Indeed HTML to extract jobs
 */
function parseIndeedHTML(html, limit = 25, country = 'US') {
    const $ = cheerio.load(html);
    const jobs = [];
    
    // Indeed job card selectors
    const selectors = [
        '.job_seen_beacon',
        '.jobsearch-ResultsList > li',
        '[data-jk]',
        '.result'
    ];
    
    for (const selector of selectors) {
        $(selector).each((i, el) => {
            if (jobs.length >= limit) return false;
            
            const $job = $(el);
            
            const title = $job.find('.jobTitle, h2.jobTitle, [data-testid="jobTitle"]').text().trim();
            const company = $job.find('.companyName, [data-testid="company-name"]').text().trim();
            const location = $job.find('.companyLocation, [data-testid="text-location"]').text().trim();
            const salary = $job.find('.salary-snippet-container, .metadata.salary-snippet-container').text().trim();
            const snippet = $job.find('.job-snippet, [data-testid="job-snippet"]').text().trim();
            const jobKey = $job.attr('data-jk') || $job.find('a').attr('data-jk');
            const link = $job.find('a[data-jk], .jobTitle a').attr('href');
            
            if (title) {
                const domain = INDEED_DOMAINS[country.toUpperCase()] || INDEED_DOMAINS.US;
                const applyUrl = jobKey 
                    ? `https://${domain}/viewjob?jk=${jobKey}`
                    : (link?.startsWith('http') ? link : `https://${domain}${link}`);
                
                jobs.push({
                    externalId: jobKey || `indeed_${Date.now()}_${i}`,
                    title,
                    company: company || 'Company',
                    location: location || country,
                    country: country.toUpperCase(),
                    salaryDisplay: salary,
                    ...parseSalary(salary),
                    description: snippet,
                    applyUrl,
                    source: 'indeed',
                    workMode: determineWorkMode(title, location),
                    skills: []
                });
            }
        });
        
        if (jobs.length > 0) break;
    }
    
    return jobs;
}

/**
 * Generate Indeed direct search URL
 */
function generateIndeedUrl(query, options = {}) {
    const { country = 'US', location = '', workMode = null } = options;
    const domain = INDEED_DOMAINS[country.toUpperCase()] || INDEED_DOMAINS.US;
    
    let url = `https://${domain}/jobs?q=${encodeURIComponent(query)}`;
    if (location) {
        url += `&l=${encodeURIComponent(location)}`;
    }
    if (workMode === 'remote') {
        url += '&remotejob=032b3046-06a3-4876-8dfd-474eb5e7ed11';
    }
    
    return url;
}

// Helper functions
function extractIndeedJobId(url) {
    if (!url) return null;
    const match = url.match(/jk=([a-zA-Z0-9]+)/);
    return match ? match[1] : null;
}

function extractCompanyFromTitle(title) {
    // Indeed RSS often has format "Job Title - Company"
    const parts = title?.split(' - ');
    return parts?.length > 1 ? parts[parts.length - 1].trim() : null;
}

function extractLocationFromContent(content) {
    // Try to extract location from content snippet
    const match = content?.match(/in\s+([A-Za-z\s,]+?)(?:\.|$)/i);
    return match ? match[1].trim() : null;
}

function cleanDescription(html) {
    return cheerio.load(html).text().trim().substring(0, 500);
}

function determineWorkMode(title, content) {
    const text = `${title} ${content}`.toLowerCase();
    if (text.includes('remote') || text.includes('work from home')) return 'remote';
    if (text.includes('hybrid')) return 'hybrid';
    return 'onsite';
}

function parseSalary(salaryText) {
    if (!salaryText) return {};
    
    // Parse salary ranges like "$50,000 - $70,000 a year" or "₹10L - ₹15L"
    const usdMatch = salaryText.match(/\$([0-9,]+)\s*-?\s*\$?([0-9,]+)?/);
    const inrMatch = salaryText.match(/₹([0-9.]+)L?\s*-?\s*₹?([0-9.]+)?L?/);
    
    if (usdMatch) {
        return {
            salaryMin: parseInt(usdMatch[1].replace(/,/g, ''), 10),
            salaryMax: usdMatch[2] ? parseInt(usdMatch[2].replace(/,/g, ''), 10) : null,
            currency: 'USD'
        };
    }
    if (inrMatch) {
        return {
            salaryMin: parseFloat(inrMatch[1]) * 100000,
            salaryMax: inrMatch[2] ? parseFloat(inrMatch[2]) * 100000 : null,
            currency: 'INR'
        };
    }
    
    return {};
}

function mapExperienceLevel(months) {
    if (!months) return null;
    if (months <= 12) return 'entry';
    if (months <= 36) return 'mid';
    if (months <= 72) return 'senior';
    return 'executive';
}

module.exports = {
    fetchIndeedRSS,
    fetchIndeedViaAPI,
    scrapeIndeed,
    parseIndeedHTML,
    generateIndeedUrl,
    INDEED_DOMAINS
};
