/**
 * Security Audit Service
 * 
 * Provides:
 * - Security event logging to database
 * - Login attempt tracking
 * - Suspicious activity reporting
 * - Audit trail for compliance
 */

const { query, isConnected } = require('../config/db');
const { getClientIP, hashIP } = require('../middleware/guardrails');

// =============================================
// EVENT TYPES
// =============================================

const EVENTS = {
    // Authentication events
    LOGIN_SUCCESS: 'LOGIN_SUCCESS',
    LOGIN_FAILURE: 'LOGIN_FAILURE',
    LOGOUT: 'LOGOUT',
    REGISTER: 'REGISTER',
    PASSWORD_CHANGE: 'PASSWORD_CHANGE',
    PASSWORD_RESET_REQUEST: 'PASSWORD_RESET_REQUEST',
    TOKEN_REFRESH: 'TOKEN_REFRESH',
    
    // Authorization events
    ACCESS_DENIED: 'ACCESS_DENIED',
    PERMISSION_DENIED: 'PERMISSION_DENIED',
    
    // Security threats
    SQL_INJECTION_ATTEMPT: 'SQL_INJECTION_ATTEMPT',
    XSS_ATTEMPT: 'XSS_ATTEMPT',
    PROMPT_INJECTION_ATTEMPT: 'PROMPT_INJECTION_ATTEMPT',
    PATH_TRAVERSAL_ATTEMPT: 'PATH_TRAVERSAL_ATTEMPT',
    RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
    BRUTE_FORCE_DETECTED: 'BRUTE_FORCE_DETECTED',
    IP_BLOCKED: 'IP_BLOCKED',
    
    // Data events
    DATA_EXPORT: 'DATA_EXPORT',
    DATA_DELETE: 'DATA_DELETE',
    SENSITIVE_DATA_ACCESS: 'SENSITIVE_DATA_ACCESS',
    
    // API events
    API_KEY_CREATED: 'API_KEY_CREATED',
    API_KEY_REVOKED: 'API_KEY_REVOKED',
    
    // Admin events
    ADMIN_ACTION: 'ADMIN_ACTION',
    CONFIG_CHANGE: 'CONFIG_CHANGE'
};

// =============================================
// LOGGING FUNCTIONS
// =============================================

/**
 * Log a security event to the database
 */
async function logSecurityEvent(event) {
    if (!isConnected()) {
        // Log to console in demo mode
        console.log(`🔒 Security Event: ${event.eventType}`, {
            userId: event.userId,
            ip: hashIP(event.ipAddress || 'unknown'),
            endpoint: event.endpoint
        });
        return null;
    }

    try {
        const result = await query(
            `INSERT INTO security_audit_log 
             (event_type, user_id, ip_address, user_agent, endpoint, method, status_code, details)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING id`,
            [
                event.eventType,
                event.userId || null,
                event.ipAddress ? hashIP(event.ipAddress) : null,
                event.userAgent || null,
                event.endpoint || null,
                event.method || null,
                event.statusCode || null,
                JSON.stringify(event.details || {})
            ]
        );

        return result.rows[0]?.id;
    } catch (error) {
        console.error('Failed to log security event:', error.message);
        return null;
    }
}

/**
 * Log a login attempt
 */
async function logLoginAttempt(data) {
    if (!isConnected()) {
        console.log(`🔐 Login attempt: ${data.success ? 'SUCCESS' : 'FAILED'} for ${data.email}`);
        return;
    }

    try {
        await query(
            `INSERT INTO login_attempts (email, ip_address, user_agent, success, failure_reason)
             VALUES ($1, $2, $3, $4, $5)`,
            [
                data.email?.toLowerCase(),
                data.ipAddress ? hashIP(data.ipAddress) : null,
                data.userAgent || null,
                data.success,
                data.failureReason || null
            ]
        );

        // Also log to security audit
        await logSecurityEvent({
            eventType: data.success ? EVENTS.LOGIN_SUCCESS : EVENTS.LOGIN_FAILURE,
            userId: data.userId,
            ipAddress: data.ipAddress,
            userAgent: data.userAgent,
            details: {
                email: data.email,
                failureReason: data.failureReason
            }
        });
    } catch (error) {
        console.error('Failed to log login attempt:', error.message);
    }
}

