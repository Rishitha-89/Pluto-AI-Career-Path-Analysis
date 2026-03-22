/**
 * Global Market Intelligence Service
 * 
 * India-first, Global Scale Platform
 * 
 * Features:
 * - Geographic salary data by country/city
 * - Real-time job market trends (simulated from patterns)
 * - Cost of living adjustments
 * - Country-specific tech hubs and demand
 * - Comparative salary analysis across regions
 */

// Supported countries (India-first, then global)
const COUNTRIES = {
    // Primary Market - India
    'IN': {
        name: 'India',
        currency: 'INR',
        currencySymbol: '₹',
        exchangeRate: 83.5, // 1 USD = 83.5 INR
        costOfLivingIndex: 0.25, // Relative to US = 1.0
        techHubs: ['Bangalore', 'Hyderabad', 'Pune', 'Mumbai', 'Chennai', 'Delhi NCR', 'Noida', 'Gurgaon'],
        demandMultiplier: 1.15, // High growth market
        timezone: 'Asia/Kolkata'
    },

    // North America
    'US': {
        name: 'United States',
        currency: 'USD',
        currencySymbol: '$',
        exchangeRate: 1,
        costOfLivingIndex: 1.0,
        techHubs: ['San Francisco', 'Seattle', 'New York', 'Austin', 'Boston', 'Los Angeles', 'Denver', 'Chicago'],
        demandMultiplier: 1.0,
        timezone: 'America/Los_Angeles'
    },
    'CA': {
        name: 'Canada',
        currency: 'CAD',
        currencySymbol: 'C$',
        exchangeRate: 0.74, // 1 CAD = 0.74 USD
        costOfLivingIndex: 0.85,
        techHubs: ['Toronto', 'Vancouver', 'Montreal', 'Ottawa', 'Calgary'],
        demandMultiplier: 0.95,
        timezone: 'America/Toronto'
    },

    // Europe
    'GB': {
        name: 'United Kingdom',
        currency: 'GBP',
        currencySymbol: '£',
        exchangeRate: 1.27, // 1 GBP = 1.27 USD
        costOfLivingIndex: 0.95,
        techHubs: ['London', 'Manchester', 'Edinburgh', 'Cambridge', 'Bristol'],
        demandMultiplier: 0.90,
        timezone: 'Europe/London'
    },
    'DE': {
        name: 'Germany',
        currency: 'EUR',
        currencySymbol: '€',
        exchangeRate: 1.09, // 1 EUR = 1.09 USD
        costOfLivingIndex: 0.80,
        techHubs: ['Berlin', 'Munich', 'Frankfurt', 'Hamburg', 'Cologne'],
        demandMultiplier: 0.88,
        timezone: 'Europe/Berlin'
    },
    'NL': {
        name: 'Netherlands',
        currency: 'EUR',
        currencySymbol: '€',
        exchangeRate: 1.09,
        costOfLivingIndex: 0.85,
        techHubs: ['Amsterdam', 'Rotterdam', 'Eindhoven', 'The Hague'],
        demandMultiplier: 0.85,
        timezone: 'Europe/Amsterdam'
    },
    'FR': {
        name: 'France',
        currency: 'EUR',
        currencySymbol: '€',
        exchangeRate: 1.09,
        costOfLivingIndex: 0.82,
        techHubs: ['Paris', 'Lyon', 'Toulouse', 'Nice', 'Bordeaux'],
        demandMultiplier: 0.82,
        timezone: 'Europe/Paris'
    },

    // Asia Pacific
    'SG': {
        name: 'Singapore',
        currency: 'SGD',
        currencySymbol: 'S$',
        exchangeRate: 0.74, // 1 SGD = 0.74 USD
        costOfLivingIndex: 0.95,
        techHubs: ['Singapore'],
        demandMultiplier: 0.92,
        timezone: 'Asia/Singapore'
    },
    'AU': {
        name: 'Australia',
        currency: 'AUD',
        currencySymbol: 'A$',
        exchangeRate: 0.65, // 1 AUD = 0.65 USD
        costOfLivingIndex: 0.88,
        techHubs: ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide'],
        demandMultiplier: 0.85,
        timezone: 'Australia/Sydney'
    },
    'JP': {
        name: 'Japan',
        currency: 'JPY',
        currencySymbol: '¥',
        exchangeRate: 0.0067, // 1 JPY = 0.0067 USD
        costOfLivingIndex: 0.78,
        techHubs: ['Tokyo', 'Osaka', 'Nagoya', 'Fukuoka', 'Yokohama'],
        demandMultiplier: 0.80,
        timezone: 'Asia/Tokyo'
    },

    // Middle East
    'AE': {
        name: 'United Arab Emirates',
        currency: 'AED',
        currencySymbol: 'د.إ',
        exchangeRate: 0.27, // 1 AED = 0.27 USD
        costOfLivingIndex: 0.75,
        techHubs: ['Dubai', 'Abu Dhabi', 'Sharjah'],
        demandMultiplier: 0.88,
        timezone: 'Asia/Dubai'
    },

    // Southeast Asia
    'PH': {
        name: 'Philippines',
        currency: 'PHP',
        currencySymbol: '₱',
        exchangeRate: 0.018, // 1 PHP = 0.018 USD
        costOfLivingIndex: 0.28,
        techHubs: ['Manila', 'Cebu', 'Davao', 'Makati'],
        demandMultiplier: 1.10,
        timezone: 'Asia/Manila'
    },
    'ID': {
        name: 'Indonesia',
        currency: 'IDR',
        currencySymbol: 'Rp',
        exchangeRate: 0.000063, // 1 IDR = 0.000063 USD
        costOfLivingIndex: 0.30,
        techHubs: ['Jakarta', 'Bandung', 'Surabaya', 'Bali'],
        demandMultiplier: 1.08,
        timezone: 'Asia/Jakarta'
    }
};

