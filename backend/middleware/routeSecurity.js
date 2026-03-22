/**
 * Route Security Middleware
 * 
 * Provides comprehensive endpoint protection:
 * - Input validation schemas for all endpoints
 * - Rate limiting per endpoint type
 * - Request body size limits
 * - File upload validation
 * - Response sanitization
 * - Request logging
 */

const { validate, guardPromptInjection } = require('./validation');
const { 
    endpointRateLimit, 
    securityScanner,
    getClientIP 
} = require('./guardrails');

// =============================================
// VALIDATION SCHEMAS FOR ALL ENDPOINTS
// =============================================

const schemas = {
    // Auth schemas
    register: {
        name: { required: true, minLength: 2, maxLength: 100 },
        email: { required: true, type: 'email' },
        password: { required: true, minLength: 8, maxLength: 128 }
    },
    login: {
        email: { required: true, type: 'email' },
        password: { required: true, minLength: 1 }
    },
    
    // Career schemas
    careerAnalysis: {
        skills: { maxLength: 5000 },
        interests: { maxLength: 5000 },
        name: { maxLength: 100 },
        github: { maxLength: 200, type: 'url', optional: true }
    },
    chat: {
        message: { required: true, minLength: 1, maxLength: 10000 },
        conversationId: { maxLength: 100, optional: true }
    },
    generateResume: {
        profile: { required: true, type: 'object' }
    },
    
    // Job schemas
    createApplication: {
        company: { required: true, minLength: 1, maxLength: 200 },
        position: { required: true, minLength: 1, maxLength: 200 },
        jobUrl: { maxLength: 500, type: 'url', optional: true },
        location: { maxLength: 200, optional: true },
        salaryMin: { type: 'number', optional: true },
        salaryMax: { type: 'number', optional: true },
        notes: { maxLength: 5000, optional: true }
    },
    jobSearch: {
        q: { maxLength: 200 },
        country: { maxLength: 100 },
        page: { type: 'number', min: 1, max: 100 },
        limit: { type: 'number', min: 1, max: 50 }
    },
    
    // Learning schemas
    generateContent: {
        topic: { required: true, minLength: 1, maxLength: 500 },
        format: { required: true, enum: ['audio', 'mindmap', 'flashcards', 'report', 'quiz', 'slides'] },
        language: { maxLength: 10, optional: true }
    },
    generateVideo: {
        script: { required: true, minLength: 10, maxLength: 5000 },
        language: { maxLength: 10, optional: true }
    },
    
    // Skills schemas
    evaluateAssessment: {
        answers: { required: true, type: 'array' },
        level: { enum: ['beginner', 'intermediate', 'advanced'], optional: true }
    },
    
    // Market intelligence
    marketIntel: {
        skills: { required: true, type: 'array' },
        country: { maxLength: 50, optional: true }
    },
    
    // GitHub projects
    githubProjects: {
        topics: { type: 'array', optional: true },
        keywords: { type: 'array', optional: true }
    }
};

// =============================================
// VALIDATION HELPER FUNCTIONS
// =============================================

function validateField(value, rules, fieldName) {
    const errors = [];
    
    // Handle optional fields
    if (rules.optional && (value === undefined || value === null || value === '')) {
        return errors;
    }
    
    // Required check
    if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push({ field: fieldName, message: `${fieldName} is required` });
        return errors;
    }
    
    // Skip further validation if value is empty and not required
    if (value === undefined || value === null || value === '') {
        return errors;
    }
    
    // Type checks
    if (rules.type) {
        switch (rules.type) {
            case 'email':
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                    errors.push({ field: fieldName, message: `${fieldName} must be a valid email` });
                }
                break;
            case 'url':
                try {
                    new URL(value);
                } catch {
                    errors.push({ field: fieldName, message: `${fieldName} must be a valid URL` });
                }
                break;
            case 'number':
                if (typeof value !== 'number' && isNaN(Number(value))) {
                    errors.push({ field: fieldName, message: `${fieldName} must be a number` });
                }
                break;
            case 'array':
                if (!Array.isArray(value)) {
                    errors.push({ field: fieldName, message: `${fieldName} must be an array` });
                }
                break;
            case 'object':
                if (typeof value !== 'object' || value === null || Array.isArray(value)) {
                    errors.push({ field: fieldName, message: `${fieldName} must be an object` });
                }
                break;
        }
    }
    
    // String length checks
    if (typeof value === 'string') {
        if (rules.minLength && value.length < rules.minLength) {
            errors.push({ field: fieldName, message: `${fieldName} must be at least ${rules.minLength} characters` });
        }
        if (rules.maxLength && value.length > rules.maxLength) {
            errors.push({ field: fieldName, message: `${fieldName} must be at most ${rules.maxLength} characters` });
        }
    }
    
    // Number range checks
    if (typeof value === 'number' || !isNaN(Number(value))) {
        const numValue = Number(value);
        if (rules.min !== undefined && numValue < rules.min) {
            errors.push({ field: fieldName, message: `${fieldName} must be at least ${rules.min}` });
        }
        if (rules.max !== undefined && numValue > rules.max) {
            errors.push({ field: fieldName, message: `${fieldName} must be at most ${rules.max}` });
        }
    }
    
    // Enum check
    if (rules.enum && !rules.enum.includes(value)) {
        errors.push({ field: fieldName, message: `${fieldName} must be one of: ${rules.enum.join(', ')}` });
    }
    
    // Array length checks
    if (Array.isArray(value)) {
        if (rules.minItems && value.length < rules.minItems) {
            errors.push({ field: fieldName, message: `${fieldName} must have at least ${rules.minItems} items` });
        }
        if (rules.maxItems && value.length > rules.maxItems) {
            errors.push({ field: fieldName, message: `${fieldName} must have at most ${rules.maxItems} items` });
        }
    }
    
    return errors;
}

