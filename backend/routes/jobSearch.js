/**
 * Job Search API Routes
 * 
 * Endpoints for:
 * - Job search with advanced filters
 * - Personalized job recommendations
 * - Saved jobs management
 * - Job alerts
 * - Trending roles and stats
 * - Manual scraping triggers
 */

const express = require('express');
const router = express.Router();
const { authenticate, optionalAuth } = require('../middleware/auth');
const jobSearchService = require('../services/jobSearchService');
const jobScheduler = require('../services/jobScheduler');
const { aggregateJobListings, generateJobSearchUrls, getLocalSalaryData } = require('../services/jobAggregator');

// ============================================================================
// PUBLIC ENDPOINTS (No auth required)
// ============================================================================

/**
 * @route   GET /api/job-search/search
 * @desc    Search jobs with filters - falls back to real-time API aggregation if DB is empty
 * @access  Public (with optional auth for personalization)
 */
router.get('/search', optionalAuth, async (req, res) => {
    try {
        const {
            q: query,
            country,
            workMode,
            experienceLevel,
            salaryMin,
            salaryMax,
            skills,
            sources,
            postedWithin,
            sortBy,
            sortOrder,
            page = 1,
            limit = 20
        } = req.query;
        
        if (!query) {
            return res.json({
                success: true,
                jobs: [],
                pagination: { page: 1, limit: 20, total: 0, totalPages: 0 }
            });
        }
        
        // Parse array parameters
        const filters = {
            query,
            country: country?.split(',').filter(Boolean),
            workMode: workMode?.split(',').filter(Boolean),
            experienceLevel: experienceLevel?.split(',').filter(Boolean),
            salaryMin: salaryMin ? parseInt(salaryMin, 10) : null,
            salaryMax: salaryMax ? parseInt(salaryMax, 10) : null,
            skills: skills?.split(',').filter(Boolean),
            sources: sources?.split(',').filter(Boolean),
            postedWithin: postedWithin ? parseInt(postedWithin, 10) : null,
            sortBy: sortBy || 'posted_date',
            sortOrder: sortOrder || 'DESC'
        };
        
        // First try to get jobs from database
        let result = await jobSearchService.searchJobs(filters, {
            page: parseInt(page, 10),
            limit: Math.min(parseInt(limit, 10), 50)
        });
        
        // If no results found in DB, do real-time aggregation from APIs
        if (result.jobs.length === 0 && parseInt(page, 10) === 1) {
            console.log(`📡 No DB results for "${query}", fetching from APIs...`);
            
            try {
                const aggregated = await jobSearchService.aggregateFromAllSources(query, {
                    country: country || 'US',
                    workMode: workMode || null,
                    experienceLevel: experienceLevel || null,
                    limit: 30,
                    storeResults: true
                });
                
                if (aggregated.jobs && aggregated.jobs.length > 0) {
                    // Apply filters to real-time results
                    let filteredJobs = aggregated.jobs;
                    
                    // Filter by experience level if specified
                    if (experienceLevel) {
                        filteredJobs = filteredJobs.filter(job => 
                            !job.experienceLevel || job.experienceLevel === experienceLevel
                        );
                    }
                    
                    // Filter by work mode if specified
                    if (workMode) {
                        filteredJobs = filteredJobs.filter(job => 
                            !job.workMode || job.workMode === workMode
                        );
                    }
                    
                    // Return the freshly aggregated jobs
                    result = {
                        jobs: filteredJobs.slice(0, parseInt(limit, 10)),
                        pagination: {
                            page: 1,
                            limit: parseInt(limit, 10),
                            total: filteredJobs.length,
                            totalPages: Math.ceil(filteredJobs.length / parseInt(limit, 10)),
                            hasNext: filteredJobs.length > parseInt(limit, 10),
                            hasPrev: false
                        },
                        realTime: true,
                        sources: aggregated.sources
                    };
                }
            } catch (aggError) {
                console.error('Real-time aggregation failed:', aggError.message);
                // Continue with empty results
            }
        }
        
        // If user is authenticated, add match scores
        if (req.user?.id) {
            const userSkills = req.user.skills || [];
            result.jobs = result.jobs.map(job => ({
                ...job,
                matchScore: jobSearchService.calculateMatchScore(userSkills, job.skills || [], {
                    jobTitle: job.title
                })
            }));
        }
        
        res.json({
            success: true,
            ...result
        });
        
    } catch (error) {
        console.error('Search jobs error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to search jobs',
            message: error.message
        });
    }
});

