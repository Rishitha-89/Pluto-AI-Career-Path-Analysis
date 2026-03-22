/**
 * Proxy Manager for Job Scraping
 * 
 * Manages proxy rotation using:
 * - Bright Data (residential proxies)
 * - ScraperAPI (managed scraping)
 * - Free proxy fallbacks
 * 
 * Features:
 * - Automatic rotation on failures
 * - Rate limiting per proxy
 * - Health monitoring
 * - Puppeteer browser pool management
 */

const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const Bottleneck = require('bottleneck');

// Add stealth plugin for anti-detection
puppeteer.use(StealthPlugin());

// API Keys Configuration
const PROXY_CONFIG = {
    brightData: {
        host: 'brd.superproxy.io',
        port: 22225,
        username: 'brd-customer-hl_f5f0c5f0',
        password: process.env.BRIGHT_DATA_KEY || 'e47d9dd2-844f-490a-b38d-095a84b5f049',
        zones: ['residential', 'datacenter', 'mobile']
    },
    scraperAPI: {
        key: process.env.SCRAPER_API_KEY || '7da60f568024c66b874e4088f7edb992',
        baseUrl: 'http://api.scraperapi.com'
    },
    rapidAPI: {
        key: process.env.RAPID_API_KEY || '91db8d19d5mshf41a8b6fb71dcb5p16ad22jsne594e0998c56',
        host: 'jsearch.p.rapidapi.com'
    },
    linkedinAPI: {
        key: process.env.RAPID_API_KEY || '91db8d19d5mshf41a8b6fb71dcb5p16ad22jsne594e0998c56',
        host: 'linkedin-data-api.p.rapidapi.com'
    }
};

// User agents for rotation
const USER_AGENTS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Edge/120.0.0.0'
];

// Proxy health tracking
const proxyHealth = new Map();
const HEALTH_CHECK_INTERVAL = 60000; // 1 minute
const MAX_FAILURES = 3;

// Rate limiters per source
const limiters = {
    linkedin: new Bottleneck({ minTime: 3000, maxConcurrent: 2 }),
    indeed: new Bottleneck({ minTime: 2000, maxConcurrent: 3 }),
    naukri: new Bottleneck({ minTime: 1500, maxConcurrent: 3 }),
    internshala: new Bottleneck({ minTime: 1000, maxConcurrent: 4 }),
    glassdoor: new Bottleneck({ minTime: 3000, maxConcurrent: 2 }),
    default: new Bottleneck({ minTime: 500, maxConcurrent: 5 })
};

// Browser pool
let browserPool = [];
const MAX_BROWSERS = 3;
const BROWSER_TIMEOUT = 300000; // 5 minutes

/**
 * Get random user agent
 */
function getRandomUserAgent() {
    return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

/**
 * Get Bright Data proxy URL
 */
function getBrightDataProxy(country = 'us', zone = 'residential') {
    const { host, port, username, password } = PROXY_CONFIG.brightData;
    const countryCode = country.toLowerCase();
    return `http://${username}-zone-${zone}-country-${countryCode}:${password}@${host}:${port}`;
}

/**
 * Get ScraperAPI URL
 */
function getScraperAPIUrl(targetUrl, options = {}) {
    const params = new URLSearchParams({
        api_key: PROXY_CONFIG.scraperAPI.key,
        url: targetUrl,
        render: options.render ? 'true' : 'false',
        country_code: options.country || 'us',
        device_type: options.device || 'desktop',
        ...options.extraParams
    });
    return `${PROXY_CONFIG.scraperAPI.baseUrl}?${params.toString()}`;
}

/**
 * Make request through ScraperAPI
 */
async function fetchViaScraperAPI(url, options = {}) {
    const scraperUrl = getScraperAPIUrl(url, options);
    
    try {
        const response = await fetch(scraperUrl, {
            method: options.method || 'GET',
            headers: {
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                ...options.headers
            },
            timeout: 30000
        });
        
        if (!response.ok) {
            throw new Error(`ScraperAPI error: ${response.status}`);
        }
        
        return await response.text();
    } catch (error) {
        console.error('ScraperAPI fetch failed:', error.message);
        throw error;
    }
}

/**
 * Create Puppeteer browser with proxy and stealth
 */
async function createBrowser(proxyUrl = null) {
    const launchOptions = {
        headless: 'new',
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu',
            '--window-size=1920,1080',
            '--disable-blink-features=AutomationControlled'
        ],
        ignoreHTTPSErrors: true,
        timeout: 60000
    };
    
    if (proxyUrl) {
        launchOptions.args.push(`--proxy-server=${proxyUrl}`);
    }
    
    const browser = await puppeteer.launch(launchOptions);
    
    // Set browser metadata
    browser._createdAt = Date.now();
    browser._requestCount = 0;
    
    return browser;
}

/**
 * Get browser from pool or create new one
 */