// Base salary data in USD (US market baseline)
const BASE_SALARIES_USD = {
    // Software Engineering
    'Software Engineer': { junior: 85000, mid: 120000, senior: 160000, lead: 200000, principal: 250000 },
    'Full Stack Developer': { junior: 80000, mid: 115000, senior: 155000, lead: 190000, principal: 230000 },
    'Frontend Engineer': { junior: 75000, mid: 110000, senior: 145000, lead: 180000, principal: 220000 },
    'Backend Engineer': { junior: 80000, mid: 118000, senior: 155000, lead: 195000, principal: 240000 },
    'Mobile Developer': { junior: 78000, mid: 112000, senior: 148000, lead: 185000, principal: 225000 },

    // AI/ML
    'Machine Learning Engineer': { junior: 100000, mid: 145000, senior: 190000, lead: 240000, principal: 300000 },
    'AI/ML Engineer': { junior: 105000, mid: 150000, senior: 195000, lead: 250000, principal: 320000 },
    'Data Scientist': { junior: 90000, mid: 130000, senior: 170000, lead: 210000, principal: 260000 },
    'MLOps Engineer': { junior: 95000, mid: 135000, senior: 175000, lead: 220000, principal: 275000 },

    // Cloud & DevOps
    'Cloud Solutions Architect': { junior: 95000, mid: 140000, senior: 185000, lead: 230000, principal: 290000 },
    'DevOps Engineer': { junior: 85000, mid: 125000, senior: 165000, lead: 205000, principal: 255000 },
    'Site Reliability Engineer': { junior: 90000, mid: 135000, senior: 180000, lead: 225000, principal: 280000 },
    'Platform Engineer': { junior: 88000, mid: 130000, senior: 172000, lead: 218000, principal: 270000 },

    // Data
    'Data Engineer': { junior: 85000, mid: 125000, senior: 165000, lead: 205000, principal: 255000 },
    'Database Administrator': { junior: 70000, mid: 100000, senior: 135000, lead: 170000, principal: 210000 },
    'Data Analyst': { junior: 60000, mid: 85000, senior: 115000, lead: 145000, principal: 180000 },

    // Security
    'Security Engineer': { junior: 90000, mid: 130000, senior: 175000, lead: 220000, principal: 275000 },
    'Penetration Tester': { junior: 85000, mid: 120000, senior: 160000, lead: 200000, principal: 250000 },

    // Management
    'Engineering Manager': { junior: 120000, mid: 160000, senior: 200000, lead: 250000, principal: 320000 },
    'Technical Lead': { junior: 110000, mid: 150000, senior: 190000, lead: 240000, principal: 300000 },
    'Product Manager': { junior: 100000, mid: 140000, senior: 180000, lead: 225000, principal: 280000 }
};

