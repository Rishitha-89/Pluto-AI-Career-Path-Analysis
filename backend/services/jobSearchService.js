/**
 * Job Search Service
 * 
 * Advanced job search with:
 * - Multi-source aggregation (LinkedIn, Indeed, Internshala, Naukri, etc.)
 * - Database persistence for scraped jobs
 * - Skill-based match scoring
 * - Advanced filtering (country, work mode, salary, experience)
 * - User recommendations based on profile
 * - Deduplication and caching
 */

const { query, isConnected, getClient } = require('../config/db');
const { v4: uuidv4 } = require('uuid');
const NodeCache = require('node-cache');
const scrapers = require('./scrapers');
const advancedMarketIntel = require('./advancedMarketIntel');

// Cache for search results (10 min TTL)
const searchCache = new NodeCache({ stdTTL: 600, checkperiod: 120 });

// Skill weights from market intel for scoring
const SKILL_TAXONOMY = advancedMarketIntel.SKILL_TAXONOMY || {};

// ============================================================================
// JOB STORAGE & RETRIEVAL
// ============================================================================

/**
 * Store scraped jobs in database
 */
async function storeJobs(jobs, source) {
    if (!isConnected() || !jobs || jobs.length === 0) return { stored: 0, updated: 0 };
    
    let stored = 0;
    let updated = 0;
    
    for (const job of jobs) {
        try {
            const result = await query(`
                INSERT INTO job_listings (
                    id, external_id, source, title, company, company_logo, location, country,
                    salary_min, salary_max, currency, job_type, work_mode, experience_level,
                    skills, description, requirements, benefits, apply_url, posted_date,
                    scraped_at, expires_at, priority_score, is_active
                ) VALUES (
                    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
                    $15, $16, $17, $18, $19, $20, NOW(), $21, $22, TRUE
                )
                ON CONFLICT (external_id, source) DO UPDATE SET
                    title = EXCLUDED.title,
                    company = EXCLUDED.company,
                    salary_min = COALESCE(EXCLUDED.salary_min, job_listings.salary_min),
                    salary_max = COALESCE(EXCLUDED.salary_max, job_listings.salary_max),
                    description = COALESCE(EXCLUDED.description, job_listings.description),
                    scraped_at = NOW(),
                    is_active = TRUE
                RETURNING (xmax = 0) AS inserted
            `, [
                uuidv4(),
                job.externalId || `${source}_${Date.now()}_${Math.random()}`,
                source,
                job.title?.substring(0, 500) || 'Unknown',
                job.company?.substring(0, 255) || 'Company',
                job.companyLogo,
                job.location?.substring(0, 255),
                (job.country || 'US').toUpperCase(),
                job.salaryMin || null,
                job.salaryMax || null,
                job.currency || 'USD',
                job.jobType || 'full-time',
                job.workMode || 'onsite',
                job.experienceLevel,
                JSON.stringify(job.skills || []),
                job.description?.substring(0, 10000),
                job.requirements,
                job.benefits,
                job.applyUrl,
                job.postedDate,
                job.expiresAt,
                job.priorityScore || 50
            ]);
            
            if (result.rows[0]?.inserted) {
                stored++;
            } else {
                updated++;
            }
        } catch (error) {
            // Skip duplicate or constraint errors
            if (!error.message.includes('duplicate') && !error.message.includes('violates')) {
                console.error('Error storing job:', error.message);
            }
        }
    }
    
    return { stored, updated };
}

/**
 * Search jobs with filters
 */