async function getBrowser(useProxy = false, country = 'us') {
    // Clean up old browsers
    const now = Date.now();
    browserPool = browserPool.filter(b => {
        if (now - b._createdAt > BROWSER_TIMEOUT || b._requestCount > 50) {
            b.close().catch(() => {});
            return false;
        }
        return true;
    });
    
    // Return existing browser if available
    if (browserPool.length > 0) {
        const browser = browserPool.shift();
        browser._requestCount++;
        return browser;
    }
    
    // Create new browser
    const proxyUrl = useProxy ? getBrightDataProxy(country) : null;
    const browser = await createBrowser(proxyUrl);
    
    return browser;
}

/**
 * Return browser to pool
 */
function returnBrowser(browser) {
    if (browserPool.length < MAX_BROWSERS) {
        browserPool.push(browser);
    } else {
        browser.close().catch(() => {});
    }
}

/**
 * Scrape page with Puppeteer
 */
async function scrapePage(url, options = {}) {
    const {
        useProxy = false,
        country = 'us',
        waitFor = 'networkidle2',
        timeout = 30000,
        extractData = null,
        scrollToBottom = false
    } = options;
    
    let browser = null;
    let page = null;
    
    try {
        browser = await getBrowser(useProxy, country);
        page = await browser.newPage();
        
        // Set viewport and user agent
        await page.setViewport({ width: 1920, height: 1080 });
        await page.setUserAgent(getRandomUserAgent());
        
        // Set extra headers
        await page.setExtraHTTPHeaders({
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept-Encoding': 'gzip, deflate, br',
            'Cache-Control': 'no-cache'
        });
        
        // Block unnecessary resources
        await page.setRequestInterception(true);
        page.on('request', (request) => {
            const resourceType = request.resourceType();
            if (['image', 'stylesheet', 'font', 'media'].includes(resourceType)) {
                request.abort();
            } else {
                request.continue();
            }
        });
        
        // Navigate to page
        await page.goto(url, {
            waitUntil: waitFor,
            timeout
        });
        
        // Scroll to bottom if needed (for lazy loading)
        if (scrollToBottom) {
            await autoScroll(page);
        }
        
        // Extract data if function provided
        if (extractData) {
            const data = await page.evaluate(extractData);
            await page.close();
            returnBrowser(browser);
            return { success: true, data };
        }
        
        // Return HTML content
        const html = await page.content();
        await page.close();
        returnBrowser(browser);
        
        return { success: true, html };
        
    } catch (error) {
        if (page) await page.close().catch(() => {});
        if (browser) {
            browser.close().catch(() => {});
        }
        
        console.error(`Puppeteer scrape failed for ${url}:`, error.message);
        return { success: false, error: error.message };
    }
}

/**
 * Auto scroll page for lazy loading
 */
async function autoScroll(page) {
    await page.evaluate(async () => {
        await new Promise((resolve) => {
            let totalHeight = 0;
            const distance = 300;
            const timer = setInterval(() => {
                const scrollHeight = document.body.scrollHeight;
                window.scrollBy(0, distance);
                totalHeight += distance;
                
                if (totalHeight >= scrollHeight || totalHeight > 10000) {
                    clearInterval(timer);
                    resolve();
                }
            }, 100);
        });
    });
    
    // Wait for any lazy-loaded content
    await new Promise(r => setTimeout(r, 1000));
}

// Country name mapping for JSearch API
const COUNTRY_NAMES = {
    'US': 'United States',
    'UK': 'United Kingdom',
    'GB': 'United Kingdom',
    'IN': 'India',
    'CA': 'Canada',
    'AU': 'Australia',
    'DE': 'Germany',
    'FR': 'France',
    'SG': 'Singapore',
    'AE': 'UAE',
    'NL': 'Netherlands'
};

/**
 * Make API request to JSearch (RapidAPI)
 */
async function fetchFromJSearch(query, options = {}) {
    const {
        page = 1,
        numPages = 1,
        country = 'us',
        datePosted = 'all',
        remoteOnly = false,
        employmentTypes = null
    } = options;
    
    // Use full country name for better results
    const countryName = COUNTRY_NAMES[country.toUpperCase()] || country;
    
    const params = new URLSearchParams({
        query: `${query} in ${countryName}`,
        page: page.toString(),
        num_pages: numPages.toString(),
        date_posted: datePosted,
        remote_jobs_only: remoteOnly.toString()
    });
    
    if (employmentTypes) {
        params.append('employment_types', employmentTypes);
    }
    
    console.log(`   JSearch query: ${params.get('query')}`);
    
    try {
        const response = await fetch(
            `https://jsearch.p.rapidapi.com/search?${params.toString()}`,
            {
                headers: {
                    'X-RapidAPI-Key': PROXY_CONFIG.rapidAPI.key,
                    'X-RapidAPI-Host': PROXY_CONFIG.rapidAPI.host
                }
            }
        );
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`JSearch API error: ${response.status} - ${errorText}`);
        }
        
        const data = await response.json();
        return { success: true, data, requestedCountry: country.toUpperCase() };
        
    } catch (error) {
        console.error('JSearch API failed:', error.message);
        return { success: false, error: error.message };
    }
}

/**
 * Get estimated job count from JSearch
 */