// City-specific salary multipliers (within each country)
const CITY_MULTIPLIERS = {
    // India
    'Bangalore': 1.20,
    'Hyderabad': 1.10,
    'Pune': 1.05,
    'Mumbai': 1.15,
    'Chennai': 1.02,
    'Delhi NCR': 1.12,
    'Noida': 1.08,
    'Gurgaon': 1.15,
    'Kolkata': 0.92,
    'Ahmedabad': 0.95,

    // US
    'San Francisco': 1.45,
    'Seattle': 1.30,
    'New York': 1.35,
    'Austin': 1.10,
    'Boston': 1.25,
    'Los Angeles': 1.20,
    'Denver': 1.05,
    'Chicago': 1.08,
    'Miami': 1.00,
    'Dallas': 1.02,

    // UK
    'London': 1.35,
    'Manchester': 0.90,
    'Edinburgh': 0.92,
    'Cambridge': 1.10,
    'Bristol': 0.88,

    // Germany
    'Berlin': 1.05,
    'Munich': 1.20,
    'Frankfurt': 1.15,
    'Hamburg': 1.00,

    // Canada
    'Toronto': 1.15,
    'Vancouver': 1.20,
    'Montreal': 0.95,
    'Ottawa': 1.00,

    // Singapore
    'Singapore': 1.00,

    // Australia
    'Sydney': 1.15,
    'Melbourne': 1.08,
    'Brisbane': 0.95,

    // UAE
    'Dubai': 1.10,
    'Abu Dhabi': 1.05
};

// Job market simulation data (based on actual patterns)
const JOB_MARKET_TRENDS = {
    'IN': {
        topHiringCompanies: ['TCS', 'Infosys', 'Wipro', 'HCL', 'Accenture', 'Google', 'Microsoft', 'Amazon', 'Flipkart', 'Razorpay'],
        hotSectors: ['AI/ML', 'Cloud Computing', 'Cybersecurity', 'Fintech', 'SaaS'],
        hiringTrend: 'growing', // growing, stable, declining
        avgJobPostingsPerMonth: 150000,
        remoteJobPercentage: 35,
        averageTimeToHire: 28, // days
        competitionLevel: 'high'
    },
    'US': {
        topHiringCompanies: ['Google', 'Meta', 'Amazon', 'Apple', 'Microsoft', 'Netflix', 'Uber', 'Stripe', 'OpenAI', 'Anthropic'],
        hotSectors: ['AI/ML', 'Cloud', 'Security', 'Climate Tech', 'Healthcare Tech'],
        hiringTrend: 'stable',
        avgJobPostingsPerMonth: 250000,
        remoteJobPercentage: 45,
        averageTimeToHire: 35,
        competitionLevel: 'very-high'
    },
    'GB': {
        topHiringCompanies: ['Google', 'Amazon', 'Meta', 'Revolut', 'Monzo', 'DeepMind', 'Arm', 'BAE Systems'],
        hotSectors: ['Fintech', 'AI', 'Gaming', 'Defense Tech', 'GreenTech'],
        hiringTrend: 'stable',
        avgJobPostingsPerMonth: 45000,
        remoteJobPercentage: 40,
        averageTimeToHire: 32,
        competitionLevel: 'high'
    },
    'DE': {
        topHiringCompanies: ['SAP', 'Siemens', 'BMW', 'Bosch', 'Mercedes-Benz', 'Zalando', 'Delivery Hero'],
        hotSectors: ['Automotive Tech', 'AI', 'Industry 4.0', 'Fintech', 'E-commerce'],
        hiringTrend: 'stable',
        avgJobPostingsPerMonth: 35000,
        remoteJobPercentage: 30,
        averageTimeToHire: 40,
        competitionLevel: 'medium'
    },
    'SG': {
        topHiringCompanies: ['Google', 'Meta', 'Grab', 'Sea Group', 'Shopee', 'ByteDance', 'DBS', 'OCBC'],
        hotSectors: ['Fintech', 'E-commerce', 'AI', 'Blockchain', 'Cybersecurity'],
        hiringTrend: 'growing',
        avgJobPostingsPerMonth: 12000,
        remoteJobPercentage: 25,
        averageTimeToHire: 30,
        competitionLevel: 'high'
    },
    'AE': {
        topHiringCompanies: ['Careem', 'Noon', 'Emirates', 'ADNOC', 'Dubai Expo', 'Etisalat', 'DU'],
        hotSectors: ['AI', 'Smart Cities', 'Fintech', 'E-commerce', 'Oil & Gas Tech'],
        hiringTrend: 'growing',
        avgJobPostingsPerMonth: 8000,
        remoteJobPercentage: 20,
        averageTimeToHire: 25,
        competitionLevel: 'medium'
    }
};