/**
 * @route   GET /api/job-search/trending
 * @desc    Get trending job roles
 * @access  Public
 */
router.get('/trending', async (req, res) => {
    try {
        const { country } = req.query;
        const trendingRoles = await jobSearchService.getTrendingRoles(country);
        
        res.json({
            success: true,
            roles: trendingRoles
        });
        
    } catch (error) {
        console.error('Get trending roles error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get trending roles'
        });
    }
});

/**
 * @route   GET /api/job-search/stats
 * @desc    Get job statistics
 * @access  Public
 */
router.get('/stats', async (req, res) => {
    try {
        const { country } = req.query;
        const stats = await jobSearchService.getJobStats(country);
        
        res.json({
            success: true,
            stats
        });
        
    } catch (error) {
        console.error('Get job stats error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get job statistics'
        });
    }
});

/**
 * @route   GET /api/job-search/filters
 * @desc    Get available filter options
 * @access  Public
 */
router.get('/filters', async (req, res) => {
    try {
        const filters = {
            countries: [
                { code: 'US', name: 'United States', flag: '🇺🇸' },
                { code: 'IN', name: 'India', flag: '🇮🇳' },
                { code: 'UK', name: 'United Kingdom', flag: '🇬🇧' },
                { code: 'CA', name: 'Canada', flag: '🇨🇦' },
                { code: 'AU', name: 'Australia', flag: '🇦🇺' },
                { code: 'DE', name: 'Germany', flag: '🇩🇪' },
                { code: 'SG', name: 'Singapore', flag: '🇸🇬' },
                { code: 'NL', name: 'Netherlands', flag: '🇳🇱' },
                { code: 'FR', name: 'France', flag: '🇫🇷' },
                { code: 'AE', name: 'UAE', flag: '🇦🇪' },
                { code: 'JP', name: 'Japan', flag: '🇯🇵' },
                { code: 'REMOTE', name: 'Remote / Global', flag: '🌍' }
            ],
            workModes: [
                { value: 'remote', label: 'Remote', icon: '🏠' },
                { value: 'hybrid', label: 'Hybrid', icon: '🔀' },
                { value: 'onsite', label: 'On-site', icon: '🏢' }
            ],
            experienceLevels: [
                { value: 'fresher', label: 'Fresher / Intern', years: '0' },
                { value: 'entry', label: 'Entry Level', years: '0-2' },
                { value: 'mid', label: 'Mid Level', years: '2-5' },
                { value: 'senior', label: 'Senior', years: '5-10' },
                { value: 'lead', label: 'Lead / Staff', years: '8-15' },
                { value: 'executive', label: 'Executive', years: '15+' }
            ],
            jobTypes: [
                { value: 'full-time', label: 'Full-time' },
                { value: 'part-time', label: 'Part-time' },
                { value: 'contract', label: 'Contract' },
                { value: 'internship', label: 'Internship' },
                { value: 'freelance', label: 'Freelance' }
            ],
            sources: [
                { value: 'linkedin', label: 'LinkedIn', logo: '💼' },
                { value: 'indeed', label: 'Indeed', logo: '🔍' },
                { value: 'indeed_api', label: 'Indeed (API)', logo: '🔍' },
                { value: 'naukri', label: 'Naukri', logo: '🇮🇳' },
                { value: 'internshala', label: 'Internshala', logo: '🎓' },
                { value: 'glassdoor', label: 'Glassdoor', logo: '⭐' },
                { value: 'remoteok', label: 'RemoteOK', logo: '🌐' },
                { value: 'weworkremotely', label: 'WeWorkRemotely', logo: '💻' },
                { value: 'wellfound', label: 'Wellfound', logo: '🚀' }
            ],
            salaryRanges: {
                USD: [
                    { min: 0, max: 50000, label: 'Up to $50K' },
                    { min: 50000, max: 100000, label: '$50K - $100K' },
                    { min: 100000, max: 150000, label: '$100K - $150K' },
                    { min: 150000, max: 200000, label: '$150K - $200K' },
                    { min: 200000, max: null, label: '$200K+' }
                ],
                INR: [
                    { min: 0, max: 500000, label: 'Up to ₹5L' },
                    { min: 500000, max: 1000000, label: '₹5L - ₹10L' },
                    { min: 1000000, max: 2000000, label: '₹10L - ₹20L' },
                    { min: 2000000, max: 4000000, label: '₹20L - ₹40L' },
                    { min: 4000000, max: null, label: '₹40L+' }
                ]
            },
            postedWithin: [
                { value: 1, label: 'Last 24 hours' },
                { value: 3, label: 'Last 3 days' },
                { value: 7, label: 'Last week' },
                { value: 14, label: 'Last 2 weeks' },
                { value: 30, label: 'Last month' }
            ]
        };
        
        res.json({
            success: true,
            filters
        });
        
    } catch (error) {
        console.error('Get filters error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get filter options'
        });
    }
});