// =============================================
// VALIDATION MIDDLEWARE FACTORY
// =============================================

/**
 * Create validation middleware for a specific schema
 */
function validateRequest(schemaName, source = 'body') {
    const schema = schemas[schemaName];
    
    if (!schema) {
        console.warn(`⚠️ Unknown validation schema: ${schemaName}`);
        return (req, res, next) => next();
    }
    
    return (req, res, next) => {
        const data = source === 'query' ? req.query : req.body;
        const allErrors = [];
        
        for (const [field, rules] of Object.entries(schema)) {
            const errors = validateField(data[field], rules, field);
            allErrors.push(...errors);
        }
        
        if (allErrors.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                code: 'VALIDATION_ERROR',
                details: allErrors
            });
        }
        
        next();
    };
}

// =============================================
// RATE LIMIT CONFIGURATIONS
// =============================================

const RATE_LIMITS = {
    // Auth - strict limits
    auth: { limit: 10, windowMs: 900000 },      // 10 per 15 min
    register: { limit: 5, windowMs: 3600000 },  // 5 per hour
    
    // AI endpoints - moderate limits (expensive)
    aiChat: { limit: 30, windowMs: 60000 },     // 30 per minute
    aiAnalysis: { limit: 10, windowMs: 60000 }, // 10 per minute
    aiResume: { limit: 5, windowMs: 60000 },    // 5 per minute
    
    // Learning content - moderate
    learning: { limit: 20, windowMs: 60000 },   // 20 per minute
    video: { limit: 5, windowMs: 300000 },      // 5 per 5 minutes
    
    // Job search/tracking - generous
    jobSearch: { limit: 60, windowMs: 60000 },  // 60 per minute
    jobCreate: { limit: 30, windowMs: 60000 },  // 30 per minute
    jobs: { limit: 60, windowMs: 60000 },       // 60 per minute - job applications & tracking
    
    // Market data - moderate
    marketData: { limit: 30, windowMs: 60000 }, // 30 per minute
    
    // Admin endpoints - strict
    admin: { limit: 10, windowMs: 60000 },      // 10 per minute - admin operations
    
    // Default
    default: { limit: 100, windowMs: 60000 }    // 100 per minute
};

/**
 * Get rate limiter for endpoint type
 */
function rateLimit(type) {
    const config = RATE_LIMITS[type] || RATE_LIMITS.default;
    return endpointRateLimit(type, config.limit, config.windowMs);
}

// =============================================
// FILE UPLOAD SECURITY
// =============================================

const ALLOWED_FILE_TYPES = {
    resume: {
        mimeTypes: ['application/pdf'],
        maxSize: 5 * 1024 * 1024, // 5MB
        extensions: ['.pdf']
    },
    image: {
        mimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
        maxSize: 2 * 1024 * 1024, // 2MB
        extensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp']
    }
};

/**
 * Validate uploaded file
 * @param {string|object} fileTypeOrConfig - Either a file type string ('resume', 'image') or a config object
 */