// Default job market for countries without specific data
const DEFAULT_JOB_MARKET = {
    topHiringCompanies: [],
    hotSectors: ['AI/ML', 'Cloud', 'Fintech'],
    hiringTrend: 'stable',
    avgJobPostingsPerMonth: 5000,
    remoteJobPercentage: 30,
    averageTimeToHire: 35,
    competitionLevel: 'medium'
};

/**
 * Get list of supported countries for dropdown
 */
function getSupportedCountries() {
    return Object.entries(COUNTRIES).map(([code, data]) => ({
        code,
        name: data.name,
        currency: data.currency,
        currencySymbol: data.currencySymbol,
        techHubs: data.techHubs
    }));
}

/**
 * Get salary data for a role in a specific country
 */
function getSalaryByCountry(role, countryCode, city = null, experienceLevel = 'mid') {
    const country = COUNTRIES[countryCode] || COUNTRIES['US'];
    const baseSalary = BASE_SALARIES_USD[role] || BASE_SALARIES_USD['Software Engineer'];

    // Get base salary for experience level
    const levelSalary = baseSalary[experienceLevel] || baseSalary.mid;

    // Apply country cost of living adjustment
    let adjustedSalary = levelSalary * country.costOfLivingIndex * country.demandMultiplier;

    // Apply city multiplier if provided
    if (city && CITY_MULTIPLIERS[city]) {
        adjustedSalary *= CITY_MULTIPLIERS[city];
    }

    // Convert to local currency (USD * exchangeRate for non-USD, adjustedSalary is in USD)
    // For India: adjustedSalary in USD * 83.5 = INR
    const localSalary = Math.round(adjustedSalary * country.exchangeRate);

    // Calculate salary range (±15%)
    const range = {
        min: Math.round(localSalary * 0.85),
        max: Math.round(localSalary * 1.15),
        median: localSalary
    };

    // Also return USD equivalent
    const usdEquivalent = Math.round(adjustedSalary);

    return {
        country: country.name,
        countryCode,
        currency: country.currency,
        currencySymbol: country.currencySymbol,
        role,
        experienceLevel,
        city: city || 'National Average',
        salary: {
            local: range,
            usd: {
                min: Math.round(range.min / country.exchangeRate),
                max: Math.round(range.max / country.exchangeRate),
                median: usdEquivalent
            }
        },
        formatted: {
            local: `${country.currencySymbol}${localSalary.toLocaleString()}`,
            usd: `$${usdEquivalent.toLocaleString()}`
        },
        costOfLivingIndex: country.costOfLivingIndex,
        purchasingPowerNote: country.costOfLivingIndex < 0.5
            ? 'High purchasing power - salary goes further here'
            : country.costOfLivingIndex < 0.8
                ? 'Moderate purchasing power'
                : 'Lower purchasing power - higher cost of living'
    };
}

/**
 * Compare salaries across multiple countries
 */