/**
 * Log rate limit event
 */
async function logRateLimitEvent(ipAddress, endpoint) {
    if (!isConnected()) {
        console.log(`⚠️ Rate limit: ${endpoint} from ${hashIP(ipAddress)}`);
        return;
    }

    try {
        await query(
            `INSERT INTO rate_limit_events (ip_address, endpoint) VALUES ($1, $2)`,
            [hashIP(ipAddress), endpoint]
        );

        await logSecurityEvent({
            eventType: EVENTS.RATE_LIMIT_EXCEEDED,
            ipAddress,
            endpoint,
            details: { blocked: true }
        });
    } catch (error) {
        console.error('Failed to log rate limit event:', error.message);
    }
}

// =============================================
// QUERY FUNCTIONS
// =============================================

/**
 * Get recent security events
 */
async function getRecentEvents(options = {}) {
    if (!isConnected()) return [];

    const { limit = 100, eventType = null, userId = null } = options;

    try {
        let sql = `SELECT * FROM security_audit_log WHERE 1=1`;
        const params = [];
        let paramIndex = 1;

        if (eventType) {
            sql += ` AND event_type = $${paramIndex++}`;
            params.push(eventType);
        }

        if (userId) {
            sql += ` AND user_id = $${paramIndex++}`;
            params.push(userId);
        }

        sql += ` ORDER BY created_at DESC LIMIT $${paramIndex}`;
        params.push(limit);

        const result = await query(sql, params);
        return result.rows;
    } catch (error) {
        console.error('Failed to get security events:', error.message);
        return [];
    }
}

/**
 * Get failed login attempts for an email
 */
async function getFailedLoginAttempts(email, hours = 24) {
    if (!isConnected()) return 0;

    try {
        const result = await query(
            `SELECT COUNT(*) as count FROM login_attempts 
             WHERE email = $1 AND success = FALSE 
             AND created_at > NOW() - INTERVAL '${hours} hours'`,
            [email.toLowerCase()]
        );

        return parseInt(result.rows[0]?.count || 0);
    } catch (error) {
        console.error('Failed to get login attempts:', error.message);
        return 0;
    }
}

/**
 * Get blocked IPs count
 */
async function getRateLimitStats(hours = 24) {
    if (!isConnected()) return { count: 0, uniqueIPs: 0 };

    try {
        const result = await query(
            `SELECT 
                COUNT(*) as total,
                COUNT(DISTINCT ip_address) as unique_ips
             FROM rate_limit_events 
             WHERE blocked_at > NOW() - INTERVAL '${hours} hours'`
        );

        return {
            count: parseInt(result.rows[0]?.total || 0),
            uniqueIPs: parseInt(result.rows[0]?.unique_ips || 0)
        };
    } catch (error) {
        console.error('Failed to get rate limit stats:', error.message);
        return { count: 0, uniqueIPs: 0 };
    }
}

/**
 * Get security summary for dashboard
 */