async function searchJobs(filters = {}, pagination = {}) {
    const {
        query: searchQuery,
        country,
        workMode,
        experienceLevel,
        salaryMin,
        salaryMax,
        skills,
        sources,
        postedWithin, // days
        sortBy = 'posted_date',
        sortOrder = 'DESC'
    } = filters;
    
    const { page = 1, limit = 20 } = pagination;
    const offset = (page - 1) * limit;
    
    // Build cache key
    const cacheKey = `search_${JSON.stringify(filters)}_${page}_${limit}`;
    const cached = searchCache.get(cacheKey);
    if (cached) return cached;
    
    // Build WHERE conditions
    const conditions = ['is_active = TRUE'];
    const params = [];
    let paramIndex = 1;
    
    if (searchQuery) {
        conditions.push(`(
            title ILIKE $${paramIndex} OR 
            company ILIKE $${paramIndex} OR 
            description ILIKE $${paramIndex}
        )`);
        params.push(`%${searchQuery}%`);
        paramIndex++;
    }
    
    if (country) {
        if (Array.isArray(country)) {
            conditions.push(`country = ANY($${paramIndex})`);
            params.push(country.map(c => c.toUpperCase()));
        } else {
            conditions.push(`country = $${paramIndex}`);
            params.push(country.toUpperCase());
        }
        paramIndex++;
    }
    
    if (workMode) {
        if (Array.isArray(workMode)) {
            conditions.push(`work_mode = ANY($${paramIndex})`);
            params.push(workMode);
        } else {
            conditions.push(`work_mode = $${paramIndex}`);
            params.push(workMode);
        }
        paramIndex++;
    }
    
    if (experienceLevel) {
        if (Array.isArray(experienceLevel)) {
            conditions.push(`experience_level = ANY($${paramIndex})`);
            params.push(experienceLevel);
        } else {
            conditions.push(`experience_level = $${paramIndex}`);
            params.push(experienceLevel);
        }
        paramIndex++;
    }
    
    if (salaryMin) {
        conditions.push(`(salary_max >= $${paramIndex} OR salary_max IS NULL)`);
        params.push(salaryMin);
        paramIndex++;
    }
    
    if (salaryMax) {
        conditions.push(`(salary_min <= $${paramIndex} OR salary_min IS NULL)`);
        params.push(salaryMax);
        paramIndex++;
    }
    
    if (skills && skills.length > 0) {
        conditions.push(`skills ?| $${paramIndex}`);
        params.push(skills);
        paramIndex++;
    }
    
    if (sources && sources.length > 0) {
        conditions.push(`source = ANY($${paramIndex})`);
        params.push(sources);
        paramIndex++;
    }
    
    if (postedWithin) {
        conditions.push(`posted_date >= NOW() - INTERVAL '${parseInt(postedWithin)} days'`);
    }
    
    // Validate sort column
    const validSortColumns = ['posted_date', 'salary_max', 'salary_min', 'scraped_at', 'view_count'];
    const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'posted_date';
    const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    try {
        // Get total count
        const countResult = await query(
            `SELECT COUNT(*) FROM job_listings ${whereClause}`,
            params
        );
        const total = parseInt(countResult.rows[0].count, 10);
        
        // Get paginated results
        const jobsResult = await query(
            `SELECT * FROM job_listings 
             ${whereClause}
             ORDER BY ${sortColumn} ${order} NULLS LAST
             LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
            [...params, limit, offset]
        );
        
        const result = {
            jobs: jobsResult.rows.map(formatJobRow),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
                hasNext: page < Math.ceil(total / limit),
                hasPrev: page > 1
            }
        };
        
        searchCache.set(cacheKey, result);
        return result;
        
    } catch (error) {
        console.error('Search jobs error:', error.message);
        return { jobs: [], pagination: { page, limit, total: 0, totalPages: 0 } };
    }
}

/**
 * Get recommended jobs for a user based on their skills
 */
async function getRecommendedJobs(userId, options = {}) {
    const { limit = 20, minMatchScore = 50 } = options;
    
    if (!isConnected()) return { jobs: [], matchScores: {} };
    
    try {
        // Get user skills and preferences
        const userResult = await query(
            `SELECT skills, interests, job_preferences FROM users WHERE id = $1`,
            [userId]
        );
        
        if (userResult.rows.length === 0) {
            return { jobs: [], matchScores: {} };
        }
        
        const user = userResult.rows[0];
        const userSkills = user.skills || [];
        const preferences = user.job_preferences || {};
        
        // Build preference-based filters
        const conditions = ['is_active = TRUE'];
        const params = [];
        let paramIndex = 1;
        
        if (preferences.countries?.length > 0) {
            conditions.push(`country = ANY($${paramIndex})`);
            params.push(preferences.countries);
            paramIndex++;
        }
        
        if (preferences.work_modes?.length > 0) {
            conditions.push(`work_mode = ANY($${paramIndex})`);
            params.push(preferences.work_modes);
            paramIndex++;
        }
        
        // Get candidate jobs
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const jobsResult = await query(
            `SELECT * FROM job_listings 
             ${whereClause}
             ORDER BY posted_date DESC NULLS LAST
             LIMIT 200`,
            params
        );
        
        // Calculate match scores
        const scoredJobs = jobsResult.rows.map(job => {
            const jobSkills = typeof job.skills === 'string' 
                ? JSON.parse(job.skills) 
                : (job.skills || []);
            
            const matchScore = calculateMatchScore(userSkills, jobSkills, {
                jobTitle: job.title,
                userInterests: user.interests || []
            });
            
            return {
                ...formatJobRow(job),
                matchScore
            };
        });
        
        // Filter and sort by match score
        const recommendedJobs = scoredJobs
            .filter(job => job.matchScore >= minMatchScore)
            .sort((a, b) => b.matchScore - a.matchScore)
            .slice(0, limit);
        
        return {
            jobs: recommendedJobs,
            userSkills,
            totalCandidates: jobsResult.rows.length
        };
        
    } catch (error) {
        console.error('Get recommended jobs error:', error.message);
        return { jobs: [], matchScores: {} };
    }
}

/**
 * Calculate match score between user skills and job requirements
 * Uses hybrid scoring: equal weight + skill rarity bonus + title matching
 */
function calculateMatchScore(userSkills, jobSkills, options = {}) {
    const { jobTitle = '', userInterests = [] } = options;
    
    if (!userSkills || userSkills.length === 0) return 0;
    if (!jobSkills || jobSkills.length === 0) {
        // If job has no listed skills, check title for keyword matches
        return calculateTitleMatchScore(userSkills, jobTitle);
    }
    
    const normalizedUserSkills = userSkills.map(s => s.toLowerCase().trim());
    const normalizedJobSkills = jobSkills.map(s => s.toLowerCase().trim());
    
    // Calculate Jaccard similarity (base score)
    const intersection = normalizedUserSkills.filter(s => 
        normalizedJobSkills.some(js => js.includes(s) || s.includes(js))
    );
    const union = new Set([...normalizedUserSkills, ...normalizedJobSkills]);
    const jaccardScore = (intersection.length / union.size) * 100;
    
    // Skill rarity bonus (high-demand skills from market intel)
    let rarityBonus = 0;
    const highDemandSkills = [
        'kubernetes', 'rust', 'go', 'golang', 'machine learning', 'ai',
        'langchain', 'llm', 'pytorch', 'tensorflow', 'aws', 'gcp', 'azure',
        'typescript', 'react', 'nextjs', 'graphql', 'kafka', 'spark'
    ];
    
    const matchedRareSkills = intersection.filter(s => 
        highDemandSkills.some(hs => s.includes(hs) || hs.includes(s))
    );
    rarityBonus = matchedRareSkills.length * 5; // +5 points per rare skill match
    
    // Title relevance bonus
    const titleBonus = calculateTitleMatchScore(userSkills, jobTitle) * 0.2;
    
    // Interest alignment bonus
    let interestBonus = 0;
    if (userInterests.length > 0) {
        const interestMatches = userInterests.filter(interest => 
            jobTitle.toLowerCase().includes(interest.toLowerCase())
        );
        interestBonus = interestMatches.length * 3;
    }
    
    // Final score (capped at 100)
    const totalScore = Math.min(100, jaccardScore + rarityBonus + titleBonus + interestBonus);
    
    return Math.round(totalScore);
}

/**
 * Calculate match score based on job title keywords
 */
function calculateTitleMatchScore(userSkills, jobTitle) {
    if (!jobTitle) return 0;
    
    const titleLower = jobTitle.toLowerCase();
    const normalizedSkills = userSkills.map(s => s.toLowerCase().trim());
    
    let matches = 0;
    for (const skill of normalizedSkills) {
        if (titleLower.includes(skill)) {
            matches++;
        }
    }
    
    return (matches / Math.max(userSkills.length, 1)) * 50;
}

// ============================================================================
// SCRAPING & AGGREGATION
// ============================================================================

/**
 * Aggregate jobs from all sources
 */
async function aggregateFromAllSources(query, options = {}) {
    const {
        country = 'US',
        workMode = null,
        limit = 30,
        storeResults = true
    } = options;
    
    console.log(`🌐 Aggregating jobs for: "${query}" in ${country}`);
    const startTime = Date.now();
    
    const results = {
        query,
        country,
        timestamp: new Date().toISOString(),
        jobs: [],
        sources: [],
        errors: []
    };
    
    // Build promises for parallel fetching
    const promises = [];
    
    // ==========================================
    // FREE APIS (Priority - No paid subscription)
    // ==========================================
    
    // Adzuna API (Free: 500 requests/month)
    promises.push(
        scrapers.fetchFromAdzuna(query, { country, workMode, limit })
            .then(r => ({ ...r, sourceName: 'adzuna' }))
            .catch(e => ({ success: false, error: e.message, sourceName: 'adzuna', jobs: [] }))
    );
    
    // The Muse API (Free, no key needed)
    promises.push(
        scrapers.fetchFromTheMuse(query, { limit })
            .then(r => ({ ...r, sourceName: 'themuse' }))
            .catch(e => ({ success: false, error: e.message, sourceName: 'themuse', jobs: [] }))
    );
    
    // Arbeitnow API (Free, no key needed)
    promises.push(
        scrapers.fetchFromArbeitnow(query, { limit })
            .then(r => ({ ...r, sourceName: 'arbeitnow' }))
            .catch(e => ({ success: false, error: e.message, sourceName: 'arbeitnow', jobs: [] }))
    );
    
    // Findwork API (Free tier)
    promises.push(
        scrapers.fetchFromFindwork(query, { workMode, limit })
            .then(r => ({ ...r, sourceName: 'findwork' }))
            .catch(e => ({ success: false, error: e.message, sourceName: 'findwork', jobs: [] }))
    );
    
    // ==========================================
    // PAID APIS (Fallback if quota available)
    // ==========================================
    
    // JSearch/RapidAPI (may have quota limits)
    promises.push(
        scrapers.fetchIndeedViaAPI(query, { country, remoteOnly: workMode === 'remote' })
            .then(r => ({ ...r, sourceName: 'indeed_api' }))
            .catch(e => ({ success: false, error: e.message, sourceName: 'indeed_api', jobs: [] }))
    );
    
    // LinkedIn Jobs API (may have quota limits)
    promises.push(
        scrapers.fetchLinkedInViaAPI(query, { country, workMode, limit })
            .then(r => ({ ...r, sourceName: 'linkedin_api' }))
            .catch(e => ({ success: false, error: e.message, sourceName: 'linkedin_api', jobs: [] }))
    );
    
    // ==========================================
    // FREE RSS/SCRAPING SOURCES
    // ==========================================
    
    // RemoteOK for remote jobs (Free, no key)
    if (!country || country === 'REMOTE' || workMode === 'remote') {
        promises.push(
            scrapers.fetchRemoteOKJobs(query, { limit })
                .then(r => ({ ...r, sourceName: 'remoteok' }))
                .catch(e => ({ success: false, error: e.message, sourceName: 'remoteok', jobs: [] }))
        );
    }
    
    // Country-specific sources
    if (country === 'IN') {
        promises.push(
            scrapers.fetchInternships(query, { workMode })
                .then(r => ({ ...r, sourceName: 'internshala' }))
                .catch(e => ({ success: false, error: e.message, sourceName: 'internshala', jobs: [] }))
        );
        promises.push(
            scrapers.fetchFresherJobs(query, { workMode })
                .then(r => ({ ...r, sourceName: 'internshala_jobs' }))
                .catch(e => ({ success: false, error: e.message, sourceName: 'internshala_jobs', jobs: [] }))
        );
        promises.push(
            scrapers.fetchNaukriRSS(query)
                .then(r => ({ ...r, sourceName: 'naukri' }))
                .catch(e => ({ success: false, error: e.message, sourceName: 'naukri', jobs: [] }))
        );
    }
    
    // Indeed RSS for the country
    promises.push(
        scrapers.fetchIndeedRSS(query, { country, limit })
            .then(r => ({ ...r, sourceName: 'indeed_rss' }))
            .catch(e => ({ success: false, error: e.message, sourceName: 'indeed_rss', jobs: [] }))
    );
    
    // WeWorkRemotely for tech roles
    if (workMode === 'remote' || !workMode) {
        promises.push(
            scrapers.fetchWeWorkRemotelyJobs(query)
                .then(r => ({ ...r, sourceName: 'weworkremotely' }))
                .catch(e => ({ success: false, error: e.message, sourceName: 'weworkremotely', jobs: [] }))
        );
    }
    
    // Execute all in parallel
    const fetchResults = await Promise.allSettled(promises);
    
    // Process results
    for (const result of fetchResults) {
        if (result.status === 'fulfilled') {
            const data = result.value;
            if (data.success && data.jobs?.length > 0) {
                results.jobs.push(...data.jobs);
                results.sources.push({
                    name: data.sourceName,
                    count: data.jobs.length,
                    success: true
                });
            } else if (data.error) {
                results.errors.push({
                    source: data.sourceName,
                    error: data.error
                });
            }
        } else {
            results.errors.push({
                source: 'unknown',
                error: result.reason?.message || 'Unknown error'
            });
        }
    }
    
    // Deduplicate jobs
    results.jobs = deduplicateJobs(results.jobs);
    
    // STRICT COUNTRY FILTERING - Filter jobs to only include those matching the requested country
    if (country && country !== 'REMOTE') {
        const beforeCount = results.jobs.length;
        const countryUpper = country.toUpperCase();
        
        // Country name variations for matching
        const countryVariations = {
            'US': ['US', 'USA', 'UNITED STATES', 'AMERICA'],
            'UK': ['UK', 'GB', 'UNITED KINGDOM', 'ENGLAND', 'BRITAIN'],
            'GB': ['UK', 'GB', 'UNITED KINGDOM', 'ENGLAND', 'BRITAIN'],
            'IN': ['IN', 'INDIA'],
            'CA': ['CA', 'CANADA'],
            'AU': ['AU', 'AUSTRALIA'],
            'DE': ['DE', 'GERMANY', 'DEUTSCHLAND'],
            'FR': ['FR', 'FRANCE'],
            'SG': ['SG', 'SINGAPORE'],
            'AE': ['AE', 'UAE', 'UNITED ARAB EMIRATES', 'DUBAI']
        };
        
        const validCountries = countryVariations[countryUpper] || [countryUpper];
        
        results.jobs = results.jobs.filter(job => {
            // Get job country
            const jobCountry = (job.country || '').toUpperCase();
            const jobLocation = (job.location || '').toUpperCase();
            
            // Check if job country matches any valid variation
            const countryMatch = validCountries.some(vc => 
                jobCountry.includes(vc) || jobLocation.includes(vc)
            );
            
            // Also allow remote jobs if workMode is remote
            if (workMode === 'remote' && (job.workMode === 'remote' || job.remote)) {
                return true;
            }
            
            return countryMatch;
        });
        
        console.log(`   🔍 Country filter: ${beforeCount} → ${results.jobs.length} jobs (${country})`);
    }
    
    // STRICT WORK MODE FILTERING
    if (workMode) {
        const beforeCount = results.jobs.length;
        results.jobs = results.jobs.filter(job => {
            if (workMode === 'remote') {
                return job.workMode === 'remote' || job.remote === true;
            } else if (workMode === 'onsite' || workMode === 'on-site') {
                return job.workMode === 'onsite' || job.workMode === 'on-site' || (!job.workMode && !job.remote);
            } else if (workMode === 'hybrid') {
                return job.workMode === 'hybrid';
            }
            return true;
        });
        console.log(`   🔍 Work mode filter: ${beforeCount} → ${results.jobs.length} jobs (${workMode})`);
    }
    
    // Store in database if connected
    if (storeResults && isConnected() && results.jobs.length > 0) {
        const storeResult = await storeJobs(results.jobs, 'aggregated');
        results.stored = storeResult.stored;
        results.updated = storeResult.updated;
    }
    
    results.duration = Date.now() - startTime;
    console.log(`   ✅ Aggregated ${results.jobs.length} jobs in ${results.duration}ms`);
    
    return results;
}

/**
 * Deduplicate jobs based on title, company, and source
 */
function deduplicateJobs(jobs) {
    const seen = new Map();
    const deduped = [];
    
    for (const job of jobs) {
        // Create a normalized key
        const key = `${job.title?.toLowerCase().trim()}_${job.company?.toLowerCase().trim()}`;
        
        if (!seen.has(key)) {
            seen.set(key, true);
            deduped.push(job);
        }
    }
    
    return deduped;
}

// ============================================================================
// SAVED JOBS & ALERTS
// ============================================================================

/**
 * Save a job for a user - stores job data directly in saved_jobs table
 */
async function saveJob(userId, jobId, notes = null, jobData = null) {
    if (!isConnected()) return { success: false, error: 'Database not connected' };
    
    try {
        // If we have job data, insert it with all details
        if (jobData && jobData.title) {
            await query(
                `INSERT INTO saved_jobs (id, user_id, job_id, title, company, location, source, work_type, salary_min, salary_max, currency, apply_url, notes, created_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
                 ON CONFLICT (user_id, job_id) DO UPDATE SET notes = EXCLUDED.notes`,
                [
                    uuidv4(),
                    userId,
                    jobId,
                    jobData.title,
                    jobData.company,
                    jobData.location || jobData.country,
                    jobData.source || 'unknown',
                    jobData.workMode || jobData.work_mode || 'full-time',
                    jobData.salaryMin || jobData.salary_min || null,
                    jobData.salaryMax || jobData.salary_max || null,
                    jobData.currency || 'USD',
                    jobData.applyUrl || jobData.apply_url || null,
                    notes
                ]
            );
        } else {
            // Minimal insert with just job_id
            await query(
                `INSERT INTO saved_jobs (id, user_id, job_id, notes, created_at)
                 VALUES ($1, $2, $3, $4, NOW())
                 ON CONFLICT (user_id, job_id) DO UPDATE SET notes = EXCLUDED.notes`,
                [uuidv4(), userId, jobId, notes]
            );
        }
        
        return { success: true };
    } catch (error) {
        console.error('Save job error:', error.message);
        return { success: false, error: error.message };
    }
}

/**
 * Remove a saved job
 */
async function unsaveJob(userId, jobId) {
    if (!isConnected()) return { success: false, error: 'Database not connected' };
    
    try {
        await query(
            `DELETE FROM saved_jobs WHERE user_id = $1 AND job_id = $2`,
            [userId, jobId]
        );
        
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Get saved jobs for a user
 */
async function getSavedJobs(userId, pagination = {}) {
    if (!isConnected()) return { jobs: [], pagination: {} };
    
    const { page = 1, limit = 20 } = pagination;
    const offset = (page - 1) * limit;
    
    try {
        const countResult = await query(
            `SELECT COUNT(*) FROM saved_jobs WHERE user_id = $1`,
            [userId]
        );
        const total = parseInt(countResult.rows[0].count, 10);
        
        const result = await query(
            `SELECT * FROM saved_jobs
             WHERE user_id = $1
             ORDER BY created_at DESC
             LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );
        
        // Format the rows to match expected structure
        const jobs = result.rows.map(row => ({
            id: row.job_id || row.id,
            title: row.title,
            company: row.company,
            location: row.location,
            source: row.source,
            work_mode: row.work_type,
            salary_min: row.salary_min,
            salary_max: row.salary_max,
            currency: row.currency,
            apply_url: row.apply_url,
            saved_at: row.created_at,
            notes: row.notes
        }));
        
        return {
            jobs,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        };
    } catch (error) {
        console.error('Get saved jobs error:', error.message);
        return { jobs: [], pagination: {} };
    }
}

/**
 * Create a job alert
 */
async function createJobAlert(userId, alertData) {
    if (!isConnected()) return { success: false, error: 'Database not connected' };
    
    try {
        const result = await query(
            `INSERT INTO job_alerts (id, user_id, name, search_query, role_query, location, country, work_type, experience_level, filters, frequency, is_active, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, TRUE, NOW())
             RETURNING *`,
            [
                uuidv4(),
                userId,
                alertData.name || `Alert for ${alertData.roleQuery}`,
                alertData.roleQuery, // search_query (NOT NULL)
                alertData.roleQuery, // role_query
                alertData.filters?.location || null,
                alertData.filters?.country || null,
                alertData.filters?.workMode || null,
                alertData.filters?.experienceLevel || null,
                JSON.stringify(alertData.filters || {}),
                alertData.frequency || 'daily'
            ]
        );
        
        return { success: true, alert: result.rows[0] };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Get job alerts for a user
 */
async function getJobAlerts(userId) {
    if (!isConnected()) return [];
    
    try {
        const result = await query(
            `SELECT * FROM job_alerts WHERE user_id = $1 ORDER BY created_at DESC`,
            [userId]
        );
        
        return result.rows;
    } catch (error) {
        console.error('Get job alerts error:', error.message);
        return [];
    }
}

/**
 * Delete a job alert
 */
async function deleteJobAlert(userId, alertId) {
    if (!isConnected()) return { success: false };
    
    try {
        await query(
            `DELETE FROM job_alerts WHERE id = $1 AND user_id = $2`,
            [alertId, userId]
        );
        
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// ============================================================================
// TRENDING & STATS
// ============================================================================

/**
 * Get trending job roles
 */
async function getTrendingRoles(country = null) {
    if (!isConnected()) {
        // Return static trending roles
        return [
            { role: 'Software Engineer', count: 1500, trend: 'up' },
            { role: 'Data Scientist', count: 800, trend: 'up' },
            { role: 'Full Stack Developer', count: 1200, trend: 'stable' },
            { role: 'DevOps Engineer', count: 600, trend: 'up' },
            { role: 'Machine Learning Engineer', count: 500, trend: 'up' },
            { role: 'Frontend Developer', count: 900, trend: 'stable' },
            { role: 'Backend Developer', count: 700, trend: 'stable' },
            { role: 'Product Manager', count: 400, trend: 'up' }
        ];
    }
    
    try {
        const conditions = ['is_active = TRUE'];
        const params = [];
        
        if (country) {
            conditions.push('country = $1');
            params.push(country.toUpperCase());
        }
        
        const result = await query(
            `SELECT 
                CASE 
                    WHEN title ILIKE '%software engineer%' THEN 'Software Engineer'
                    WHEN title ILIKE '%data scientist%' THEN 'Data Scientist'
                    WHEN title ILIKE '%full stack%' THEN 'Full Stack Developer'
                    WHEN title ILIKE '%frontend%' OR title ILIKE '%front-end%' THEN 'Frontend Developer'
                    WHEN title ILIKE '%backend%' OR title ILIKE '%back-end%' THEN 'Backend Developer'
                    WHEN title ILIKE '%devops%' OR title ILIKE '%sre%' THEN 'DevOps Engineer'
                    WHEN title ILIKE '%machine learning%' OR title ILIKE '%ml engineer%' THEN 'ML Engineer'
                    WHEN title ILIKE '%product manager%' THEN 'Product Manager'
                    WHEN title ILIKE '%data engineer%' THEN 'Data Engineer'
                    ELSE 'Other'
                END as role,
                COUNT(*) as count
             FROM job_listings
             WHERE ${conditions.join(' AND ')}
             GROUP BY role
             ORDER BY count DESC
             LIMIT 10`,
            params
        );
        
        return result.rows.filter(r => r.role !== 'Other');
    } catch (error) {
        console.error('Get trending roles error:', error.message);
        return [];
    }
}

/**
 * Get job statistics
 */
async function getJobStats(country = null) {
    if (!isConnected()) {
        return {
            totalJobs: 0,
            activeJobs: 0,
            sources: [],
            countries: [],
            workModes: {}
        };
    }
    
    try {
        const conditions = country ? 'WHERE country = $1' : '';
        const params = country ? [country.toUpperCase()] : [];
        
        const [total, sources, countries, workModes] = await Promise.all([
            query(`SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE is_active) as active FROM job_listings ${conditions}`, params),
            query(`SELECT source, COUNT(*) as count FROM job_listings ${conditions} GROUP BY source ORDER BY count DESC`, params),
            query(`SELECT country, COUNT(*) as count FROM job_listings WHERE is_active = TRUE GROUP BY country ORDER BY count DESC`),
            query(`SELECT work_mode, COUNT(*) as count FROM job_listings ${conditions.replace('WHERE', 'WHERE is_active = TRUE AND')} GROUP BY work_mode`, params)
        ]);
        
        return {
            totalJobs: parseInt(total.rows[0].total, 10),
            activeJobs: parseInt(total.rows[0].active, 10),
            sources: sources.rows,
            countries: countries.rows,
            workModes: workModes.rows.reduce((acc, row) => {
                acc[row.work_mode] = parseInt(row.count, 10);
                return acc;
            }, {})
        };
    } catch (error) {
        console.error('Get job stats error:', error.message);
        return { totalJobs: 0, activeJobs: 0, sources: [], countries: [], workModes: {} };
    }
}

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Format database row to job object
 */
function formatJobRow(row) {
    return {
        id: row.id,
        externalId: row.external_id,
        source: row.source,
        title: row.title,
        company: row.company,
        companyLogo: row.company_logo,
        location: row.location,
        country: row.country,
        salaryMin: row.salary_min,
        salaryMax: row.salary_max,
        currency: row.currency,
        salaryDisplay: formatSalaryDisplay(row.salary_min, row.salary_max, row.currency),
        jobType: row.job_type,
        workMode: row.work_mode,
        experienceLevel: row.experience_level,
        skills: typeof row.skills === 'string' ? JSON.parse(row.skills) : (row.skills || []),
        description: row.description,
        requirements: row.requirements,
        benefits: row.benefits,
        applyUrl: row.apply_url,
        postedDate: row.posted_date,
        scrapedAt: row.scraped_at,
        expiresAt: row.expires_at,
        viewCount: row.view_count,
        applyCount: row.apply_count,
        matchScore: row.matchScore,
        userNotes: row.user_notes,
        savedAt: row.saved_at
    };
}

/**
 * Format salary for display
 */
function formatSalaryDisplay(min, max, currency) {
    if (!min && !max) return 'Not disclosed';
    
    const symbols = { USD: '$', EUR: '€', GBP: '£', INR: '₹', AUD: 'A$', CAD: 'C$', SGD: 'S$' };
    const symbol = symbols[currency] || '$';
    
    const formatNum = (n) => {
        if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
        if (n >= 100000 && currency === 'INR') return `${(n / 100000).toFixed(1)}L`;
        if (n >= 1000) return `${Math.round(n / 1000)}K`;
        return n.toLocaleString();
    };
    
    if (min && max) {
        return `${symbol}${formatNum(min)} - ${symbol}${formatNum(max)}`;
    }
    return `${symbol}${formatNum(min || max)}+`;
}

/**
 * Clear search cache
 */
function clearSearchCache() {
    searchCache.flushAll();
}

// ============================================================================
// EXPORTS
// ============================================================================

module.exports = {
    // Storage
    storeJobs,
    
    // Search
    searchJobs,
    getRecommendedJobs,
    calculateMatchScore,
    
    // Aggregation
    aggregateFromAllSources,
    deduplicateJobs,
    
    // Saved jobs
    saveJob,
    unsaveJob,
    getSavedJobs,
    
    // Alerts
    createJobAlert,
    getJobAlerts,
    deleteJobAlert,
    
    // Stats
    getTrendingRoles,
    getJobStats,
    
    // Utilities
    clearSearchCache,
    formatJobRow,
    formatSalaryDisplay
};
