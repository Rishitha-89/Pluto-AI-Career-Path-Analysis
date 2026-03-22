/**
 * Job Scheduler Service
 * 
 * Handles scheduled job scraping with three tiers:
 * - Priority roles (popular): Every 1-2 hours
 * - Standard roles: Every 4-6 hours
 * - User-triggered refresh: On-demand
 * 
 * Also handles:
 * - Job alert email notifications
 * - Expired job cleanup
 * - Scrape history logging
 */

const cron = require('node-cron');
const { query, isConnected } = require('../config/db');
const jobSearchService = require('./jobSearchService');
const resendService = require('./resendService');
const { v4: uuidv4 } = require('uuid');

// Scheduler state
let schedulerRunning = false;
const scheduledTasks = new Map();

// Priority roles (scraped every 1-2 hours)
const PRIORITY_ROLES = [
    'software engineer',
    'full stack developer',
    'data scientist',
    'machine learning engineer',
    'devops engineer',
    'frontend developer',
    'react developer',
    'python developer',
    'backend developer',
    'cloud engineer'
];

// Standard roles (scraped every 4-6 hours)
const STANDARD_ROLES = [
    'product manager',
    'data engineer',
    'mobile developer',
    'ios developer',
    'android developer',
    'security engineer',
    'qa engineer',
    'ui ux designer',
    'java developer',
    'node.js developer',
    'golang developer',
    'rust developer',
    'ai engineer',
    'blockchain developer',
    'site reliability engineer'
];

// Countries to scrape
const PRIORITY_COUNTRIES = ['US', 'IN', 'UK', 'REMOTE'];
const STANDARD_COUNTRIES = ['CA', 'AU', 'DE', 'SG', 'NL'];

// ============================================================================
// SCHEDULED SCRAPING
// ============================================================================

/**
 * Initialize the job scheduler
 */
function initializeScheduler() {
    if (schedulerRunning) {
        console.log('⚠️ Job scheduler already running');
        return;
    }
    
    console.log('🚀 Initializing job scheduler...');
    
    // Priority scraping: Every 2 hours at minute 15
    const priorityTask = cron.schedule('15 */2 * * *', async () => {
        console.log('⏰ Running priority job scraping...');
        await runPriorityScraping();
    }, {
        scheduled: true,
        timezone: 'UTC'
    });
    scheduledTasks.set('priority', priorityTask);
    
    // Standard scraping: Every 6 hours at minute 45
    const standardTask = cron.schedule('45 */6 * * *', async () => {
        console.log('⏰ Running standard job scraping...');
        await runStandardScraping();
    }, {
        scheduled: true,
        timezone: 'UTC'
    });
    scheduledTasks.set('standard', standardTask);
    
    // Job alerts: Every hour at minute 0
    const alertsTask = cron.schedule('0 * * * *', async () => {
        console.log('⏰ Processing job alerts...');
        await processJobAlerts();
    }, {
        scheduled: true,
        timezone: 'UTC'
    });
    scheduledTasks.set('alerts', alertsTask);
    
    // Daily digest: Every day at 9 AM UTC
    const digestTask = cron.schedule('0 9 * * *', async () => {
        console.log('⏰ Sending daily job digests...');
        await sendDailyDigests();
    }, {
        scheduled: true,
        timezone: 'UTC'
    });
    scheduledTasks.set('dailyDigest', digestTask);
    
    // Weekly summary: Every Monday at 9 AM UTC
    const weeklyTask = cron.schedule('0 9 * * 1', async () => {
        console.log('⏰ Sending weekly job summaries...');
        await sendWeeklySummaries();
    }, {
        scheduled: true,
        timezone: 'UTC'
    });
    scheduledTasks.set('weeklySummary', weeklyTask);
    
    // Cleanup: Every day at 3 AM UTC
    const cleanupTask = cron.schedule('0 3 * * *', async () => {
        console.log('⏰ Running job cleanup...');
        await cleanupExpiredJobs();
    }, {
        scheduled: true,
        timezone: 'UTC'
    });
    scheduledTasks.set('cleanup', cleanupTask);
    
    schedulerRunning = true;
    console.log('✅ Job scheduler initialized with 6 scheduled tasks');
}

/**
 * Stop the scheduler
 */
function stopScheduler() {
    console.log('🛑 Stopping job scheduler...');
    
    for (const [name, task] of scheduledTasks) {
        task.stop();
        console.log(`   Stopped: ${name}`);
    }
    
    scheduledTasks.clear();
    schedulerRunning = false;
    console.log('✅ Job scheduler stopped');
}

/**
 * Run priority role scraping
 */
