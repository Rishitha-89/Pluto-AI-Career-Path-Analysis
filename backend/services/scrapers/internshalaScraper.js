/**
 * Internshala Job Scraper
 * 
 * India's leading internship and fresher job platform.
 * Uses HTML scraping with Cheerio.
 */

const cheerio = require('cheerio');
const { rateLimitedFetch, getRandomUserAgent } = require('./proxyManager');

const BASE_URL = 'https://internshala.com';

/**
 * Fetch internships from Internshala
 */
async function fetchInternships(query, options = {}) {
    const {
        location = '',
        workMode = null,
        stipendMin = null,
        limit = 30,
        category = null
    } = options;
    
    try {
        console.log(`🔍 Internshala internships for: "${query}"`);
        
        // Build search URL
        let searchUrl = `${BASE_URL}/internships/keywords-${encodeURIComponent(query.replace(/\s+/g, '-'))}`;
        
        if (workMode === 'remote') {
            searchUrl = `${BASE_URL}/internships/work-from-home-${encodeURIComponent(query.replace(/\s+/g, '-'))}-internships`;
        } else if (location) {
            searchUrl += `-in-${encodeURIComponent(location.replace(/\s+/g, '-'))}`;
        }
        
        const response = await rateLimitedFetch('internshala', async () => {
            return await fetch(searchUrl, {
                headers: {
                    'User-Agent': getRandomUserAgent(),
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.9',
                    'Cache-Control': 'no-cache'
                }
            });
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const html = await response.text();
        const jobs = parseInternshalaHTML(html, 'internship', limit);
        
        // Filter by stipend if specified
        const filteredJobs = stipendMin 
            ? jobs.filter(j => j.salaryMin >= stipendMin) 
            : jobs;
        
        console.log(`   ✅ Found ${filteredJobs.length} Internshala internships`);
        return { success: true, jobs: filteredJobs };
        
    } catch (error) {
        console.error('Internshala internships failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

/**
 * Fetch fresher jobs from Internshala
 */
async function fetchFresherJobs(query, options = {}) {
    const {
        location = '',
        workMode = null,
        salaryMin = null,
        limit = 30
    } = options;
    
    try {
        console.log(`🔍 Internshala fresher jobs for: "${query}"`);
        
        // Build search URL for fresher jobs
        let searchUrl = `${BASE_URL}/jobs/keywords-${encodeURIComponent(query.replace(/\s+/g, '-'))}`;
        
        if (workMode === 'remote') {
            searchUrl = `${BASE_URL}/jobs/work-from-home-${encodeURIComponent(query.replace(/\s+/g, '-'))}-jobs`;
        } else if (location) {
            searchUrl += `-in-${encodeURIComponent(location.replace(/\s+/g, '-'))}`;
        }
        
        const response = await rateLimitedFetch('internshala', async () => {
            return await fetch(searchUrl, {
                headers: {
                    'User-Agent': getRandomUserAgent(),
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.9'
                }
            });
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const html = await response.text();
        const jobs = parseInternshalaHTML(html, 'job', limit);
        
        console.log(`   ✅ Found ${jobs.length} Internshala fresher jobs`);
        return { success: true, jobs };
        
    } catch (error) {
        console.error('Internshala fresher jobs failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

/**
 * Parse Internshala HTML
 */
function parseInternshalaHTML(html, type = 'internship', limit = 30) {
    const $ = cheerio.load(html);
    const jobs = [];
    
    // Internshala job card selectors
    const selectors = [
        '.internship_meta',
        '.individual_internship',
        '.container-fluid.individual_internship',
        '[data-internship_id]'
    ];
    
    for (const selector of selectors) {
        $(selector).each((i, el) => {
            if (jobs.length >= limit) return false;
            
            const $job = $(el);
            
            // Extract internship ID
            const internshipId = $job.attr('data-internship_id') || 
                                $job.attr('internship_id') || 
                                `internshala_${Date.now()}_${i}`;
            
            // Title
            const title = $job.find('.profile, .job-internship-name, h3.job-internship-name').text().trim() ||
                         $job.find('a[title]').attr('title') ||
                         $job.find('.heading_4_5').text().trim();
            
            // Company
            const company = $job.find('.company_name, .link_display_like_text, .company-name').text().trim() ||
                           $job.find('a.link_display_like_text').text().trim();
            
            // Location
            const locationEl = $job.find('.location, .location_link, #location_names');
            let location = locationEl.text().trim();
            
            // Check for work from home
            const isRemote = $job.find('.work_from_home, .ic-16-work-from-home').length > 0 ||
                            location.toLowerCase().includes('work from home');
            
            // Stipend/Salary
            const stipendText = $job.find('.stipend, .salary, .ic-16-money + span, .stipend_container_tooltip_text').text().trim();
            const stipendInfo = parseStipend(stipendText);
            
            // Duration (for internships)
            const duration = $job.find('.ic-16-calendar + span, .other_detail_item').first().text().trim();
            
            // Link
            const link = $job.find('a.view_detail_button').attr('href') ||
                        $job.find('a[target="_blank"]').first().attr('href') ||
                        $job.find('.job-internship-name').parent('a').attr('href');
            
            // Start date
            const startDate = $job.find('.start_immediately, .ic-16-calendar').parent().text().trim();
            
            // Posted time
            const postedText = $job.find('.status-success, .status-inactive').text().trim();
            
            // Skills/Perks
            const skills = [];
            $job.find('.ppo_label, .round_tabs').each((_, el) => {
                skills.push($(el).text().trim());
            });
            
            if (title) {
                jobs.push({
                    externalId: internshipId.toString(),
                    title,
                    company: company || 'Company',
                    location: isRemote ? 'Work from Home' : (location || 'India'),
                    country: 'IN',
                    ...stipendInfo,
                    currency: 'INR',
                    duration,
                    applyUrl: link ? (link.startsWith('http') ? link : `${BASE_URL}${link}`) : `${BASE_URL}/internship/detail/${internshipId}`,
                    source: 'internshala',
                    jobType: type === 'internship' ? 'internship' : 'full-time',
                    workMode: isRemote ? 'remote' : 'onsite',
                    experienceLevel: 'entry',
                    skills: skills.filter(s => s.length > 0),
                    postedInfo: postedText,
                    startDate
                });
            }
        });
        
        if (jobs.length > 0) break;
    }
    
    return jobs;
}

/**
 * Parse stipend text to extract min/max values
 */
function parseStipend(text) {
    if (!text) return { salaryDisplay: 'Unpaid' };
    
    // Clean the text
    const cleanText = text.replace(/[₹,\s]/g, '').toLowerCase();
    
    // Match patterns like "10000-15000" or "10k-15k" or "10,000 /month"
    const rangeMatch = cleanText.match(/(\d+)k?-(\d+)k?/);
    const singleMatch = cleanText.match(/(\d+)k?/);
    
    if (rangeMatch) {
        let min = parseInt(rangeMatch[1], 10);
        let max = parseInt(rangeMatch[2], 10);
        
        // Handle 'k' notation
        if (min < 100) min *= 1000;
        if (max < 100) max *= 1000;
        
        return {
            salaryMin: min,
            salaryMax: max,
            salaryDisplay: `₹${min.toLocaleString()} - ₹${max.toLocaleString()}/month`
        };
    }
    
    if (singleMatch) {
        let amount = parseInt(singleMatch[1], 10);
        if (amount < 100) amount *= 1000;
        
        return {
            salaryMin: amount,
            salaryMax: amount,
            salaryDisplay: `₹${amount.toLocaleString()}/month`
        };
    }
    
    return { salaryDisplay: text };
}

/**
 * Generate Internshala direct search URL
 */
function generateInternshalaUrl(query, options = {}) {
    const { type = 'internship', location = '', workMode = null } = options;
    
    const base = type === 'job' ? 'jobs' : 'internships';
    let url = `${BASE_URL}/${base}/keywords-${encodeURIComponent(query.replace(/\s+/g, '-'))}`;
    
    if (workMode === 'remote') {
        url = `${BASE_URL}/${base}/work-from-home-${encodeURIComponent(query.replace(/\s+/g, '-'))}-${base}`;
    } else if (location) {
        url += `-in-${encodeURIComponent(location.replace(/\s+/g, '-'))}`;
    }
    
    return url;
}

/**
 * Fetch popular categories
 */
async function fetchPopularCategories() {
    try {
        const categories = [
            { name: 'Web Development', slug: 'web-development' },
            { name: 'Data Science', slug: 'data-science' },
            { name: 'Python', slug: 'python-django' },
            { name: 'Machine Learning', slug: 'machine-learning' },
            { name: 'Digital Marketing', slug: 'digital-marketing' },
            { name: 'Graphic Design', slug: 'graphic-design' },
            { name: 'Content Writing', slug: 'content-writing' },
            { name: 'Mobile App Development', slug: 'mobile-app-development' },
            { name: 'Java', slug: 'java' },
            { name: 'React', slug: 'react' },
            { name: 'Node.js', slug: 'node-js' },
            { name: 'Full Stack', slug: 'full-stack-development' }
        ];
        
        return categories;
    } catch (error) {
        return [];
    }
}

module.exports = {
    fetchInternships,
    fetchFresherJobs,
    parseInternshalaHTML,
    generateInternshalaUrl,
    fetchPopularCategories
};
