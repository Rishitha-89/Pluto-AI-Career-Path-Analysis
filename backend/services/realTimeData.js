/**
 * Real-time Data Service
 * 
 * Provides:
 * - Live currency exchange rates (via ExchangeRate-API)
 * - Real-time job postings from multiple sources
 * - Salary data aggregation from job boards
 * - Caching with TTL to reduce API calls
 */

const cheerio = require('cheerio');

// Exchange Rate API Configuration
const EXCHANGE_RATE_API = {
    key: process.env.EXCHANGE_RATE_API_KEY || 'e72c7975ebd19256bfccff5a',
    baseUrl: 'https://v6.exchangerate-api.com/v6'
};

// Cache storage with TTL
const cache = {
    exchangeRates: { data: null, timestamp: 0, ttl: 3600000 }, // 1 hour
    jobs: new Map(), // Per-query cache
    salaries: new Map() // Per-role/country cache
};

// User agent for web scraping
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/**
 * Get live exchange rates from ExchangeRate-API
 */
async function getLiveExchangeRates(baseCurrency = 'USD') {
    const now = Date.now();

    // Check cache
    if (cache.exchangeRates.data && (now - cache.exchangeRates.timestamp) < cache.exchangeRates.ttl) {
        console.log('📊 Using cached exchange rates');
        return { success: true, cached: true, ...cache.exchangeRates.data };
    }

    try {
        console.log('📊 Fetching live exchange rates...');
        const response = await fetch(
            `${EXCHANGE_RATE_API.baseUrl}/${EXCHANGE_RATE_API.key}/latest/${baseCurrency}`,
            { headers: { 'User-Agent': USER_AGENT } }
        );

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();

        if (data.result !== 'success') {
            throw new Error(data['error-type'] || 'API error');
        }

        // Extract rates for supported currencies
        const supportedCurrencies = ['INR', 'USD', 'GBP', 'EUR', 'CAD', 'AUD', 'SGD', 'AED', 'JPY', 'PHP', 'IDR'];
        const rates = {};

        supportedCurrencies.forEach(currency => {
            if (data.conversion_rates[currency]) {
                rates[currency] = data.conversion_rates[currency];
            }
        });

        const result = {
            base: baseCurrency,
            rates,
            lastUpdate: data.time_last_update_utc,
            nextUpdate: data.time_next_update_utc
        };

        // Update cache
        cache.exchangeRates = {
            data: result,
            timestamp: now,
            ttl: cache.exchangeRates.ttl
        };

        console.log(`   ✅ Got ${Object.keys(rates).length} exchange rates (1 USD = ${rates.INR} INR)`);
        return { success: true, cached: false, ...result };

    } catch (error) {
        console.error('Exchange rate API error:', error.message);
        return {
            success: false,
            error: error.message,
            fallback: getFallbackExchangeRates()
        };
    }
}

/**
 * Fallback exchange rates if API fails
 */
function getFallbackExchangeRates() {
    return {
        base: 'USD',
        rates: {
            INR: 83.50,
            USD: 1,
            GBP: 0.79,
            EUR: 0.92,
            CAD: 1.35,
            AUD: 1.54,
            SGD: 1.34,
            AED: 3.67,
            JPY: 149.50,
            PHP: 55.80,
            IDR: 15850
        },
        note: 'Fallback rates - may not be current'
    };
}

/**
 * Convert salary between currencies using live rates
 */
async function convertSalary(amount, fromCurrency, toCurrency) {
    const ratesResult = await getLiveExchangeRates('USD');
    const rates = ratesResult.success ? ratesResult.rates : ratesResult.fallback.rates;

    // Convert to USD first, then to target
    const usdAmount = fromCurrency === 'USD' ? amount : amount / rates[fromCurrency];
    const targetAmount = toCurrency === 'USD' ? usdAmount : usdAmount * rates[toCurrency];

    return {
        original: { amount, currency: fromCurrency },
        converted: { amount: Math.round(targetAmount), currency: toCurrency },
        rate: rates[toCurrency] / (rates[fromCurrency] || 1),
        live: ratesResult.success && !ratesResult.cached
    };
}

/**
 * Scrape job listings from RemoteOK (allows scraping)
 */
