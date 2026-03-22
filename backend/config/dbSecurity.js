/**
 * Database Security Layer
 * 
 * Provides:
 * - Parameterized query enforcement
 * - Query logging and auditing
 * - Connection health monitoring
 * - Automatic retry with exponential backoff
 * - Query timeout protection
 * - Sensitive data masking
 * - Transaction helpers
 */

const { getPool, query: baseQuery, getClient, isConnected } = require('./db');

// =============================================
// CONFIGURATION
// =============================================

const QUERY_TIMEOUT = 30000; // 30 seconds
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

// Query audit log (in-memory, use proper logging in production)
const queryAuditLog = [];
const MAX_AUDIT_LOG_SIZE = 1000;

// Sensitive field patterns to mask in logs
const SENSITIVE_FIELDS = [
    /password/i,
    /token/i,
    /secret/i,
    /key/i,
    /auth/i,
    /credential/i,
    /ssn/i,
    /credit.?card/i
];

// =============================================
// QUERY VALIDATION
// =============================================

/**
 * Validate that a query uses parameterized inputs
 * Rejects queries with string interpolation patterns
 */
function validateQuery(sql, params) {
    // Check for suspicious patterns that indicate string interpolation
    const suspiciousPatterns = [
        /'\s*\+\s*\w+/,          // String concatenation: ' + var
        /\$\{[^}]+\}/,          // Template literals: ${var}
        /'\s*\|\|\s*\w+/,       // SQL concatenation: ' || var
        /CONCAT\s*\([^)]*\)/i   // CONCAT without proper params
    ];

    for (const pattern of suspiciousPatterns) {
        if (pattern.test(sql)) {
            console.error('🔴 Unsafe query detected:', sql.slice(0, 100));
            throw new Error('Query validation failed: Possible SQL injection vulnerability');
        }
    }

    // Check that number of placeholders matches params
    const placeholderCount = (sql.match(/\$\d+/g) || []).length;
    const paramCount = Array.isArray(params) ? params.length : 0;

    // Allow queries without params (SELECT * FROM table)
    if (placeholderCount > 0 && placeholderCount !== paramCount) {
        console.warn(`⚠️ Parameter count mismatch: ${placeholderCount} placeholders, ${paramCount} params`);
    }

    return true;
}

/**
 * Mask sensitive data in query parameters for logging
 */
function maskSensitiveData(params) {
    if (!Array.isArray(params)) return params;

    return params.map((param, index) => {
        if (typeof param === 'string') {
            // Check if this looks like sensitive data
            if (param.length > 20 && /^[A-Za-z0-9+/=]+$/.test(param)) {
                return '[MASKED_TOKEN]';
            }
            if (/^\$2[ayb]\$/.test(param)) {
                return '[MASKED_HASH]';
            }
        }
        return param;
    });
}

/**
 * Check if query accesses sensitive fields
 */
function containsSensitiveFields(sql) {
    const sqlLower = sql.toLowerCase();
    return SENSITIVE_FIELDS.some(pattern => pattern.test(sqlLower));
}

// =============================================
// SECURE QUERY EXECUTION
// =============================================

/**
 * Execute a secure parameterized query with validation and timeout
 */
async function secureQuery(sql, params = [], options = {}) {
    const {
        timeout = QUERY_TIMEOUT,
        retries = MAX_RETRIES,
        userId = null,
        audit = true
    } = options;

    // Validate the query
    validateQuery(sql, params);

    const startTime = Date.now();
    let lastError;

    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            const pool = getPool();
            if (!pool) {
                throw new Error('Database not connected');
            }

            // Create a client for this query
            const client = await pool.connect();

            try {
                // Set statement timeout
                await client.query(`SET statement_timeout = ${timeout}`);

                // Execute the query
                const result = await client.query(sql, params);

                const duration = Date.now() - startTime;

                // Audit log
                if (audit) {
                    logQuery({
                        sql: sql.slice(0, 500),
                        params: maskSensitiveData(params),
                        duration,
                        rowCount: result.rowCount,
                        userId,
                        success: true,
                        attempt
                    });
                }

                // Warn on slow queries
                if (duration > 5000) {
                    console.warn(`🐢 Slow query (${duration}ms):`, sql.slice(0, 100));
                }

                return result;

            } finally {
                client.release();
            }

        } catch (error) {
            lastError = error;
            const duration = Date.now() - startTime;

            // Log failed query attempt
            logQuery({
                sql: sql.slice(0, 500),
                params: maskSensitiveData(params),
                duration,
                error: error.message,
                userId,
                success: false,
                attempt
            });

            // Don't retry on validation errors or syntax errors
            if (error.code === '42601' || // Syntax error
                error.code === '42P01' || // Undefined table
                error.code === '23505' || // Unique violation
                error.code === '23503') { // Foreign key violation
                throw error;
            }

            // Retry with exponential backoff
            if (attempt < retries) {
                const delay = RETRY_DELAY * Math.pow(2, attempt - 1);
                console.warn(`⚠️ Query failed, retrying in ${delay}ms (attempt ${attempt}/${retries})`);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }

    throw lastError;
}

/**
 * Log query for auditing
 */
function logQuery(entry) {
    const logEntry = {
        ...entry,
        timestamp: new Date().toISOString()
    };

    queryAuditLog.push(logEntry);

    // Keep log size bounded
    if (queryAuditLog.length > MAX_AUDIT_LOG_SIZE) {
        queryAuditLog.shift();
    }

    // Log slow or failed queries
    if (!entry.success || entry.duration > 5000) {
        console.log('📝 Query audit:', {
            sql: entry.sql.slice(0, 100),
            duration: entry.duration,
            success: entry.success,
            error: entry.error
        });
    }
}