async function getSecuritySummary(hours = 24) {
    if (!isConnected()) {
        return {
            loginAttempts: { success: 0, failed: 0 },
            threats: 0,
            rateLimits: 0,
            events: []
        };
    }

    try {
        // Login stats
        const loginStats = await query(
            `SELECT 
                SUM(CASE WHEN success THEN 1 ELSE 0 END) as successful,
                SUM(CASE WHEN NOT success THEN 1 ELSE 0 END) as failed
             FROM login_attempts 
             WHERE created_at > NOW() - INTERVAL '${hours} hours'`
        );

        // Threat events
        const threatEvents = await query(
            `SELECT COUNT(*) as count FROM security_audit_log 
             WHERE event_type IN ($1, $2, $3, $4, $5)
             AND created_at > NOW() - INTERVAL '${hours} hours'`,
            [
                EVENTS.SQL_INJECTION_ATTEMPT,
                EVENTS.XSS_ATTEMPT,
                EVENTS.PROMPT_INJECTION_ATTEMPT,
                EVENTS.BRUTE_FORCE_DETECTED,
                EVENTS.IP_BLOCKED
            ]
        );

        // Rate limit stats
        const rateLimits = await getRateLimitStats(hours);

        // Recent critical events
        const recentEvents = await query(
            `SELECT event_type, ip_address, endpoint, created_at 
             FROM security_audit_log 
             WHERE created_at > NOW() - INTERVAL '${hours} hours'
             ORDER BY created_at DESC LIMIT 10`
        );

        return {
            loginAttempts: {
                success: parseInt(loginStats.rows[0]?.successful || 0),
                failed: parseInt(loginStats.rows[0]?.failed || 0)
            },
            threats: parseInt(threatEvents.rows[0]?.count || 0),
            rateLimits: rateLimits.count,
            events: recentEvents.rows
        };
    } catch (error) {
        console.error('Failed to get security summary:', error.message);
        return {
            loginAttempts: { success: 0, failed: 0 },
            threats: 0,
            rateLimits: 0,
            events: []
        };
    }
}

/**
 * Clean old audit logs (retention policy)
 */
async function cleanOldLogs(retentionDays = 90) {
    if (!isConnected()) return 0;

    try {
        // Keep security audit logs for 90 days
        const auditResult = await query(
            `DELETE FROM security_audit_log 
             WHERE created_at < NOW() - INTERVAL '${retentionDays} days'`
        );

        // Keep login attempts for 30 days
        const loginResult = await query(
            `DELETE FROM login_attempts 
             WHERE created_at < NOW() - INTERVAL '30 days'`
        );

        // Keep rate limit events for 7 days
        const rateResult = await query(
            `DELETE FROM rate_limit_events 
             WHERE blocked_at < NOW() - INTERVAL '7 days'`
        );

        const totalDeleted = 
            (auditResult.rowCount || 0) + 
            (loginResult.rowCount || 0) + 
            (rateResult.rowCount || 0);

        if (totalDeleted > 0) {
            console.log(`🧹 Cleaned ${totalDeleted} old security logs`);
        }

        return totalDeleted;
    } catch (error) {
        console.error('Failed to clean old logs:', error.message);
        return 0;
    }
}

// =============================================
// MIDDLEWARE HELPER
// =============================================

/**
 * Express middleware to log requests
 */
function auditMiddleware(options = {}) {
    const { logAllRequests = false, sensitiveEndpoints = [] } = options;

    return async (req, res, next) => {
        const startTime = Date.now();
        const ip = getClientIP(req);

        // Log only on response finish
        res.on('finish', async () => {
            const duration = Date.now() - startTime;
            const shouldLog = logAllRequests || 
                              sensitiveEndpoints.some(e => req.path.includes(e)) ||
                              res.statusCode >= 400;

            if (shouldLog) {
                await logSecurityEvent({
                    eventType: res.statusCode >= 400 ? EVENTS.ACCESS_DENIED : 'API_REQUEST',
                    userId: req.user?.id,
                    ipAddress: ip,
                    userAgent: req.headers['user-agent'],
                    endpoint: req.path,
                    method: req.method,
                    statusCode: res.statusCode,
                    details: {
                        duration,
                        query: Object.keys(req.query).length > 0 ? 'present' : 'none'
                    }
                });
            }
        });

        next();
    };
}

// =============================================
// EXPORTS
// =============================================

module.exports = {
    EVENTS,
    logSecurityEvent,
    logLoginAttempt,
    logRateLimitEvent,
    getRecentEvents,
    getFailedLoginAttempts,
    getRateLimitStats,
    getSecuritySummary,
    cleanOldLogs,
    auditMiddleware
};