async function scrapeRemoteJobs(query, limit = 10) {
    const cacheKey = `remoteok_${query}_${limit}`;
    const cached = cache.jobs.get(cacheKey);

    if (cached && (Date.now() - cached.timestamp) < 1800000) { // 30 min cache
        return { success: true, cached: true, jobs: cached.data };
    }

    try {
        console.log(`🔍 Scraping RemoteOK for: ${query}`);

        const response = await fetch('https://remoteok.com/api', {
            headers: { 'User-Agent': USER_AGENT }
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        // Filter by query (skip first element which is metadata)
        const jobs = data.slice(1)
            .filter(job => {
                const searchText = `${job.position} ${job.company} ${job.tags?.join(' ')}`.toLowerCase();
                return searchText.includes(query.toLowerCase());
            })
            .slice(0, limit)
            .map(job => ({
                id: job.id,
                title: job.position,
                company: job.company,
                location: job.location || 'Remote',
                salary: job.salary_min && job.salary_max
                    ? `$${job.salary_min.toLocaleString()} - $${job.salary_max.toLocaleString()}`
                    : 'Not disclosed',
                salaryMin: job.salary_min || null,
                salaryMax: job.salary_max || null,
                tags: job.tags || [],
                postedDate: job.date,
                url: job.url || `https://remoteok.com/remote-jobs/${job.id}`,
                logo: job.logo,
                source: 'RemoteOK'
            }));

        // Cache results
        cache.jobs.set(cacheKey, { data: jobs, timestamp: Date.now() });

        console.log(`   ✅ Found ${jobs.length} remote jobs`);
        return { success: true, cached: false, jobs, total: jobs.length };

    } catch (error) {
        console.error('RemoteOK scraping error:', error.message);
        return { success: false, error: error.message, jobs: [] };
    }
}

/**
 * Scrape job listings from GitHub Jobs (via web scraping)
 */
async function scrapeGitHubJobs(query, location = '', limit = 10) {
    try {
        console.log(`🔍 Searching GitHub Careers for: ${query}`);

        // Note: GitHub Careers site structure - this scrapes their job board
        const searchUrl = `https://www.github.careers/careers-home/jobs?keywords=${encodeURIComponent(query)}${location ? `&location=${encodeURIComponent(location)}` : ''}`;

        const response = await fetch(searchUrl, {
            headers: {
                'User-Agent': USER_AGENT,
                'Accept': 'text/html,application/xhtml+xml'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const html = await response.text();
        const $ = cheerio.load(html);

        const jobs = [];

        // Parse job listings (adjust selectors based on actual site structure)
        $('.job-listing, .job-card, [data-job-id]').each((i, el) => {
            if (i >= limit) return;

            const $job = $(el);
            jobs.push({
                title: $job.find('.job-title, h3, h2').first().text().trim() || 'Job Title',
                company: 'GitHub',
                location: $job.find('.location, .job-location').text().trim() || 'Remote',
                url: $job.find('a').first().attr('href'),
                source: 'GitHub Careers'
            });
        });

        console.log(`   ✅ Found ${jobs.length} GitHub jobs`);
        return { success: true, jobs };

    } catch (error) {
        console.error('GitHub Jobs scraping error:', error.message);
        return { success: false, error: error.message, jobs: [] };
    }
}

/**
 * Scrape real salary data from Levels.fyi (engineering salaries)
 */
async function scrapeLevelsFyiSalaries(role, company = null) {
    try {
        console.log(`💰 Fetching salary data for: ${role}${company ? ` at ${company}` : ''}`);

        // Levels.fyi has an API that returns JSON
        const searchTerm = encodeURIComponent(role.replace(/\s+/g, '-').toLowerCase());
        const url = `https://www.levels.fyi/js/salaryData.json`;

        const response = await fetch(url, {
            headers: { 'User-Agent': USER_AGENT }
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        // Note: This is a simplified version - actual Levels.fyi may need different approach
        const data = await response.json();

        // Filter and aggregate salary data
        const filteredData = data
            .filter(entry => {
                const titleMatch = entry.title?.toLowerCase().includes(role.toLowerCase());
                const companyMatch = !company || entry.company?.toLowerCase().includes(company.toLowerCase());
                return titleMatch && companyMatch;
            })
            .slice(0, 100);

        if (filteredData.length === 0) {
            return { success: true, salaries: [], note: 'No matching data found' };
        }

        // Calculate statistics
        const totalCompensations = filteredData
            .map(e => parseInt(e.totalyearlycompensation) || 0)
            .filter(v => v > 0);

        const stats = {
            min: Math.min(...totalCompensations),
            max: Math.max(...totalCompensations),
            median: totalCompensations.sort((a, b) => a - b)[Math.floor(totalCompensations.length / 2)],
            average: Math.round(totalCompensations.reduce((a, b) => a + b, 0) / totalCompensations.length),
            sampleSize: totalCompensations.length
        };

        console.log(`   ✅ Analyzed ${stats.sampleSize} salary data points`);
        return {
            success: true,
            role,
            company: company || 'All companies',
            stats,
            currency: 'USD',
            source: 'Levels.fyi'
        };

    } catch (error) {
        console.error('Levels.fyi scraping error:', error.message);
        return { success: false, error: error.message };
    }
}

/**
 * Scrape India-specific job data from Naukri.com (via RSS/public data)
 */
async function scrapeNaukriJobs(query, location = 'india', limit = 10) {
    const cacheKey = `naukri_${query}_${location}_${limit}`;
    const cached = cache.jobs.get(cacheKey);

    if (cached && (Date.now() - cached.timestamp) < 1800000) {
        return { success: true, cached: true, jobs: cached.data };
    }

    try {
        console.log(`🔍 Searching Naukri for: ${query} in ${location}`);

        // Naukri RSS feed
        const rssUrl = `https://www.naukri.com/rss-job-posts?keyword=${encodeURIComponent(query)}&location=${encodeURIComponent(location)}`;

        const response = await fetch(rssUrl, {
            headers: {
                'User-Agent': USER_AGENT,
                'Accept': 'application/rss+xml, application/xml, text/xml'
            }
        });

        const text = await response.text();
        const $ = cheerio.load(text, { xmlMode: true });

        const jobs = [];
        $('item').each((i, el) => {
            if (i >= limit) return;

            const $item = $(el);
            const title = $item.find('title').text();
            const link = $item.find('link').text();
            const description = $item.find('description').text();
            const pubDate = $item.find('pubDate').text();

            // Parse company from description
            const companyMatch = description.match(/Company:\s*([^,\n]+)/i);
            const salaryMatch = description.match(/Salary:\s*([^\n]+)/i);
            const locationMatch = description.match(/Location:\s*([^,\n]+)/i);

            jobs.push({
                title: title.replace(/ - \w+ - .*$/, '').trim(),
                company: companyMatch ? companyMatch[1].trim() : 'Unknown',
                location: locationMatch ? locationMatch[1].trim() : location,
                salary: salaryMatch ? salaryMatch[1].trim() : 'Not disclosed',
                postedDate: pubDate,
                url: link,
                source: 'Naukri.com'
            });
        });

        // Cache results
        cache.jobs.set(cacheKey, { data: jobs, timestamp: Date.now() });

        console.log(`   ✅ Found ${jobs.length} jobs on Naukri`);
        return { success: true, cached: false, jobs, total: jobs.length };

    } catch (error) {
        console.error('Naukri scraping error:', error.message);
        return { success: false, error: error.message, jobs: [] };
    }
}

/**
 * Aggregate jobs from multiple sources
 */
async function searchJobsMultiSource(query, country = 'IN', limit = 20) {
    console.log(`🌐 Multi-source job search: ${query} in ${country}`);

    const results = {
        query,
        country,
        sources: [],
        allJobs: [],
        totalFound: 0
    };

    // Parallel fetching from multiple sources
    const promises = [
        scrapeRemoteJobs(query, Math.ceil(limit / 2))
    ];

    // Add India-specific source for Indian users
    if (country === 'IN') {
        promises.push(scrapeNaukriJobs(query, 'india', Math.ceil(limit / 2)));
    }

    const [remoteResult, naukriResult] = await Promise.all(promises);

    // Aggregate results
    if (remoteResult.success) {
        results.sources.push({ name: 'RemoteOK', count: remoteResult.jobs.length });
        results.allJobs.push(...remoteResult.jobs);
    }

    if (naukriResult?.success) {
        results.sources.push({ name: 'Naukri.com', count: naukriResult.jobs.length });
        results.allJobs.push(...naukriResult.jobs);
    }

    results.totalFound = results.allJobs.length;

    // Sort by date (most recent first)
    results.allJobs.sort((a, b) => {
        const dateA = new Date(a.postedDate || 0);
        const dateB = new Date(b.postedDate || 0);
        return dateB - dateA;
    });

    console.log(`   ✅ Total: ${results.totalFound} jobs from ${results.sources.length} sources`);
    return results;
}

/**
 * Get real-time salary intelligence for a role
 */
async function getRealTimeSalaryData(role, country = 'IN') {
    const cacheKey = `salary_${role}_${country}`;
    const cached = cache.salaries.get(cacheKey);

    if (cached && (Date.now() - cached.timestamp) < 3600000) { // 1 hour cache
        return { ...cached.data, cached: true };
    }

    try {
        console.log(`💰 Getting real-time salary data for: ${role} in ${country}`);

        // Get exchange rates for currency conversion
        const ratesResult = await getLiveExchangeRates('USD');
        const rates = ratesResult.success ? ratesResult.rates : ratesResult.fallback.rates;

        // Try to get data from Levels.fyi (primarily US data)
        const levelsFyiData = await scrapeLevelsFyiSalaries(role);

        // For Indian salaries, we'll use the US data with PPP adjustment
        const pppMultiplier = country === 'IN' ? 0.35 :
            country === 'GB' ? 0.85 :
                country === 'DE' ? 0.80 : 1.0;

        let salaryData = {
            role,
            country,
            currency: getCurrencyForCountry(country),
            source: 'aggregated',
            exchangeRate: rates[getCurrencyForCountry(country)] || 1
        };

        if (levelsFyiData.success && levelsFyiData.stats) {
            // Convert and adjust salaries
            const localRate = rates[getCurrencyForCountry(country)] || 1;

            salaryData.usd = levelsFyiData.stats;
            salaryData.local = {
                min: Math.round(levelsFyiData.stats.min * pppMultiplier * localRate),
                max: Math.round(levelsFyiData.stats.max * pppMultiplier * localRate),
                median: Math.round(levelsFyiData.stats.median * pppMultiplier * localRate),
                average: Math.round(levelsFyiData.stats.average * pppMultiplier * localRate),
                sampleSize: levelsFyiData.stats.sampleSize
            };
            salaryData.pppAdjusted = pppMultiplier !== 1.0;
        }

        // Cache the result
        cache.salaries.set(cacheKey, { data: salaryData, timestamp: Date.now() });

        return salaryData;

    } catch (error) {
        console.error('Real-time salary error:', error.message);
        return { success: false, error: error.message };
    }
}

/**
 * Helper: Get currency code for country
 */
function getCurrencyForCountry(countryCode) {
    const currencyMap = {
        'IN': 'INR',
        'US': 'USD',
        'GB': 'GBP',
        'DE': 'EUR',
        'FR': 'EUR',
        'NL': 'EUR',
        'CA': 'CAD',
        'AU': 'AUD',
        'SG': 'SGD',
        'JP': 'JPY',
        'AE': 'AED',
        'PH': 'PHP',
        'ID': 'IDR'
    };
    return currencyMap[countryCode] || 'USD';
}

/**
 * Clear all caches (for admin/testing)
 */
function clearCache() {
    cache.exchangeRates = { data: null, timestamp: 0, ttl: 3600000 };
    cache.jobs.clear();
    cache.salaries.clear();
    console.log('🗑️ All caches cleared');
}

module.exports = {
    getLiveExchangeRates,
    convertSalary,
    scrapeRemoteJobs,
    scrapeGitHubJobs,
    scrapeNaukriJobs,
    scrapeLevelsFyiSalaries,
    searchJobsMultiSource,
    getRealTimeSalaryData,
    getCurrencyForCountry,
    clearCache,
    getFallbackExchangeRates
};