async function runPriorityScraping() {
    const startTime = Date.now();
    let totalJobs = 0;
    let totalNew = 0;
    
    for (const role of PRIORITY_ROLES) {
        for (const country of PRIORITY_COUNTRIES) {
            try {
                const result = await jobSearchService.aggregateFromAllSources(role, {
                    country,
                    storeResults: true
                });
                
                totalJobs += result.jobs.length;
                totalNew += result.stored || 0;
                
                // Log to scrape history
                await logScrapeHistory({
                    source: 'priority_scheduler',
                    roleQuery: role,
                    country,
                    jobsFound: result.jobs.length,
                    jobsNew: result.stored || 0,
                    jobsUpdated: result.updated || 0,
                    durationMs: result.duration,
                    status: 'completed'
                });
                
                // Small delay between queries to avoid rate limits
                await sleep(2000);
                
            } catch (error) {
                console.error(`Priority scraping failed for ${role} in ${country}:`, error.message);
                await logScrapeHistory({
                    source: 'priority_scheduler',
                    roleQuery: role,
                    country,
                    status: 'failed',
                    errorMessage: error.message
                });
            }
        }
    }
    
    const duration = Date.now() - startTime;
    console.log(`✅ Priority scraping complete: ${totalJobs} jobs (${totalNew} new) in ${Math.round(duration / 1000)}s`);
}

/**
 * Run standard role scraping
 */
async function runStandardScraping() {
    const startTime = Date.now();
    let totalJobs = 0;
    let totalNew = 0;
    
    // Standard roles in priority countries
    for (const role of STANDARD_ROLES) {
        for (const country of PRIORITY_COUNTRIES) {
            try {
                const result = await jobSearchService.aggregateFromAllSources(role, {
                    country,
                    storeResults: true
                });
                
                totalJobs += result.jobs.length;
                totalNew += result.stored || 0;
                
                await logScrapeHistory({
                    source: 'standard_scheduler',
                    roleQuery: role,
                    country,
                    jobsFound: result.jobs.length,
                    jobsNew: result.stored || 0,
                    jobsUpdated: result.updated || 0,
                    durationMs: result.duration,
                    status: 'completed'
                });
                
                await sleep(3000);
                
            } catch (error) {
                console.error(`Standard scraping failed for ${role} in ${country}:`, error.message);
            }
        }
    }
    
    // Priority roles in standard countries
    for (const role of PRIORITY_ROLES.slice(0, 5)) {
        for (const country of STANDARD_COUNTRIES) {
            try {
                const result = await jobSearchService.aggregateFromAllSources(role, {
                    country,
                    storeResults: true
                });
                
                totalJobs += result.jobs.length;
                totalNew += result.stored || 0;
                
                await sleep(3000);
                
            } catch (error) {
                console.error(`Standard scraping failed for ${role} in ${country}:`, error.message);
            }
        }
    }
    
    const duration = Date.now() - startTime;
    console.log(`✅ Standard scraping complete: ${totalJobs} jobs (${totalNew} new) in ${Math.round(duration / 1000)}s`);
}

/**
 * User-triggered refresh for a specific query
 */
async function triggerRefresh(roleQuery, options = {}) {
    const { country = 'US', userId = null } = options;
    
    console.log(`🔄 User-triggered refresh for: "${roleQuery}" in ${country}`);
    
    try {
        const result = await jobSearchService.aggregateFromAllSources(roleQuery, {
            country,
            storeResults: true
        });
        
        await logScrapeHistory({
            source: 'user_triggered',
            roleQuery,
            country,
            jobsFound: result.jobs.length,
            jobsNew: result.stored || 0,
            jobsUpdated: result.updated || 0,
            durationMs: result.duration,
            status: 'completed'
        });
        
        return {
            success: true,
            jobsFound: result.jobs.length,
            jobsNew: result.stored || 0,
            duration: result.duration
        };
        
    } catch (error) {
        console.error('User-triggered refresh failed:', error.message);
        return {
            success: false,
            error: error.message
        };
    }
}

// ============================================================================
// JOB ALERTS & NOTIFICATIONS
// ============================================================================

/**
 * Process all active job alerts
 */
async function processJobAlerts() {
    if (!isConnected()) return;
    
    try {
        // Get all active alerts
        const alertsResult = await query(`
            SELECT ja.*, u.email, u.name, u.skills, u.notification_settings
            FROM job_alerts ja
            JOIN users u ON ja.user_id = u.id
            WHERE ja.is_active = TRUE
        `);
        
        for (const alert of alertsResult.rows) {
            await processAlert(alert);
        }
        
        console.log(`✅ Processed ${alertsResult.rows.length} job alerts`);
        
    } catch (error) {
        console.error('Process job alerts error:', error.message);
    }
}