/**
 * @route   GET /api/job-search/platforms
 * @desc    Get direct search URLs for job platforms
 * @access  Public
 */
router.get('/platforms', async (req, res) => {
    try {
        const { q: query, country = 'IN', location = '' } = req.query;
        
        if (!query) {
            return res.status(400).json({
                success: false,
                error: 'Query parameter "q" is required'
            });
        }
        
        const platforms = generateJobSearchUrls(query, location, country.toUpperCase());
        
        res.json({
            success: true,
            query,
            country,
            location,
            platforms
        });
        
    } catch (error) {
        console.error('Get platforms error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to generate platform URLs'
        });
    }
});

/**
 * @route   GET /api/job-search/salary/:role
 * @desc    Get salary data for a role
 * @access  Public
 */
router.get('/salary/:role', async (req, res) => {
    try {
        const { role } = req.params;
        const { country = 'IN' } = req.query;
        
        const salaryData = getLocalSalaryData(role, country.toUpperCase());
        
        res.json({
            success: true,
            ...salaryData
        });
        
    } catch (error) {
        console.error('Get salary data error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get salary data'
        });
    }
});

// ============================================================================
// AUTHENTICATED ENDPOINTS
// ============================================================================

/**
 * @route   GET /api/job-search/recommended
 * @desc    Get personalized job recommendations
 * @access  Private
 */
router.get('/recommended', authenticate, async (req, res) => {
    try {
        const { limit = 20, minMatchScore = 50 } = req.query;
        
        const result = await jobSearchService.getRecommendedJobs(req.user.id, {
            limit: Math.min(parseInt(limit, 10), 50),
            minMatchScore: parseInt(minMatchScore, 10)
        });
        
        res.json({
            success: true,
            ...result
        });
        
    } catch (error) {
        console.error('Get recommended jobs error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get job recommendations'
        });
    }
});

/**
 * @route   POST /api/job-search/save/:jobId
 * @desc    Save a job - accepts job data in body if job is from API (not in DB yet)
 * @access  Private
 */
router.post('/save/:jobId', authenticate, async (req, res) => {
    try {
        const { jobId } = req.params;
        const { notes, jobData } = req.body;
        
        // Pass job data to saveJob - it will store it directly in saved_jobs
        const result = await jobSearchService.saveJob(req.user.id, jobId, notes, jobData);
        
        if (result.success) {
            res.json({
                success: true,
                message: 'Job saved successfully'
            });
        } else {
            res.status(400).json({
                success: false,
                error: result.error || 'Failed to save job'
            });
        }
        
    } catch (error) {
        console.error('Save job error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to save job'
        });
    }
});

/**
 * @route   DELETE /api/job-search/save/:jobId
 * @desc    Remove a saved job
 * @access  Private
 */
router.delete('/save/:jobId', authenticate, async (req, res) => {
    try {
        const { jobId } = req.params;
        
        const result = await jobSearchService.unsaveJob(req.user.id, jobId);
        
        res.json({
            success: true,
            message: 'Job removed from saved'
        });
        
    } catch (error) {
        console.error('Unsave job error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to remove saved job'
        });
    }
});