// =============================================
// TRANSACTION HELPERS
// =============================================

/**
 * Execute multiple queries in a transaction
 */
async function withTransaction(callback, options = {}) {
    const { userId = null, audit = true } = options;

    const pool = getPool();
    if (!pool) {
        throw new Error('Database not connected');
    }

    const client = await pool.connect();
    const startTime = Date.now();

    try {
        await client.query('BEGIN');

        // Create a secure query function bound to this client
        const txQuery = async (sql, params = []) => {
            validateQuery(sql, params);
            return client.query(sql, params);
        };

        const result = await callback(txQuery);

        await client.query('COMMIT');

        if (audit) {
            logQuery({
                sql: 'TRANSACTION (committed)',
                duration: Date.now() - startTime,
                userId,
                success: true
            });
        }

        return result;

    } catch (error) {
        await client.query('ROLLBACK');

        if (audit) {
            logQuery({
                sql: 'TRANSACTION (rolled back)',
                duration: Date.now() - startTime,
                error: error.message,
                userId,
                success: false
            });
        }

        throw error;

    } finally {
        client.release();
    }
}

/**
 * Execute an upsert (INSERT ... ON CONFLICT)
 */
async function secureUpsert(table, data, conflictKeys, options = {}) {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const placeholders = keys.map((_, i) => `$${i + 1}`);

    const updateSet = keys
        .filter(k => !conflictKeys.includes(k))
        .map((k, i) => `${k} = EXCLUDED.${k}`)
        .join(', ');

    const sql = `
        INSERT INTO ${table} (${keys.join(', ')})
        VALUES (${placeholders.join(', ')})
        ON CONFLICT (${conflictKeys.join(', ')})
        DO UPDATE SET ${updateSet}
        RETURNING *
    `;

    return secureQuery(sql, values, options);
}

// =============================================
// HEALTH & MONITORING
// =============================================

/**
 * Check database health
 */
async function checkDatabaseHealth() {
    const startTime = Date.now();

    try {
        const pool = getPool();
        if (!pool) {
            return {
                healthy: false,
                error: 'Pool not initialized',
                latency: null
            };
        }

        const result = await pool.query('SELECT 1 as health_check');
        const latency = Date.now() - startTime;

        return {
            healthy: true,
            latency,
            poolSize: pool.totalCount,
            idleConnections: pool.idleCount,
            waitingClients: pool.waitingCount
        };

    } catch (error) {
        return {
            healthy: false,
            error: error.message,
            latency: Date.now() - startTime
        };
    }
}

/**
 * Get query statistics
 */
function getQueryStats() {
    const recent = queryAuditLog.slice(-100);

    const stats = {
        totalQueries: queryAuditLog.length,
        recentQueries: recent.length,
        successRate: recent.length > 0 
            ? (recent.filter(q => q.success).length / recent.length * 100).toFixed(1) + '%'
            : 'N/A',
        avgDuration: recent.length > 0
            ? Math.round(recent.reduce((sum, q) => sum + (q.duration || 0), 0) / recent.length)
            : 0,
        slowQueries: recent.filter(q => q.duration > 5000).length,
        failedQueries: recent.filter(q => !q.success).length
    };

    return stats;
}

/**
 * Clear audit log
 */
function clearAuditLog() {
    queryAuditLog.length = 0;
    console.log('🧹 Query audit log cleared');
}

// =============================================
// DATA SANITIZATION HELPERS
// =============================================

/**
 * Sanitize data before inserting into database
 */
function sanitizeForDB(data) {
    if (data === null || data === undefined) return null;

    if (typeof data === 'string') {
        // Remove null bytes
        return data.replace(/\0/g, '');
    }

    if (Array.isArray(data)) {
        return data.map(sanitizeForDB);
    }

    if (typeof data === 'object') {
        const sanitized = {};
        for (const [key, value] of Object.entries(data)) {
            // Skip potentially dangerous keys
            if (key.startsWith('$') || key.includes('.')) continue;
            sanitized[key] = sanitizeForDB(value);
        }
        return sanitized;
    }

    return data;
}

/**
 * Build a safe WHERE clause from filters
 */
function buildWhereClause(filters, startIndex = 1) {
    const conditions = [];
    const params = [];
    let paramIndex = startIndex;

    for (const [key, value] of Object.entries(filters)) {
        // Validate key is alphanumeric with underscores only
        if (!/^[a-z_][a-z0-9_]*$/i.test(key)) {
            console.warn(`⚠️ Invalid filter key rejected: ${key}`);
            continue;
        }

        if (value === null) {
            conditions.push(`${key} IS NULL`);
        } else if (Array.isArray(value)) {
            const placeholders = value.map((_, i) => `$${paramIndex + i}`);
            conditions.push(`${key} = ANY(ARRAY[${placeholders.join(',')}])`);
            params.push(...value);
            paramIndex += value.length;
        } else {
            conditions.push(`${key} = $${paramIndex}`);
            params.push(value);
            paramIndex++;
        }
    }

    return {
        clause: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
        params,
        nextIndex: paramIndex
    };
}

// =============================================
// EXPORTS
// =============================================

module.exports = {
    // Core functions
    secureQuery,
    withTransaction,
    secureUpsert,
    validateQuery,

    // Health & monitoring
    checkDatabaseHealth,
    getQueryStats,
    clearAuditLog,

    // Utilities
    sanitizeForDB,
    buildWhereClause,
    maskSensitiveData,
    containsSensitiveFields,

    // Re-export base functions
    isConnected,
    getClient,
    getPool,

    // Constants
    QUERY_TIMEOUT,
    MAX_RETRIES
};
