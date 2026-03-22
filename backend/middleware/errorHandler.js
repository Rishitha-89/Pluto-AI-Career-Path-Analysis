/**
 * Centralized Error Handler
 * 
 * Provides:
 * - Structured error responses
 * - Error logging
 * - User-friendly messages
 * - Circuit breaker pattern
 */

const { captureError, addBreadcrumb } = require('../services/sentryService');

// Custom error classes
class AppError extends Error {
    constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}

class ValidationError extends AppError {
    constructor(message, errors = []) {
        super(message, 400, 'VALIDATION_ERROR');
        this.errors = errors;
    }
}

class AuthenticationError extends AppError {
    constructor(message = 'Authentication required') {
        super(message, 401, 'AUTHENTICATION_ERROR');
    }
}

class AuthorizationError extends AppError {
    constructor(message = 'Permission denied') {
        super(message, 403, 'AUTHORIZATION_ERROR');
    }
}

class NotFoundError extends AppError {
    constructor(resource = 'Resource') {
        super(`${resource} not found`, 404, 'NOT_FOUND');
    }
}

class RateLimitError extends AppError {
    constructor(retryAfter = 60) {
        super('Too many requests. Please try again later.', 429, 'RATE_LIMIT');
        this.retryAfter = retryAfter;
    }
}

class AIServiceError extends AppError {
    constructor(message = 'AI service temporarily unavailable') {
        super(message, 503, 'AI_SERVICE_ERROR');
    }
}

/**
 * Error response formatter
 */
function formatErrorResponse(error, includeStack = false) {
    const response = {
        success: false,
        error: {
            code: error.code || 'INTERNAL_ERROR',
            message: error.isOperational
                ? error.message
                : 'An unexpected error occurred. Please try again.',
            statusCode: error.statusCode || 500
        }
    };

    if (error.errors) {
        response.error.details = error.errors;
    }

    if (error.retryAfter) {
        response.error.retryAfter = error.retryAfter;
    }

    if (includeStack && process.env.NODE_ENV !== 'production') {
        response.error.stack = error.stack;
    }

    return response;
}

/**
 * Global error handler middleware
 */
function errorHandler(err, req, res, next) {
    console.error('🔴 Error:', err.message);

    addBreadcrumb('error', err.message, {
        path: req.path,
        method: req.method,
        statusCode: err.statusCode
    });

    const shouldReport = !err.isOperational || err.statusCode >= 500;

    if (shouldReport) {
        captureError(err, {
            path: req.path,
            method: req.method,
            userId: req.user?.id
        });
    }

    const statusCode = err.statusCode || 500;
    res.status(statusCode);
    res.json(formatErrorResponse(err, process.env.NODE_ENV !== 'production'));
}

/**
 * 404 handler for undefined routes
 */
function notFoundHandler(req, res, next) {
    res.status(404).json({
        error: 'Not Found',
        message: `Cannot ${req.method} ${req.path}`
    });
}

/**
 * Async handler wrapper to catch errors in async routes
 */
function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}

/**
 * Circuit breaker for external services
 */
class CircuitBreaker {
    constructor(options = {}) {
        this.failureThreshold = options.failureThreshold || 5;
        this.resetTimeout = options.resetTimeout || 30000;
        this.failures = 0;
        this.lastFailure = null;
        this.state = 'CLOSED';
    }

    async execute(fn) {
        if (this.state === 'OPEN') {
            if (Date.now() - this.lastFailure >= this.resetTimeout) {
                this.state = 'HALF_OPEN';
            } else {
                throw new AIServiceError('Service temporarily unavailable (circuit breaker open)');
            }
        }

        try {
            const result = await fn();
            this.onSuccess();
            return result;
        } catch (error) {
            this.onFailure();
            throw error;
        }
    }

    onSuccess() {
        this.failures = 0;
        this.state = 'CLOSED';
    }

    onFailure() {
        this.failures++;
        this.lastFailure = Date.now();

        if (this.failures >= this.failureThreshold) {
            this.state = 'OPEN';
            console.warn(`⚡ Circuit breaker opened after ${this.failures} failures`);
        }
    }

    getState() {
        return {
            state: this.state,
            failures: this.failures,
            lastFailure: this.lastFailure
        };
    }
}

// Create circuit breakers for external services
const circuitBreakers = {
    ai: new CircuitBreaker({ failureThreshold: 3, resetTimeout: 60000 }),
    github: new CircuitBreaker({ failureThreshold: 5, resetTimeout: 30000 }),
    email: new CircuitBreaker({ failureThreshold: 3, resetTimeout: 120000 })
};

module.exports = {
    AppError,
    ValidationError,
    AuthenticationError,
    AuthorizationError,
    NotFoundError,
    RateLimitError,
    AIServiceError,
    errorHandler,
    notFoundHandler,
    asyncHandler,
    formatErrorResponse,
    CircuitBreaker,
    circuitBreakers
};
