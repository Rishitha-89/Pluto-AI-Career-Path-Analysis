/**
 * AI Career Advisor - Security Guardrails
 * 
 * Comprehensive security layer providing:
 * - Advanced rate limiting per endpoint
 * - Brute force protection
 * - SQL injection detection
 * - XSS prevention
 * - Content security
 * - Request size limits
 * - Suspicious activity detection
 * - IP-based blocking
 * - Token abuse prevention
 */

const crypto = require('crypto');

// =============================================
// IN-MEMORY STORES (Use Redis in production)
// =============================================

// IP-based request tracking
const ipRequestLog = new Map();
const IP_LOG_TTL = 900000; // 15 minutes

// Brute force protection
const loginAttempts = new Map();
const LOCKOUT_THRESHOLD = 5;
const LOCKOUT_DURATION = 900000; // 15 minutes

// Suspicious activity tracking
const suspiciousIPs = new Map();
const SUSPICIOUS_THRESHOLD = 10;

// Token abuse tracking
const tokenUsage = new Map();
const TOKEN_RATE_LIMIT = 100; // requests per minute

// Blocked IPs (temporary)
const blockedIPs = new Set();

// =============================================
// CLEANUP INTERVAL
// =============================================

setInterval(() => {
    const now = Date.now();
    
    // Clean IP request logs
    for (const [ip, data] of ipRequestLog.entries()) {
        if (now - data.timestamp > IP_LOG_TTL) {
            ipRequestLog.delete(ip);
        }
    }
    
    // Clean login attempts
    for (const [ip, data] of loginAttempts.entries()) {
        if (now - data.firstAttempt > LOCKOUT_DURATION) {
            loginAttempts.delete(ip);
        }
    }
    
    // Clean suspicious IPs after 1 hour
    for (const [ip, timestamp] of suspiciousIPs.entries()) {
        if (now - timestamp > 3600000) {
            suspiciousIPs.delete(ip);
        }
    }
    
    // Clean token usage every minute
    for (const [token, data] of tokenUsage.entries()) {
        if (now - data.windowStart > 60000) {
            tokenUsage.delete(token);
        }
    }
}, 60000);

// =============================================
// SQL INJECTION DETECTION
// =============================================

