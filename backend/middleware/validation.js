/**
 * Lightweight Input Validation & Sanitization Middleware
 * 
 * No external dependencies - uses built-in methods
 */

// Simple HTML entity escaping for XSS prevention
function escapeHtml(text) {
    if (typeof text !== 'string') return text;
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/**
 * Recursively sanitize all string values in an object
 */
function sanitizeObject(obj) {
    if (typeof obj !== 'object' || obj === null) {
        return typeof obj === 'string' ? escapeHtml(obj.trim()) : obj;
    }

    if (Array.isArray(obj)) {
        return obj.map(sanitizeObject);
    }

    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
        sanitized[key] = sanitizeObject(value);
    }
    return sanitized;
}

/**
 * Validation rules
 */
const validations = {
    email: (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    minLength: (min) => (val) => typeof val === 'string' && val.length >= min,
    maxLength: (max) => (val) => typeof val === 'string' && val.length <= max,
    required: (val) => val !== undefined && val !== null && val !== '',
    url: (val) => {
        try { new URL(val); return true; } catch { return false; }
    }
};

/**
 * Validation schemas
 */
const schemas = {
    register: {
        name: [validations.required, validations.minLength(2), validations.maxLength(100)],
        email: [validations.required, validations.email],
        password: [validations.required, validations.minLength(8)]
    },
    login: {
        email: [validations.required, validations.email],
        password: [validations.required]
    },
    careerAnalysis: {
        skills: [validations.maxLength(2000)],
        interests: [validations.maxLength(2000)]
    },
    jobSearch: {
        query: [validations.required, validations.minLength(1), validations.maxLength(200)]
    },
    chatMessage: {
        message: [validations.required, validations.minLength(1), validations.maxLength(4000)]
    }
};

/**
 * Create validation middleware for a specific schema
 */
function validate(schemaName) {
    const schema = schemas[schemaName];

    if (!schema) {
        console.warn(`Unknown validation schema: ${schemaName}`);
        return (req, res, next) => next();
    }

    return (req, res, next) => {
        const errors = [];

        // Sanitize input first
        req.body = sanitizeObject(req.body);

        // Validate each field
        for (const [field, rules] of Object.entries(schema)) {
            const value = req.body[field];

            for (const rule of rules) {
                if (!rule(value)) {
                    errors.push({ field, message: `Invalid value for ${field}` });
                    break;
                }
            }
        }

        if (errors.length > 0) {
            return res.status(400).json({
                error: 'Validation failed',
                errors
            });
        }

        next();
    };
}

/**
 * Sanitize middleware (use when no specific schema needed)
 */
function sanitize(req, res, next) {
    if (req.body) {
        req.body = sanitizeObject(req.body);
    }
    if (req.query) {
        req.query = sanitizeObject(req.query);
    }
    if (req.params) {
        req.params = sanitizeObject(req.params);
    }
    next();
}

/**
 * Detect potential prompt injection in AI inputs
 */
function detectPromptInjection(text) {
    if (typeof text !== 'string') return false;

    const suspiciousPatterns = [
        /ignore\s+(previous|all|above)\s+instructions/i,
        /disregard\s+(previous|all|above)/i,
        /forget\s+(everything|all|previous)/i,
        /you\s+are\s+now/i,
        /new\s+instructions?:/i,
        /system\s*prompt/i
    ];

    return suspiciousPatterns.some(pattern => pattern.test(text));
}

/**
 * Prompt injection guard middleware
 */
function guardPromptInjection(fields = ['message', 'skills', 'interests']) {
    return (req, res, next) => {
        for (const field of fields) {
            if (req.body[field] && detectPromptInjection(req.body[field])) {
                console.warn(`⚠️ Potential prompt injection detected in field: ${field}`);
                return res.status(400).json({
                    error: 'Invalid input',
                    message: 'Your input contains suspicious patterns. Please rephrase.'
                });
            }
        }
        next();
    };
}

module.exports = {
    schemas,
    validate,
    sanitize,
    sanitizeObject,
    escapeHtml,
    detectPromptInjection,
    guardPromptInjection
};