/**
 * Process a single job alert
 */
async function processAlert(alert) {
    try {
        const filters = typeof alert.filters === 'string' 
            ? JSON.parse(alert.filters) 
            : (alert.filters || {});
        
        const notificationSettings = typeof alert.notification_settings === 'string'
            ? JSON.parse(alert.notification_settings)
            : (alert.notification_settings || {});
        
        // Check if we should send based on frequency
        if (alert.last_sent_at) {
            const lastSent = new Date(alert.last_sent_at);
            const now = new Date();
            const hoursSinceLastSent = (now - lastSent) / (1000 * 60 * 60);
            
            const frequencyHours = {
                'instant': 0,
                'hourly': 1,
                'daily': 24,
                'weekly': 168
            };
            
            if (hoursSinceLastSent < (frequencyHours[alert.frequency] || 24)) {
                return; // Too soon to send
            }
        }
        
        // Search for matching jobs since last alert
        // Use search_query (the alert name) or role_query for the search
        const searchQuery = alert.search_query || alert.role_query || alert.name;
        console.log(`🔔 Processing alert: "${searchQuery}" for ${alert.email}`);
        
        const searchResult = await jobSearchService.searchJobs({
            query: searchQuery,
            ...filters,
            postedWithin: 1 // Last 24 hours
        }, { page: 1, limit: 10 });
        
        if (searchResult.jobs.length === 0) return;
        
        // Calculate match scores if user has skills
        const userSkills = alert.skills || [];
        const jobsWithScores = searchResult.jobs.map(job => ({
            ...job,
            matchScore: jobSearchService.calculateMatchScore(userSkills, job.skills, {
                jobTitle: job.title
            })
        }));
        
        // Filter jobs that STRICTLY match the role query
        const roleQueryLower = searchQuery.toLowerCase();
        const strictMatchJobs = jobsWithScores.filter(job => {
            const titleLower = (job.title || '').toLowerCase();
            // Job title must contain the key terms from the role query
            const queryTerms = roleQueryLower.split(/\s+/).filter(t => t.length > 2);
            const matchCount = queryTerms.filter(term => titleLower.includes(term)).length;
            // At least 50% of terms must match OR exact phrase match
            return titleLower.includes(roleQueryLower) || matchCount >= Math.ceil(queryTerms.length / 2);
        });
        
        // Filter for high matches
        const highMatchJobs = strictMatchJobs.filter(j => j.matchScore >= 70);
        
        console.log(`   Found ${searchResult.jobs.length} total, ${strictMatchJobs.length} strict matches, ${highMatchJobs.length} high quality`);
        
        // Send notification for matches (use resendService with Pluto branding)
        if (highMatchJobs.length > 0) {
            await resendService.sendJobMatchEmail(
                { email: alert.email, name: alert.name },
                highMatchJobs,
                { matchThreshold: 70, alertName: searchQuery }
            );
        }
        
        // Update last sent time
        await query(
            `UPDATE job_alerts SET last_sent_at = NOW() WHERE id = $1`,
            [alert.id]
        );
        
    } catch (error) {
        console.error(`Error processing alert ${alert.id}:`, error.message);
    }
}

/**
 * Send daily job digests
 */
async function sendDailyDigests() {
    if (!isConnected()) return;
    
    try {
        // Get users with daily digest enabled
        const usersResult = await query(`
            SELECT id, email, name, skills, job_preferences, notification_settings
            FROM users
            WHERE notification_settings->>'email_daily_digest' = 'true'
        `);
        
        for (const user of usersResult.rows) {
            try {
                const recommendations = await jobSearchService.getRecommendedJobs(user.id, {
                    limit: 10,
                    minMatchScore: 50
                });
                
                if (recommendations.jobs.length > 0) {
                    await emailService.sendJobDigestEmail(
                        { email: user.email, name: user.name },
                        recommendations.jobs,
                        { type: 'daily' }
                    );
                }
            } catch (error) {
                console.error(`Failed to send daily digest to ${user.email}:`, error.message);
            }
        }
        
        console.log(`✅ Sent daily digests to ${usersResult.rows.length} users`);
        
    } catch (error) {
        console.error('Send daily digests error:', error.message);
    }
}

/**
 * Send weekly job summaries
 */