function compareSalariesGlobally(role, experienceLevel = 'mid', includeCountries = null) {
    const countriesToCompare = includeCountries
        ? includeCountries.filter(c => COUNTRIES[c])
        : Object.keys(COUNTRIES);

    const comparisons = countriesToCompare.map(code => {
        const salary = getSalaryByCountry(role, code, null, experienceLevel);
        const country = COUNTRIES[code];

        return {
            countryCode: code,
            countryName: country.name,
            currencySymbol: country.currencySymbol,
            localSalary: salary.salary.local.median,
            usdEquivalent: salary.salary.usd.median,
            formattedLocal: salary.formatted.local,
            formattedUSD: salary.formatted.usd,
            costOfLiving: country.costOfLivingIndex,
            // Adjusted salary considering cost of living
            purchasingPower: Math.round(salary.salary.usd.median / country.costOfLivingIndex),
            techHubs: country.techHubs.slice(0, 3)
        };
    });

    // Sort by purchasing power (best bang for buck)
    const byPurchasingPower = [...comparisons].sort((a, b) => b.purchasingPower - a.purchasingPower);

    // Sort by absolute USD salary
    const byAbsoluteSalary = [...comparisons].sort((a, b) => b.usdEquivalent - a.usdEquivalent);

    return {
        role,
        experienceLevel,
        comparisons,
        rankings: {
            byPurchasingPower: byPurchasingPower.map((c, i) => ({ rank: i + 1, country: c.countryName, value: c.purchasingPower })),
            byAbsoluteSalary: byAbsoluteSalary.map((c, i) => ({ rank: i + 1, country: c.countryName, value: c.usdEquivalent }))
        },
        insights: {
            bestPurchasingPower: byPurchasingPower[0].countryName,
            highestAbsoluteSalary: byAbsoluteSalary[0].countryName,
            indiaRank: {
                purchasing: byPurchasingPower.findIndex(c => c.countryCode === 'IN') + 1,
                absolute: byAbsoluteSalary.findIndex(c => c.countryCode === 'IN') + 1
            }
        }
    };
}

/**
 * Get job market intelligence for a country
 */
function getJobMarketByCountry(countryCode, skills = []) {
    const country = COUNTRIES[countryCode];
    if (!country) {
        return { success: false, error: 'Country not supported' };
    }

    const market = JOB_MARKET_TRENDS[countryCode] || DEFAULT_JOB_MARKET;

    // Calculate skill demand scores for this market
    const skillDemand = skills.map(skill => ({
        skill,
        demand: market.hotSectors.some(sector =>
            sector.toLowerCase().includes(skill.toLowerCase()) ||
            skill.toLowerCase().includes(sector.toLowerCase().split(' ')[0])
        ) ? 'high' : 'medium',
        trending: market.hiringTrend === 'growing'
    }));

    return {
        success: true,
        country: country.name,
        countryCode,
        techHubs: country.techHubs,
        market: {
            ...market,
            demandMultiplier: country.demandMultiplier,
            timezone: country.timezone
        },
        skillDemand,
        outlook: market.hiringTrend === 'growing'
            ? `${country.name} tech market is growing rapidly with high demand for skilled professionals.`
            : market.hiringTrend === 'stable'
                ? `${country.name} has a stable tech job market with consistent hiring.`
                : `${country.name} tech market is experiencing a slowdown. Consider upskilling.`
    };
}

/**
 * Generate comprehensive global analysis for a user
 */
function generateGlobalCareerAnalysis(role, skills, primaryCountry = 'IN', compareWith = ['US', 'GB', 'DE', 'SG', 'AE']) {
    // Get salary comparison
    const salaryComparison = compareSalariesGlobally(role, 'mid', [primaryCountry, ...compareWith]);

    // Get job market for primary country
    const primaryMarket = getJobMarketByCountry(primaryCountry, skills);

    // Get salary details for primary country with cities
    const primaryCountryData = COUNTRIES[primaryCountry];
    const citySalaries = primaryCountryData.techHubs.slice(0, 5).map(city =>
        getSalaryByCountry(role, primaryCountry, city, 'mid')
    );

    // Generate insights
    const insights = [];

    if (primaryCountry === 'IN') {
        const usComparison = salaryComparison.comparisons.find(c => c.countryCode === 'US');
        const inComparison = salaryComparison.comparisons.find(c => c.countryCode === 'IN');

        if (usComparison && inComparison) {
            const ratio = Math.round(usComparison.usdEquivalent / inComparison.usdEquivalent);
            const ppRatio = Math.round(inComparison.purchasingPower / usComparison.purchasingPower * 100);

            insights.push(`US salaries are ~${ratio}x higher in absolute terms, but India offers ${ppRatio}% of the purchasing power at a fraction of the cost of living.`);
        }

        // City insights for India
        const topCity = citySalaries.sort((a, b) => b.salary.local.median - a.salary.local.median)[0];
        insights.push(`${topCity.city} offers the highest salaries in India for ${role}.`);
    }

    return {
        role,
        primaryCountry: primaryCountryData.name,
        salaryInPrimaryCountry: getSalaryByCountry(role, primaryCountry, null, 'mid'),
        citySalaries,
        globalComparison: salaryComparison,
        jobMarket: primaryMarket,
        insights,
        recommendations: {
            forRemoteWork: salaryComparison.rankings.byAbsoluteSalary.slice(0, 3).map(r => r.country),
            forRelocation: salaryComparison.rankings.byPurchasingPower.slice(0, 3).map(r => r.country),
            localBestCities: citySalaries.slice(0, 3).map(c => c.city)
        }
    };
}

