/**
 * Free Job APIs Integration
 * 
 * Free APIs that don't require paid subscriptions:
 * - Adzuna API (500 requests/month free)
 * - The Muse API (free, no key needed)
 * - Arbeitnow API (free, no key needed)
 * - Findwork.dev API (free tier available)
 */

// ============================================================================
// ADZUNA API (Free: 500 requests/month)
// Sign up at: https://developer.adzuna.com/
// ============================================================================

const ADZUNA_CONFIG = {
    appId: process.env.ADZUNA_APP_ID,
    apiKey: process.env.ADZUNA_API_KEY,
    baseUrl: 'https://api.adzuna.com/v1/api/jobs'
};

// Adzuna country codes
const ADZUNA_COUNTRIES = {
    'US': 'us',
    'UK': 'gb',
    'GB': 'gb',
    'CA': 'ca',
    'AU': 'au',
    'DE': 'de',
    'FR': 'fr',
    'IN': 'in',
    'NZ': 'nz',
    'NL': 'nl',
    'BR': 'br',
    'ZA': 'za',
    'SG': 'sg',
    'AT': 'at',
    'CH': 'ch',
    'IT': 'it',
    'PL': 'pl',
    'BE': 'be',
    'MX': 'mx',
    'ES': 'es',
    'RU': 'ru'
};