/**
 * @route   GET /api/job-search/saved
 * @desc    Get saved jobs
 * @access  Private
 */
router.get('/saved', authenticate, async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        
        const result = await jobSearchService.getSavedJobs(req.user.id, {
            page: parseInt(page, 10),
            limit: Math.min(parseInt(limit, 10), 50)
        });
        
        res.json({
            success: true,
            ...result
        });
        
    } catch (error) {
        console.error('Get saved jobs error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get saved jobs'
        });
    }
});

/**
 * @route   POST /api/job-search/alerts
 * @desc    Create a job alert
 * @access  Private
 */
router.post('/alerts', authenticate, async (req, res) => {
    try {
        const { name, roleQuery, filters, frequency = 'daily' } = req.body;
        
        if (!roleQuery) {
            return res.status(400).json({
                success: false,
                error: 'Role query is required'
            });
        }
        
        const result = await jobSearchService.createJobAlert(req.user.id, {
            name,
            roleQuery,
            filters,
            frequency
        });
        
        if (result.success) {
            // For instant alerts, immediately search and send email
            if (frequency === 'instant') {
                try {
                    console.log(`📧 Processing instant alert for "${roleQuery}"...`);
                    console.log(`   User email: ${req.user.email}`);
                    console.log(`   User name: ${req.user.name}`);
                    
                    if (!req.user.email) {
                        console.error('❌ No email found for user - cannot send instant alert');
                    } else {
                        // Search for matching jobs
                        const searchResult = await jobSearchService.searchJobs({
                            query: roleQuery,
                            ...(filters || {}),
                            postedWithin: 7 // Last 7 days for initial email
                        }, { page: 1, limit: 10 });
                        
                        console.log(`   Found ${searchResult.jobs.length} jobs from DB`);
                        
                        // If no DB results, try real-time aggregation
                        let jobs = searchResult.jobs;
                        if (jobs.length === 0) {
                            console.log(`   No DB results, trying real-time aggregation...`);
                            const aggregated = await jobSearchService.aggregateFromAllSources(roleQuery, {
                                country: filters?.country || 'US',
                                workMode: filters?.workMode || null,
                                limit: 20,
                                storeResults: true
                            });
                            jobs = aggregated.jobs || [];
                            console.log(`   Found ${jobs.length} jobs from real-time sources`);
                        }
                        
                        if (jobs.length > 0) {
                            // Calculate match scores
                            const userSkills = req.user.skills || [];
                            const roleQueryLower = roleQuery.toLowerCase();
                            
                            // STRICT ROLE MATCHING: Filter jobs that match the role query
                            const strictMatchJobs = jobs.filter(job => {
                                const titleLower = (job.title || '').toLowerCase();
                                // Job title must contain the key terms from the role query
                                const queryTerms = roleQueryLower.split(/\s+/).filter(t => t.length > 2);
                                const matchCount = queryTerms.filter(term => titleLower.includes(term)).length;
                                // At least 50% of terms must match OR exact phrase match
                                return titleLower.includes(roleQueryLower) || matchCount >= Math.ceil(queryTerms.length / 2);
                            });
                            
                            console.log(`   Strict role matching: ${jobs.length} -> ${strictMatchJobs.length} jobs`);
                            
                            const jobsWithScores = strictMatchJobs.map(job => ({
                                ...job,
                                matchScore: jobSearchService.calculateMatchScore(userSkills, job.skills || [], {
                                    jobTitle: job.title
                                })
                            }));
                            
                            // Sort by match score
                            jobsWithScores.sort((a, b) => b.matchScore - a.matchScore);
                            
                            console.log(`   Sending email with ${jobsWithScores.slice(0, 5).length} top jobs...`);
                            
                            // Send instant email notification using Resend
                            const resendService = require('../services/resendService');
                            const emailResult = await resendService.sendJobMatchEmail(
                                { email: req.user.email, name: req.user.name },
                                jobsWithScores.slice(0, 5),
                                { alertName: name || roleQuery }
                            );
                            
                            console.log(`✅ Instant alert email result:`, emailResult);
                        } else {
                            console.log(`   No jobs found for instant alert - skipping email`);
                        }
                    }
                } catch (emailError) {
                    console.error('❌ Instant alert email error:', emailError);
                    // Don't fail the alert creation, just log the error
                }
            }
            
            res.json({
                success: true,
                message: frequency === 'instant' 
                    ? 'Job alert created and email sent!' 
                    : 'Job alert created',
                alert: result.alert
            });
        } else {
            res.status(400).json({
                success: false,
                error: result.error || 'Failed to create job alert'
            });
        }
        
    } catch (error) {
        console.error('Create job alert error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create job alert'
        });
    }
});