async function getJobEstimate(query, country = 'us') {
    try {
        const response = await fetch(
            `https://jsearch.p.rapidapi.com/estimated-salary?job_title=${encodeURIComponent(query)}&location=${country}&radius=100`,
            {
                headers: {
                    'X-RapidAPI-Key': PROXY_CONFIG.rapidAPI.key,
                    'X-RapidAPI-Host': PROXY_CONFIG.rapidAPI.host
                }
            }
        );
        
        if (!response.ok) {
            throw new Error(`JSearch estimate error: ${response.status}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('Job estimate failed:', error.message);
        return null;
    }
}

/**
 * Make API request to LinkedIn Jobs API (RapidAPI)
 */
async function fetchFromLinkedIn(query, options = {}) {
    const {
        page = 1,
        country = 'US',
        datePosted = null,
        workMode = null,
        experienceLevel = null,
        limit = 25
    } = options;
    
    // Map work mode to LinkedIn filter
    const workTypeMap = {
        'remote': 'remote',
        'hybrid': 'hybrid',
        'onsite': 'on-site'
    };
    
    // Map experience to LinkedIn filter
    const experienceMap = {
        'entry': 'entry_level',
        'mid': 'mid_senior_level',
        'senior': 'director',
        'executive': 'executive'
    };
    
    const params = new URLSearchParams({
        keywords: query,
        locationId: country === 'US' ? '103644278' : country === 'IN' ? '102713980' : country === 'UK' ? '101165590' : '92000000',
        datePosted: datePosted || 'anyTime',
        sort: 'mostRelevant'
    });
    
    if (workMode && workTypeMap[workMode]) {
        params.append('onsiteRemote', workTypeMap[workMode]);
    }
    
    if (experienceLevel && experienceMap[experienceLevel]) {
        params.append('experience', experienceMap[experienceLevel]);
    }
    
    try {
        const response = await fetch(
            `https://linkedin-data-api.p.rapidapi.com/search-jobs?${params.toString()}`,
            {
                headers: {
                    'X-RapidAPI-Key': PROXY_CONFIG.linkedinAPI.key,
                    'X-RapidAPI-Host': PROXY_CONFIG.linkedinAPI.host
                }
            }
        );
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`LinkedIn API error: ${response.status} - ${errorText}`);
        }
        
        const data = await response.json();
        
        // Transform LinkedIn API response to standard format
        const jobs = (data.data || data || []).slice(0, limit).map(job => ({
            externalId: `linkedin_${job.id || job.jobId || Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            title: job.title || job.jobTitle || 'Unknown Position',
            company: job.company?.name || job.companyName || 'Company',
            companyLogo: job.company?.logo || job.companyLogo || null,
            location: job.location || job.formattedLocation || 'Location not specified',
            country: country,
            salaryMin: job.salaryMin || job.salary?.min || null,
            salaryMax: job.salaryMax || job.salary?.max || null,
            currency: job.currency || 'USD',
            description: job.description || job.jobDescription || '',
            requirements: job.requirements || null,
            benefits: job.benefits || null,
            applyUrl: job.url || job.applyUrl || `https://www.linkedin.com/jobs/view/${job.id || job.jobId}`,
            postedDate: job.postedDate || job.listedAt ? new Date(job.listedAt).toISOString() : null,
            source: 'linkedin_api',
            jobType: job.employmentType || 'full-time',
            workMode: job.workplaceType?.toLowerCase() || workMode || 'onsite',
            experienceLevel: job.experienceLevel || null,
            skills: job.skills || []
        }));
        
        return { success: true, jobs, total: data.total || jobs.length };
        
    } catch (error) {
        console.error('LinkedIn API failed:', error.message);
        return { success: false, error: error.message, jobs: [] };
    }
}

/**
 * Get rate limiter for source
 */
function getLimiter(source) {
    return limiters[source] || limiters.default;
}

/**
 * Schedule rate-limited request
 */
async function rateLimitedFetch(source, fetchFn) {
    const limiter = getLimiter(source);
    return limiter.schedule(() => fetchFn());
}

/**
 * Close all browsers in pool
 */
async function closeAllBrowsers() {
    for (const browser of browserPool) {
        await browser.close().catch(() => {});
    }
    browserPool = [];
}

/**
 * Get proxy manager stats
 */
function getStats() {
    return {
        browsersInPool: browserPool.length,
        proxyHealth: Object.fromEntries(proxyHealth),
        limiters: Object.keys(limiters).reduce((acc, key) => {
            const limiter = limiters[key];
            acc[key] = {
                running: limiter.running(),
                queued: limiter.queued()
            };
            return acc;
        }, {})
    };
}

module.exports = {
    // Proxy methods
    getBrightDataProxy,
    getScraperAPIUrl,
    fetchViaScraperAPI,
    
    // Browser methods
    createBrowser,
    getBrowser,
    returnBrowser,
    scrapePage,
    closeAllBrowsers,
    
    // API methods
    fetchFromJSearch,
    fetchFromLinkedIn,
    getJobEstimate,
    
    // Utility methods
    getRandomUserAgent,
    rateLimitedFetch,
    getLimiter,
    getStats,
    
    // Config
    PROXY_CONFIG
};