async function fetchFromAdzuna(query, options = {}) {
    const { country = 'US', limit = 30, page = 1, workMode = null } = options;
    
    if (!ADZUNA_CONFIG.appId || !ADZUNA_CONFIG.apiKey) {
        console.log('   ⚠️ Adzuna API keys not configured');
        return { success: false, jobs: [], error: 'Adzuna API keys not configured' };
    }
    
    const adzunaCountry = ADZUNA_COUNTRIES[country.toUpperCase()] || 'us';
    
    try {
        console.log(`🔍 Adzuna API for: "${query}" in ${adzunaCountry.toUpperCase()}`);
        
        const params = new URLSearchParams({
            app_id: ADZUNA_CONFIG.appId,
            app_key: ADZUNA_CONFIG.apiKey,
            results_per_page: limit.toString(),
            what: query,
            content_type: 'application/json'
        });
        
        // Add remote filter if needed
        if (workMode === 'remote') {
            params.append('what_or', 'remote work from home');
        }
        
        const url = `${ADZUNA_CONFIG.baseUrl}/${adzunaCountry}/search/${page}?${params.toString()}`;
        
        const response = await fetch(url, {
            headers: {
                'Accept': 'application/json'
            }
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Adzuna API error: ${response.status} - ${errorText}`);
        }
        
        const data = await response.json();
        
        const jobs = (data.results || []).map((job, i) => {
            // Determine work mode from title/description
            const jobText = `${job.title} ${job.description}`.toLowerCase();
            let detectedWorkMode = 'onsite';
            if (jobText.includes('remote') || jobText.includes('work from home') || jobText.includes('wfh')) {
                detectedWorkMode = 'remote';
            } else if (jobText.includes('hybrid')) {
                detectedWorkMode = 'hybrid';
            }
            
            return {
                externalId: job.id?.toString() || `adzuna_${Date.now()}_${i}`,
                title: job.title,
                company: job.company?.display_name || 'Company',
                location: job.location?.display_name || job.location?.area?.[0] || '',
                country: country.toUpperCase(),
                salaryMin: job.salary_min || null,
                salaryMax: job.salary_max || null,
                currency: adzunaCountry === 'us' ? 'USD' : adzunaCountry === 'gb' ? 'GBP' : adzunaCountry === 'in' ? 'INR' : 'USD',
                salaryDisplay: job.salary_min && job.salary_max 
                    ? `${formatSalary(job.salary_min, adzunaCountry)} - ${formatSalary(job.salary_max, adzunaCountry)}` 
                    : job.salary_min ? `From ${formatSalary(job.salary_min, adzunaCountry)}` : 'Not disclosed',
                description: job.description?.substring(0, 500),
                applyUrl: job.redirect_url,
                postedDate: job.created ? new Date(job.created) : null,
                source: 'adzuna',
                jobType: job.contract_time || 'full-time',
                workMode: workMode || detectedWorkMode,
                skills: extractSkillsFromText(job.title + ' ' + job.description),
                category: job.category?.label
            };
        });
        
        console.log(`   ✅ Found ${jobs.length} Adzuna jobs`);
        return { success: true, jobs, total: data.count || jobs.length };
        
    } catch (error) {
        console.error('Adzuna API failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

// ============================================================================
// THE MUSE API (Free, no key needed)
// ============================================================================

async function fetchFromTheMuse(query, options = {}) {
    const { limit = 30, page = 0, experienceLevel = null } = options;
    
    try {
        console.log(`🔍 The Muse API for: "${query}"`);
        
        const params = new URLSearchParams({
            page: page.toString(),
            descending: 'true'
        });
        
        // Add experience level filter
        if (experienceLevel) {
            const museLevel = {
                'entry': 'Entry Level',
                'junior': 'Entry Level',
                'mid': 'Mid Level',
                'senior': 'Senior Level',
                'lead': 'Senior Level',
                'manager': 'Management'
            };
            if (museLevel[experienceLevel.toLowerCase()]) {
                params.append('level', museLevel[experienceLevel.toLowerCase()]);
            }
        }
        
        const url = `https://www.themuse.com/api/public/jobs?${params.toString()}`;
        
        const response = await fetch(url, {
            headers: {
                'Accept': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0'
            }
        });
        
        if (!response.ok) {
            throw new Error(`The Muse API error: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Filter by query
        const queryLower = query.toLowerCase();
        const filteredResults = (data.results || []).filter(job => {
            const jobText = `${job.name} ${job.company?.name} ${job.contents}`.toLowerCase();
            return jobText.includes(queryLower);
        });
        
        const jobs = filteredResults.slice(0, limit).map((job, i) => {
            const location = job.locations?.[0]?.name || 'United States';
            const isRemote = location.toLowerCase().includes('remote') || 
                             location.toLowerCase().includes('flexible');
            
            return {
                externalId: job.id?.toString() || `muse_${Date.now()}_${i}`,
                title: job.name,
                company: job.company?.name || 'Company',
                companyLogo: job.company?.logo,
                location: location,
                country: 'US',
                description: job.contents?.replace(/<[^>]*>/g, '').substring(0, 500),
                applyUrl: job.refs?.landing_page || `https://www.themuse.com/jobs/${job.id}`,
                postedDate: job.publication_date ? new Date(job.publication_date) : null,
                source: 'themuse',
                jobType: 'full-time',
                workMode: isRemote ? 'remote' : 'onsite',
                experienceLevel: job.levels?.[0]?.short_name || null,
                skills: extractSkillsFromText(job.name + ' ' + job.contents),
                categories: job.categories?.map(c => c.name) || []
            };
        });
        
        console.log(`   ✅ Found ${jobs.length} The Muse jobs`);
        return { success: true, jobs };
        
    } catch (error) {
        console.error('The Muse API failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

// ============================================================================
// ARBEITNOW API (Free, no key needed)
// European focused but has remote jobs worldwide
// ============================================================================

async function fetchFromArbeitnow(query, options = {}) {
    const { limit = 30, page = 1 } = options;
    
    try {
        console.log(`🔍 Arbeitnow API for: "${query}"`);
        
        const url = `https://www.arbeitnow.com/api/job-board-api?page=${page}`;
        
        const response = await fetch(url, {
            headers: {
                'Accept': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0'
            }
        });
        
        if (!response.ok) {
            throw new Error(`Arbeitnow API error: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Filter by query
        const queryLower = query.toLowerCase();
        const filteredResults = (data.data || []).filter(job => {
            const jobText = `${job.title} ${job.company_name} ${job.description} ${(job.tags || []).join(' ')}`.toLowerCase();
            return jobText.includes(queryLower);
        });
        
        const jobs = filteredResults.slice(0, limit).map((job, i) => ({
            externalId: job.slug || `arbeitnow_${Date.now()}_${i}`,
            title: job.title,
            company: job.company_name || 'Company',
            companyLogo: job.company_logo,
            location: job.location || 'Remote',
            country: detectCountryFromLocation(job.location),
            description: job.description?.replace(/<[^>]*>/g, '').substring(0, 500),
            applyUrl: job.url,
            postedDate: job.created_at ? new Date(job.created_at * 1000) : null,
            source: 'arbeitnow',
            jobType: 'full-time',
            workMode: job.remote ? 'remote' : 'onsite',
            skills: job.tags || [],
            visaSponsor: job.visa_sponsorship || false
        }));
        
        console.log(`   ✅ Found ${jobs.length} Arbeitnow jobs`);
        return { success: true, jobs };
        
    } catch (error) {
        console.error('Arbeitnow API failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

// ============================================================================
// FINDWORK.DEV API (Free tier)
// Developer/tech jobs
// ============================================================================

async function fetchFromFindwork(query, options = {}) {
    const { limit = 30, page = 1, workMode = null } = options;
    
    try {
        console.log(`🔍 Findwork API for: "${query}"`);
        
        const params = new URLSearchParams({
            search: query,
            page: page.toString()
        });
        
        if (workMode === 'remote') {
            params.append('remote', 'true');
        }
        
        const url = `https://findwork.dev/api/jobs/?${params.toString()}`;
        
        const response = await fetch(url, {
            headers: {
                'Accept': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0'
            }
        });
        
        if (!response.ok) {
            throw new Error(`Findwork API error: ${response.status}`);
        }
        
        const data = await response.json();
        
        const jobs = (data.results || []).slice(0, limit).map((job, i) => ({
            externalId: job.id?.toString() || `findwork_${Date.now()}_${i}`,
            title: job.role,
            company: job.company_name || 'Company',
            companyLogo: job.logo,
            location: job.location || (job.remote ? 'Remote' : 'Not specified'),
            country: detectCountryFromLocation(job.location),
            salaryDisplay: job.salary || 'Not disclosed',
            description: job.text?.substring(0, 500),
            applyUrl: job.url,
            postedDate: job.date_posted ? new Date(job.date_posted) : null,
            source: 'findwork',
            jobType: job.employment_type || 'full-time',
            workMode: job.remote ? 'remote' : 'onsite',
            skills: job.keywords || [],
            sourceUrl: job.source
        }));
        
        console.log(`   ✅ Found ${jobs.length} Findwork jobs`);
        return { success: true, jobs };
        
    } catch (error) {
        console.error('Findwork API failed:', error.message);
        return { success: false, jobs: [], error: error.message };
    }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function formatSalary(amount, country) {
    const currencies = {
        'us': '$',
        'gb': '£',
        'in': '₹',
        'de': '€',
        'fr': '€',
        'au': 'A$',
        'ca': 'C$'
    };
    const symbol = currencies[country] || '$';
    return `${symbol}${Math.round(amount).toLocaleString()}`;
}

function extractSkillsFromText(text) {
    if (!text) return [];
    
    const commonSkills = [
        'javascript', 'typescript', 'python', 'java', 'react', 'node.js', 'nodejs',
        'angular', 'vue', 'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'sql',
        'mongodb', 'postgresql', 'redis', 'graphql', 'rest', 'api', 'git',
        'agile', 'scrum', 'ci/cd', 'machine learning', 'ai', 'data science',
        'tensorflow', 'pytorch', 'pandas', 'numpy', 'spark', 'hadoop',
        'linux', 'devops', 'terraform', 'jenkins', 'github', 'jira',
        'figma', 'sketch', 'photoshop', 'ui/ux', 'product management',
        'c++', 'c#', '.net', 'ruby', 'rails', 'php', 'laravel', 'golang', 'rust',
        'swift', 'kotlin', 'flutter', 'react native', 'ios', 'android'
    ];
    
    const textLower = text.toLowerCase();
    return commonSkills.filter(skill => textLower.includes(skill));
}

function detectCountryFromLocation(location) {
    if (!location) return 'US';
    
    const loc = location.toLowerCase();
    
    const countryPatterns = {
        'US': ['united states', 'usa', 'new york', 'san francisco', 'los angeles', 'chicago', 'seattle', 'boston', 'austin', 'denver', 'atlanta'],
        'UK': ['united kingdom', 'uk', 'london', 'manchester', 'birmingham', 'bristol', 'cambridge', 'oxford', 'edinburgh'],
        'DE': ['germany', 'deutschland', 'berlin', 'munich', 'frankfurt', 'hamburg'],
        'FR': ['france', 'paris', 'lyon', 'marseille'],
        'IN': ['india', 'bangalore', 'mumbai', 'delhi', 'hyderabad', 'chennai', 'pune'],
        'CA': ['canada', 'toronto', 'vancouver', 'montreal', 'ottawa'],
        'AU': ['australia', 'sydney', 'melbourne', 'brisbane', 'perth'],
        'SG': ['singapore'],
        'NL': ['netherlands', 'amsterdam', 'rotterdam'],
        'REMOTE': ['remote', 'worldwide', 'anywhere', 'global']
    };
    
    for (const [country, patterns] of Object.entries(countryPatterns)) {
        if (patterns.some(p => loc.includes(p))) {
            return country;
        }
    }
    
    return 'US';
}

// ============================================================================
// COMBINED FREE API FETCH
// ============================================================================

async function fetchFromAllFreeAPIs(query, options = {}) {
    const { country = 'US', workMode = null, limit = 30 } = options;
    
    console.log(`\n🆓 Fetching from FREE APIs for: "${query}"`);
    
    const promises = [
        fetchFromAdzuna(query, { country, workMode, limit })
            .then(r => ({ ...r, sourceName: 'adzuna' }))
            .catch(e => ({ success: false, jobs: [], error: e.message, sourceName: 'adzuna' })),
        
        fetchFromTheMuse(query, { limit })
            .then(r => ({ ...r, sourceName: 'themuse' }))
            .catch(e => ({ success: false, jobs: [], error: e.message, sourceName: 'themuse' })),
        
        fetchFromArbeitnow(query, { limit })
            .then(r => ({ ...r, sourceName: 'arbeitnow' }))
            .catch(e => ({ success: false, jobs: [], error: e.message, sourceName: 'arbeitnow' })),
        
        fetchFromFindwork(query, { workMode, limit })
            .then(r => ({ ...r, sourceName: 'findwork' }))
            .catch(e => ({ success: false, jobs: [], error: e.message, sourceName: 'findwork' }))
    ];
    
    const results = await Promise.allSettled(promises);
    
    const allJobs = [];
    const sources = [];
    const errors = [];
    
    for (const result of results) {
        if (result.status === 'fulfilled') {
            const data = result.value;
            if (data.success && data.jobs?.length > 0) {
                allJobs.push(...data.jobs);
                sources.push({ name: data.sourceName, count: data.jobs.length, success: true });
            } else if (data.error) {
                errors.push({ source: data.sourceName, error: data.error });
            }
        }
    }
    
    console.log(`   📊 Total from free APIs: ${allJobs.length} jobs from ${sources.length} sources`);
    
    return { success: true, jobs: allJobs, sources, errors };
}

module.exports = {
    fetchFromAdzuna,
    fetchFromTheMuse,
    fetchFromArbeitnow,
    fetchFromFindwork,
    fetchFromAllFreeAPIs,
    ADZUNA_COUNTRIES
};