function validateFile(fileTypeOrConfig) {
    let config;
    
    // Handle both string file type and direct config object
    if (typeof fileTypeOrConfig === 'string') {
        config = ALLOWED_FILE_TYPES[fileTypeOrConfig];
        if (!config) {
            return (req, res, next) => {
                return res.status(400).json({
                    error: 'Invalid file type configuration'
                });
            };
        }
    } else if (typeof fileTypeOrConfig === 'object') {
        // Direct config: { maxSize, types }
        config = {
            mimeTypes: fileTypeOrConfig.types || ['application/pdf'],
            maxSize: fileTypeOrConfig.maxSize || 5 * 1024 * 1024,
            extensions: fileTypeOrConfig.extensions || ['.pdf']
        };
    } else {
        return (req, res, next) => next();
    }
    
    return (req, res, next) => {
        if (!req.file) {
            return next();
        }
        
        const file = req.file;
        
        // Check MIME type
        if (!config.mimeTypes.includes(file.mimetype)) {
            return res.status(400).json({
                error: 'Invalid file type',
                message: `Allowed types: ${config.mimeTypes.join(', ')}`
            });
        }
        
        // Check file size
        if (file.size > config.maxSize) {
            return res.status(400).json({
                error: 'File too large',
                message: `Maximum size: ${config.maxSize / (1024 * 1024)}MB`
            });
        }
        
        // Check extension from original name
        const ext = file.originalname.toLowerCase().slice(file.originalname.lastIndexOf('.'));
        if (!config.extensions.includes(ext)) {
            return res.status(400).json({
                error: 'Invalid file extension',
                message: `Allowed extensions: ${config.extensions.join(', ')}`
            });
        }
        
        next();
    };
}

// =============================================
// RESPONSE SANITIZATION
// =============================================

/**
 * Remove sensitive data from responses
 */
function sanitizeResponse(data, sensitiveFields = ['password', 'token', 'secret', 'key', 'hash']) {
    if (data === null || data === undefined) return data;
    
    if (typeof data === 'object') {
        if (Array.isArray(data)) {
            return data.map(item => sanitizeResponse(item, sensitiveFields));
        }
        
        const sanitized = {};
        for (const [key, value] of Object.entries(data)) {
            const keyLower = key.toLowerCase();
            if (sensitiveFields.some(f => keyLower.includes(f))) {
                sanitized[key] = '[REDACTED]';
            } else {
                sanitized[key] = sanitizeResponse(value, sensitiveFields);
            }
        }
        return sanitized;
    }
    
    return data;
}

/**
 * Middleware to sanitize response
 */
function sanitizeResponseMiddleware(sensitiveFields) {
    return (req, res, next) => {
        const originalJson = res.json.bind(res);
        
        res.json = function(data) {
            const sanitized = sanitizeResponse(data, sensitiveFields);
            return originalJson(sanitized);
        };
        
        next();
    };
}

// =============================================
// REQUEST LOGGING
// =============================================

/**
 * Log request details for auditing
 */
function logRequest(options = {}) {
    const { logBody = false, logQuery = true, logHeaders = false } = options;
    
    return (req, res, next) => {
        const startTime = Date.now();
        const ip = getClientIP(req);
        
        // Log on response finish
        res.on('finish', () => {
            const duration = Date.now() - startTime;
            const logData = {
                method: req.method,
                path: req.path,
                status: res.statusCode,
                duration: `${duration}ms`,
                ip: ip.slice(0, 20) // Truncate for privacy
            };
            
            if (logQuery && Object.keys(req.query).length > 0) {
                logData.query = Object.keys(req.query).join(',');
            }
            
            if (logBody && req.body && Object.keys(req.body).length > 0) {
                logData.bodyFields = Object.keys(req.body).join(',');
            }
            
            // Log slow requests or errors
            if (duration > 5000 || res.statusCode >= 400) {
                console.log(`📊 Request:`, logData);
            }
        });
        
        next();
    };
}

// =============================================
// COMBINED SECURITY MIDDLEWARE
// =============================================

/**
 * Apply all security middleware for an endpoint
 */
function secureEndpoint(options = {}) {
    const {
        schema = null,
        schemaSource = 'body',
        rateType = 'default',
        fileType = null,
        promptGuard = false,
        promptFields = ['message', 'skills', 'interests'],
        logRequests = true
    } = options;
    
    const middlewares = [];
    
    // Request logging
    if (logRequests) {
        middlewares.push(logRequest({ logBody: false }));
    }
    
    // Rate limiting
    middlewares.push(rateLimit(rateType));
    
    // Validation
    if (schema) {
        middlewares.push(validateRequest(schema, schemaSource));
    }
    
    // File validation
    if (fileType) {
        middlewares.push(validateFile(fileType));
    }
    
    // Prompt injection guard
    if (promptGuard) {
        middlewares.push(guardPromptInjection(promptFields));
    }
    
    return middlewares;
}

// =============================================
// EXPORTS
// =============================================

module.exports = {
    // Schemas
    schemas,
    
    // Validation
    validateRequest,
    validateField,
    
    // Rate limiting
    rateLimit,
    RATE_LIMITS,
    
    // File security
    validateFile,
    ALLOWED_FILE_TYPES,
    
    // Response
    sanitizeResponse,
    sanitizeResponseMiddleware,
    
    // Logging
    logRequest,
    
    // Combined
    secureEndpoint
};