// LinkedIn OAuth Configuration (placeholder for actual implementation)
const LINKEDIN_CONFIG = {
    authUrl: 'https://www.linkedin.com/oauth/v2/authorization',
    tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
    profileUrl: 'https://api.linkedin.com/v2/userinfo',
    scope: 'openid profile email',
    // These would come from environment variables
    clientId: process.env.LINKEDIN_CLIENT_ID || '',
    clientSecret: process.env.LINKEDIN_CLIENT_SECRET || '',
    redirectUri: process.env.LINKEDIN_REDIRECT_URI || 'http://localhost:3000/api/auth/linkedin/callback'
};

/**
 * Generate LinkedIn OAuth URL
 */
function getLinkedInAuthUrl(state) {
    if (!LINKEDIN_CONFIG.clientId) {
        return { success: false, error: 'LinkedIn OAuth not configured' };
    }

    const params = new URLSearchParams({
        response_type: 'code',
        client_id: LINKEDIN_CONFIG.clientId,
        redirect_uri: LINKEDIN_CONFIG.redirectUri,
        state: state || crypto.randomUUID(),
        scope: LINKEDIN_CONFIG.scope
    });

    return {
        success: true,
        authUrl: `${LINKEDIN_CONFIG.authUrl}?${params.toString()}`,
        state: state
    };
}

/**
 * Exchange LinkedIn authorization code for profile data
 */
async function getLinkedInProfile(authCode) {
    if (!LINKEDIN_CONFIG.clientId || !LINKEDIN_CONFIG.clientSecret) {
        return { success: false, error: 'LinkedIn OAuth not configured' };
    }

    try {
        // Exchange code for token
        const tokenResponse = await fetch(LINKEDIN_CONFIG.tokenUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                grant_type: 'authorization_code',
                code: authCode,
                redirect_uri: LINKEDIN_CONFIG.redirectUri,
                client_id: LINKEDIN_CONFIG.clientId,
                client_secret: LINKEDIN_CONFIG.clientSecret
            })
        });

        if (!tokenResponse.ok) {
            return { success: false, error: 'Failed to exchange authorization code' };
        }

        const tokenData = await tokenResponse.json();

        // Get profile data
        const profileResponse = await fetch(LINKEDIN_CONFIG.profileUrl, {
            headers: { 'Authorization': `Bearer ${tokenData.access_token}` }
        });

        if (!profileResponse.ok) {
            return { success: false, error: 'Failed to fetch LinkedIn profile' };
        }

        const profileData = await profileResponse.json();

        return {
            success: true,
            profile: {
                name: profileData.name,
                email: profileData.email,
                picture: profileData.picture,
                sub: profileData.sub
            },
            accessToken: tokenData.access_token,
            expiresIn: tokenData.expires_in
        };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

module.exports = {
    COUNTRIES,
    BASE_SALARIES_USD,
    CITY_MULTIPLIERS,
    getSupportedCountries,
    getSalaryByCountry,
    compareSalariesGlobally,
    getJobMarketByCountry,
    generateGlobalCareerAnalysis,
    getLinkedInAuthUrl,
    getLinkedInProfile,
    LINKEDIN_CONFIG
};