/**
 * @route   GET /api/job-search/alerts
 * @desc    Get user's job alerts
 * @access  Private
 */
router.get('/alerts', authenticate, async (req, res) => {
    try {
        const alerts = await jobSearchService.getJobAlerts(req.user.id);
        
        res.json({
            success: true,
            alerts
        });
        
    } catch (error) {
        console.error('Get job alerts error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get job alerts'
        });
    }
});

/**
 * @route   DELETE /api/job-search/alerts/:alertId
 * @desc    Delete a job alert
 * @access  Private
 */
router.delete('/alerts/:alertId', authenticate, async (req, res) => {
    try {
        const { alertId } = req.params;
        
        const result = await jobSearchService.deleteJobAlert(req.user.id, alertId);
        
        res.json({
            success: true,
            message: 'Job alert deleted'
        });
        
    } catch (error) {
        console.error('Delete job alert error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete job alert'
        });
    }
});

/**
 * @route   POST /api/job-search/refresh
 * @desc    Trigger a manual job refresh for a query
 * @access  Private
 */
router.post('/refresh', authenticate, async (req, res) => {
    try {
        const { query, country = 'US' } = req.body;
        
        if (!query) {
            return res.status(400).json({
                success: false,
                error: 'Query is required'
            });
        }
        
        const result = await jobScheduler.triggerRefresh(query, {
            country: country.toUpperCase(),
            userId: req.user.id
        });
        
        res.json({
            success: result.success,
            message: result.success 
                ? `Found ${result.jobsFound} jobs (${result.jobsNew} new)` 
                : 'Refresh failed',
            ...result
        });
        
    } catch (error) {
        console.error('Refresh jobs error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to refresh jobs'
        });
    }
});

/**
 * @route   GET /api/job-search/scheduler/status
 * @desc    Get scheduler status (admin only)
 * @access  Private
 */
router.get('/scheduler/status', authenticate, async (req, res) => {
    try {
        const status = jobScheduler.getSchedulerStatus();
        const history = await jobScheduler.getScrapeHistory({ limit: 20 });
        
        res.json({
            success: true,
            scheduler: status,
            recentScrapes: history
        });
        
    } catch (error) {
        console.error('Get scheduler status error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get scheduler status'
        });
    }
});

/**
 * @route   POST /api/job-search/aggregate
 * @desc    Aggregate jobs from all sources (for real-time search)
 * @access  Public
 */
router.post('/aggregate', optionalAuth, async (req, res) => {
    try {
        const { query, country = 'US', workMode, limit = 30 } = req.body;
        
        if (!query) {
            return res.status(400).json({
                success: false,
                error: 'Query is required'
            });
        }
        
        // Use the existing aggregateJobListings function
        const result = await aggregateJobListings(query, country.toUpperCase(), '', Math.min(limit, 50));
        
        // Also trigger async storage
        if (result.scrapedJobs?.length > 0) {
            jobSearchService.storeJobs(result.scrapedJobs, 'real_time').catch(console.error);
        }
        
        // Add match scores if user is authenticated
        let jobs = result.scrapedJobs || [];
        if (req.user?.id) {
            const userSkills = req.user.skills || [];
            jobs = jobs.map(job => ({
                ...job,
                matchScore: jobSearchService.calculateMatchScore(userSkills, job.skills || job.tags || [], {
                    jobTitle: job.title
                })
            }));
        }
        
        res.json({
            success: true,
            query,
            country,
            timestamp: result.timestamp,
            jobs,
            directSearchUrls: result.directSearchUrls,
            sources: result.sources
        });
        
    } catch (error) {
        console.error('Aggregate jobs error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to aggregate jobs'
        });
    }
});

module.exports = router;