async function sendWeeklySummaries() {
    if (!isConnected()) return;
    
    try {
        // Get users with weekly summary enabled
        const usersResult = await query(`
            SELECT id, email, name, skills, job_preferences, notification_settings
            FROM users
            WHERE notification_settings->>'email_weekly_summary' = 'true'
        `);
        
        // Get weekly stats
        const stats = await jobSearchService.getJobStats();
        const trending = await jobSearchService.getTrendingRoles();
        
        for (const user of usersResult.rows) {
            try {
                // Get user's saved jobs count
                const savedResult = await query(
                    `SELECT COUNT(*) FROM saved_jobs WHERE user_id = $1`,
                    [user.id]
                );
                
                await emailService.sendWeeklyJobSummaryEmail(
                    { email: user.email, name: user.name },
                    {
                        totalNewJobs: stats.activeJobs,
                        trendingRoles: trending.slice(0, 5),
                        savedJobsCount: parseInt(savedResult.rows[0].count, 10)
                    }
                );
            } catch (error) {
                console.error(`Failed to send weekly summary to ${user.email}:`, error.message);
            }
        }
        
        console.log(`✅ Sent weekly summaries to ${usersResult.rows.length} users`);
        
    } catch (error) {
        console.error('Send weekly summaries error:', error.message);
    }
}

// ============================================================================
// CLEANUP & MAINTENANCE
// ============================================================================

/**
 * Clean up expired jobs
 */
async function cleanupExpiredJobs() {
    if (!isConnected()) return;
    
    try {
        // Mark jobs as inactive if they're older than 30 days
        const result = await query(`
            UPDATE job_listings
            SET is_active = FALSE
            WHERE is_active = TRUE
            AND (
                expires_at < NOW()
                OR (posted_date IS NOT NULL AND posted_date < NOW() - INTERVAL '30 days')
                OR (scraped_at < NOW() - INTERVAL '45 days')
            )
        `);
        
        console.log(`✅ Marked ${result.rowCount} expired jobs as inactive`);
        
        // Delete very old inactive jobs (> 90 days)
        const deleteResult = await query(`
            DELETE FROM job_listings
            WHERE is_active = FALSE
            AND scraped_at < NOW() - INTERVAL '90 days'
        `);
        
        console.log(`✅ Deleted ${deleteResult.rowCount} old inactive jobs`);
        
        // Clean up old scrape history (> 30 days)
        await query(`
            DELETE FROM scrape_history
            WHERE created_at < NOW() - INTERVAL '30 days'
        `);
        
    } catch (error) {
        console.error('Cleanup expired jobs error:', error.message);
    }
}

/**
 * Log scrape history
 */
async function logScrapeHistory(data) {
    if (!isConnected()) return;
    
    try {
        await query(`
            INSERT INTO scrape_history (id, source, role_query, country, jobs_found, jobs_new, jobs_updated, duration_ms, status, error_message, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
        `, [
            uuidv4(),
            data.source,
            data.roleQuery,
            data.country,
            data.jobsFound || 0,
            data.jobsNew || 0,
            data.jobsUpdated || 0,
            data.durationMs,
            data.status || 'completed',
            data.errorMessage
        ]);
    } catch (error) {
        console.error('Log scrape history error:', error.message);
    }
}

/**
 * Get scrape history
 */
async function getScrapeHistory(options = {}) {
    if (!isConnected()) return [];
    
    const { limit = 50, source = null } = options;
    
    try {
        const conditions = source ? 'WHERE source = $1' : '';
        const params = source ? [source, limit] : [limit];
        
        const result = await query(`
            SELECT * FROM scrape_history
            ${conditions}
            ORDER BY created_at DESC
            LIMIT $${source ? '2' : '1'}
        `, params);
        
        return result.rows;
    } catch (error) {
        console.error('Get scrape history error:', error.message);
        return [];
    }
}

// ============================================================================
// UTILITIES
// ============================================================================

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function isSchedulerRunning() {
    return schedulerRunning;
}

function getSchedulerStatus() {
    return {
        running: schedulerRunning,
        tasks: Array.from(scheduledTasks.keys()),
        priorityRoles: PRIORITY_ROLES,
        standardRoles: STANDARD_ROLES,
        priorityCountries: PRIORITY_COUNTRIES,
        standardCountries: STANDARD_COUNTRIES
    };
}

// ============================================================================
// EXPORTS
// ============================================================================

module.exports = {
    initializeScheduler,
    stopScheduler,
    triggerRefresh,
    processJobAlerts,
    sendDailyDigests,
    sendWeeklySummaries,
    cleanupExpiredJobs,
    getScrapeHistory,
    isSchedulerRunning,
    getSchedulerStatus,
    PRIORITY_ROLES,
    STANDARD_ROLES
};