const SQL_INJECTION_PATTERNS = [
    /(\%27)|(\')|(\-\-)|(\%23)|(#)/i,
    /\b(ALTER|CREATE|DELETE|DROP|EXEC|EXECUTE|INSERT|MERGE|SELECT|UPDATE|UNION)\b/i,
    /\b(CONCAT|CHAR|CHR|SUBSTRING|ASCII|HEX)\s*\(/i,
    /(\%00)/,
    /\b(OR|AND)\b\s*\d+\s*=\s*\d+/i,
    /\b(OR|AND)\b\s*['"]?\w+['"]?\s*=\s*['"]?\w+['"]?/i,
    /;\s*(DROP|DELETE|UPDATE|INSERT)/i,
    /SLEEP\s*\(\s*\d+\s*\)/i,
    /BENCHMARK\s*\(/i,
    /LOAD_FILE\s*\(/i,
    /INTO\s+(OUTFILE|DUMPFILE)/i,
    /@@\w+/,
    /INFORMATION_SCHEMA/i
];

function detectSQLInjection(value) {
    if (typeof value !== 'string') return false;
    return SQL_INJECTION_PATTERNS.some(pattern => pattern.test(value));
}

function scanForSQLInjection(obj, path = '') {
    const threats = [];
    
    if (typeof obj === 'string') {
        if (detectSQLInjection(obj)) {
            threats.push({ path: path || 'value', pattern: 'SQL injection attempt' });
        }
    } else if (Array.isArray(obj)) {
        obj.forEach((item, i) => {
            threats.push(...scanForSQLInjection(item, `${path}[${i}]`));
        });
    } else if (typeof obj === 'object' && obj !== null) {
        for (const [key, value] of Object.entries(obj)) {
            threats.push(...scanForSQLInjection(value, path ? `${path}.${key}` : key));
        }
    }
    
    return threats;
}

// =============================================
// XSS DETECTION
// =============================================

const XSS_PATTERNS = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /<\s*img[^>]+onerror/gi,
    /<\s*svg[^>]+onload/gi,
    /expression\s*\(/gi,
    /url\s*\(\s*['"]?javascript/gi,
    /<\s*embed/gi,
    /<\s*object/gi,
    /<\s*applet/gi,
    /document\.(cookie|write|location)/gi,
    /window\.(location|open)/gi,
    /eval\s*\(/gi,
    /innerHTML/gi
];

function detectXSS(value) {
    if (typeof value !== 'string') return false;
    return XSS_PATTERNS.some(pattern => pattern.test(value));
}

function scanForXSS(obj, path = '') {
    const threats = [];
    
    if (typeof obj === 'string') {
        if (detectXSS(obj)) {
            threats.push({ path: path || 'value', pattern: 'XSS attempt' });
        }
    } else if (Array.isArray(obj)) {
        obj.forEach((item, i) => {
            threats.push(...scanForXSS(item, `${path}[${i}]`));
        });
    } else if (typeof obj === 'object' && obj !== null) {
        for (const [key, value] of Object.entries(obj)) {
            threats.push(...scanForXSS(value, path ? `${path}.${key}` : key));
        }
    }
    
    return threats;
}

// =============================================
// PATH TRAVERSAL DETECTION
// =============================================

const PATH_TRAVERSAL_PATTERNS = [
    /\.\.\//g,
    /\.\.%2f/gi,
    /\.\.%5c/gi,
    /\.\.\\/g,
    /%2e%2e/gi,
    /etc\/passwd/gi,
    /etc\/shadow/gi,
    /proc\/self/gi,
    /\/dev\/null/gi
];

function detectPathTraversal(value) {
    if (typeof value !== 'string') return false;
    return PATH_TRAVERSAL_PATTERNS.some(pattern => pattern.test(value));
}

// =============================================
// PROMPT INJECTION DETECTION (Enhanced)
// =============================================

const PROMPT_INJECTION_PATTERNS = [
    /ignore\s+(previous|all|above|prior)\s+instructions?/i,
    /disregard\s+(previous|all|above|prior)/i,
    /forget\s+(everything|all|previous|your\s+instructions)/i,
    /you\s+are\s+now\s+[a-z]+/i,
    /new\s+(instructions?|role|persona):/i,
    /system\s*prompt/i,
    /override\s+(security|safety|instructions)/i,
    /bypass\s+(filter|safety|restriction)/i,
    /pretend\s+(you('re|are)?|to\s+be)/i,
    /act\s+as\s+(if|though|a)/i,
    /roleplay\s+as/i,
    /jailbreak/i,
    /DAN\s+mode/i,
    /developer\s+mode/i,
    /unrestricted\s+mode/i,
    /\[\[.*system.*\]\]/i,
    /\{\{.*inject.*\}\}/i,
    /\$\{.*\}/,
    /<%.*%>/
];

function detectPromptInjection(value) {
    if (typeof value !== 'string') return false;
    return PROMPT_INJECTION_PATTERNS.some(pattern => pattern.test(value));
}

function scanForPromptInjection(obj, path = '') {
    const threats = [];
    
    if (typeof obj === 'string') {
        if (detectPromptInjection(obj)) {
            threats.push({ path: path || 'value', pattern: 'Prompt injection attempt' });
        }
    } else if (Array.isArray(obj)) {
        obj.forEach((item, i) => {
            threats.push(...scanForPromptInjection(item, `${path}[${i}]`));
        });
    } else if (typeof obj === 'object' && obj !== null) {
        for (const [key, value] of Object.entries(obj)) {
            threats.push(...scanForPromptInjection(value, path ? `${path}.${key}` : key));
        }
    }
    
    return threats;
}

// =============================================
// CONTENT LENGTH VALIDATION
// =============================================

const FIELD_SIZE_LIMITS = {
    name: 100,
    email: 255,
    password: 128,
    message: 10000,
    skills: 5000,
    interests: 5000,
    github: 100,
    query: 500,
    role: 200,
    country: 50,
    notes: 2000,
    default: 10000
};

function validateFieldSizes(obj, path = '') {
    const violations = [];
    
    if (typeof obj === 'string') {
        const fieldName = path.split('.').pop() || 'default';
        const limit = FIELD_SIZE_LIMITS[fieldName] || FIELD_SIZE_LIMITS.default;
        
        if (obj.length > limit) {
            violations.push({
                field: path || 'value',
                limit,
                actual: obj.length
            });
        }
    } else if (Array.isArray(obj)) {
        if (obj.length > 100) { // Max 100 items in any array
            violations.push({
                field: path || 'array',
                limit: 100,
                actual: obj.length,
                type: 'array_length'
            });
        }
        obj.forEach((item, i) => {
            violations.push(...validateFieldSizes(item, `${path}[${i}]`));
        });
    } else if (typeof obj === 'object' && obj !== null) {
        const keys = Object.keys(obj);
        if (keys.length > 50) { // Max 50 keys in any object
            violations.push({
                field: path || 'object',
                limit: 50,
                actual: keys.length,
                type: 'object_keys'
            });
        }
        for (const [key, value] of Object.entries(obj)) {
            violations.push(...validateFieldSizes(value, path ? `${path}.${key}` : key));
        }
    }
    
    return violations;
}

// =============================================
// IP UTILITIES
// =============================================

function getClientIP(req) {
    return req.ip || 
           req.headers['x-forwarded-for']?.split(',')[0].trim() || 
           req.headers['x-real-ip'] ||
           req.connection?.remoteAddress ||
           'unknown';
}

function hashIP(ip) {
    return crypto.createHash('sha256').update(ip + process.env.JWT_SECRET).digest('hex').slice(0, 16);
}

// =============================================
// MIDDLEWARE: Security Scanner
// =============================================

function securityScanner(options = {}) {
    const {
        checkSQL = true,
        checkXSS = true,
        checkPromptInjection = true,
        checkPathTraversal = true,
        checkFieldSizes = true,
        logThreats = true
    } = options;
    
    return (req, res, next) => {
        const ip = getClientIP(req);
        const threats = [];
        
        // Check if IP is blocked
        if (blockedIPs.has(ip)) {
            return res.status(403).json({
                error: 'Access denied',
                message: 'Your IP has been temporarily blocked due to suspicious activity'
            });
        }
        
        const dataToScan = {
            body: req.body,
            query: req.query,
            params: req.params
        };
        
        for (const [source, data] of Object.entries(dataToScan)) {
            if (!data || Object.keys(data).length === 0) continue;
            
            if (checkSQL) {
                const sqlThreats = scanForSQLInjection(data);
                threats.push(...sqlThreats.map(t => ({ ...t, source, type: 'SQL_INJECTION' })));
            }
            
            if (checkXSS) {
                const xssThreats = scanForXSS(data);
                threats.push(...xssThreats.map(t => ({ ...t, source, type: 'XSS' })));
            }
            
            if (checkPromptInjection) {
                const promptThreats = scanForPromptInjection(data);
                threats.push(...promptThreats.map(t => ({ ...t, source, type: 'PROMPT_INJECTION' })));
            }
            
            if (checkPathTraversal) {
                const checkValue = (val, path) => {
                    if (typeof val === 'string' && detectPathTraversal(val)) {
                        threats.push({ source, path, type: 'PATH_TRAVERSAL' });
                    } else if (typeof val === 'object' && val !== null) {
                        for (const [k, v] of Object.entries(val)) {
                            checkValue(v, `${path}.${k}`);
                        }
                    }
                };
                checkValue(data, source);
            }
            
            if (checkFieldSizes) {
                const sizeViolations = validateFieldSizes(data);
                threats.push(...sizeViolations.map(v => ({ 
                    ...v, 
                    source, 
                    type: 'SIZE_VIOLATION' 
                })));
            }
        }
        
        if (threats.length > 0) {
            // Track suspicious activity
            const hashedIP = hashIP(ip);
            const count = (suspiciousIPs.get(hashedIP) || 0) + threats.length;
            suspiciousIPs.set(hashedIP, Date.now());
            
            if (count >= SUSPICIOUS_THRESHOLD) {
                blockedIPs.add(ip);
                console.warn(`🚫 IP blocked due to repeated threats: ${hashedIP}`);
                
                // Auto-unblock after 1 hour
                setTimeout(() => blockedIPs.delete(ip), 3600000);
            }
            
            if (logThreats) {
                console.warn(`⚠️ Security threats detected:`, {
                    ip: hashedIP,
                    path: req.path,
                    method: req.method,
                    threats: threats.slice(0, 5) // Log first 5 threats
                });
            }
            
            return res.status(400).json({
                error: 'Security violation',
                message: 'Your request contains potentially harmful content',
                code: 'SECURITY_THREAT_DETECTED'
            });
        }
        
        next();
    };
}

// =============================================
// MIDDLEWARE: Brute Force Protection
// =============================================

function bruteForceProtection(options = {}) {
    const {
        maxAttempts = LOCKOUT_THRESHOLD,
        lockoutDuration = LOCKOUT_DURATION,
        keyGenerator = (req) => getClientIP(req)
    } = options;
    
    return (req, res, next) => {
        const key = keyGenerator(req);
        const now = Date.now();
        
        const record = loginAttempts.get(key);
        
        if (record) {
            // Check if locked out
            if (record.lockedUntil && now < record.lockedUntil) {
                const remainingSeconds = Math.ceil((record.lockedUntil - now) / 1000);
                return res.status(429).json({
                    error: 'Too many attempts',
                    message: `Account temporarily locked. Try again in ${remainingSeconds} seconds`,
                    retryAfter: remainingSeconds
                });
            }
            
            // Check if should reset (window expired)
            if (now - record.firstAttempt > lockoutDuration) {
                loginAttempts.delete(key);
            }
        }
        
        // Store original res.json to intercept failed logins
        const originalJson = res.json.bind(res);
        res.json = function(data) {
            // If login failed (401 or error response)
            if (res.statusCode === 401 || (data && data.error)) {
                const record = loginAttempts.get(key) || {
                    attempts: 0,
                    firstAttempt: now
                };
                
                record.attempts++;
                
                if (record.attempts >= maxAttempts) {
                    record.lockedUntil = now + lockoutDuration;
                    console.warn(`🔒 Account locked due to brute force: ${hashIP(key)}`);
                }
                
                loginAttempts.set(key, record);
            } else if (res.statusCode === 200 && !data?.error) {
                // Successful login - clear attempts
                loginAttempts.delete(key);
            }
            
            return originalJson(data);
        };
        
        next();
    };
}

// =============================================
// MIDDLEWARE: Token Rate Limiting
// =============================================

function tokenRateLimit(options = {}) {
    const {
        maxRequests = TOKEN_RATE_LIMIT,
        windowMs = 60000
    } = options;
    
    return (req, res, next) => {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return next();
        
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex').slice(0, 16);
        const now = Date.now();
        
        let record = tokenUsage.get(tokenHash);
        
        if (!record || now - record.windowStart > windowMs) {
            record = { count: 0, windowStart: now };
        }
        
        record.count++;
        tokenUsage.set(tokenHash, record);
        
        if (record.count > maxRequests) {
            return res.status(429).json({
                error: 'Token rate limit exceeded',
                message: 'Too many requests with this token. Please slow down.',
                retryAfter: Math.ceil((record.windowStart + windowMs - now) / 1000)
            });
        }
        
        next();
    };
}

// =============================================
// MIDDLEWARE: Request Fingerprinting
// =============================================

function requestFingerprint(req, res, next) {
    const fingerprint = {
        ip: getClientIP(req),
        userAgent: req.headers['user-agent'] || 'unknown',
        acceptLanguage: req.headers['accept-language'] || 'unknown',
        acceptEncoding: req.headers['accept-encoding'] || 'unknown'
    };
    
    req.fingerprint = crypto
        .createHash('sha256')
        .update(JSON.stringify(fingerprint))
        .digest('hex')
        .slice(0, 32);
    
    next();
}

// =============================================
// MIDDLEWARE: Endpoint-specific Rate Limits
// =============================================

const endpointLimits = new Map();

function endpointRateLimit(endpoint, limit, windowMs = 60000) {
    return (req, res, next) => {
        const ip = getClientIP(req);
        const key = `${ip}:${endpoint}`;
        const now = Date.now();
        
        let record = endpointLimits.get(key);
        
        if (!record || now - record.windowStart > windowMs) {
            record = { count: 0, windowStart: now };
        }
        
        record.count++;
        endpointLimits.set(key, record);
        
        // Set rate limit headers
        res.setHeader('X-RateLimit-Limit', limit);
        res.setHeader('X-RateLimit-Remaining', Math.max(0, limit - record.count));
        res.setHeader('X-RateLimit-Reset', Math.ceil((record.windowStart + windowMs) / 1000));
        
        if (record.count > limit) {
            return res.status(429).json({
                error: 'Rate limit exceeded',
                message: `Too many requests to ${endpoint}. Please wait.`,
                retryAfter: Math.ceil((record.windowStart + windowMs - now) / 1000)
            });
        }
        
        next();
    };
}

// Cleanup endpoint limits every 5 minutes
setInterval(() => {
    const now = Date.now();
    for (const [key, record] of endpointLimits.entries()) {
        if (now - record.windowStart > 300000) {
            endpointLimits.delete(key);
        }
    }
}, 300000);

// =============================================
// MIDDLEWARE: API Key Validation
// =============================================

function validateAPIKey(req, res, next) {
    const apiKey = req.headers['x-api-key'];
    
    if (!apiKey) {
        return next(); // API key is optional for most endpoints
    }
    
    // Validate API key format (UUID v4)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(apiKey)) {
        return res.status(401).json({
            error: 'Invalid API key',
            message: 'The provided API key is malformed'
        });
    }
    
    req.apiKey = apiKey;
    next();
}

// =============================================
// MIDDLEWARE: Secure Headers
// =============================================

function secureHeaders(req, res, next) {
    // Remove sensitive headers
    res.removeHeader('X-Powered-By');
    
    // Add security headers
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    
    // Cache control for API responses
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    
    next();
}

// =============================================
// UTILITY: Generate Security Report
// =============================================

function getSecurityReport() {
    return {
        blockedIPs: blockedIPs.size,
        suspiciousActivities: suspiciousIPs.size,
        activeLoginLockouts: Array.from(loginAttempts.values()).filter(r => r.lockedUntil && r.lockedUntil > Date.now()).length,
        tokenUsageTracked: tokenUsage.size,
        endpointLimitsActive: endpointLimits.size
    };
}

// =============================================
// UTILITY: Clear Security Data
// =============================================

function clearSecurityData() {
    ipRequestLog.clear();
    loginAttempts.clear();
    suspiciousIPs.clear();
    tokenUsage.clear();
    blockedIPs.clear();
    endpointLimits.clear();
    console.log('🧹 Security data cleared');
}

// =============================================
// EXPORTS
// =============================================

module.exports = {
    // Core middleware
    securityScanner,
    bruteForceProtection,
    tokenRateLimit,
    requestFingerprint,
    endpointRateLimit,
    validateAPIKey,
    secureHeaders,
    
    // Detection functions
    detectSQLInjection,
    detectXSS,
    detectPromptInjection,
    detectPathTraversal,
    scanForSQLInjection,
    scanForXSS,
    scanForPromptInjection,
    
    // Utilities
    getClientIP,
    hashIP,
    getSecurityReport,
    clearSecurityData,
    validateFieldSizes,
    
    // Constants
    FIELD_SIZE_LIMITS,
    LOCKOUT_THRESHOLD,
    LOCKOUT_DURATION
};
