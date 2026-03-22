/**
 * Lightweight Sentry-like Error Tracking Service
 * 
 * Works without @sentry/node package installed
 * Logs errors to console and can be upgraded to real Sentry later
 */

// Sentry DSN from environment (stored for when package is installed)
const SENTRY_DSN = process.env.SENTRY_DSN || '';

let isInitialized = false;

/**
 * Initialize error tracking
 */
function initSentry(app) {
    if (isInitialized) return;

    // Check if actual Sentry is available
    try {
        const Sentry = require('@sentry/node');

        Sentry.init({
            dsn: SENTRY_DSN,
            environment: process.env.NODE_ENV || 'development',
            release: `ai-career-advisor@2.0.0`,
            tracesSampleRate: 0.1
        });

        console.log('✅ Sentry initialized for error tracking');
        isInitialized = true;

    } catch (err) {
        // Sentry package not installed - use fallback logging
        console.log('⚠️ Sentry package not installed - using console logging');
        console.log('   Install with: npm install @sentry/node');
        isInitialized = true;
    }
}

/**
 * Sentry request handler middleware (fallback version)
 */
function sentryRequestHandler() {
    try {
        const Sentry = require('@sentry/node');
        return Sentry.expressRequestHandler();
    } catch {
        // Fallback - just pass through
        return (req, res, next) => next();
    }
}

/**
 * Sentry error handler middleware (fallback version)
 */
function sentryErrorHandler() {
    try {
        const Sentry = require('@sentry/node');
        return Sentry.expressErrorHandler();
    } catch {
        // Fallback - just pass through
        return (err, req, res, next) => next(err);
    }
}

/**
 * Set user context for error tracking
 */
function setUserContext(user) {
    if (!user) return;

    try {
        const Sentry = require('@sentry/node');
        Sentry.setUser({
            id: user.id,
            email: user.email,
            username: user.name
        });
    } catch {
        // Fallback - log to console
        console.log(`[User Context] ${user.id}: ${user.email}`);
    }
}

/**
 * Clear user context (on logout)
 */
function clearUserContext() {
    try {
        const Sentry = require('@sentry/node');
        Sentry.setUser(null);
    } catch {
        // No action needed
    }
}

/**
 * Capture an error manually
 */
function captureError(error, context = {}) {
    // Always log to console
    console.error('🔴 Error captured:', error.message);
    console.error('   Context:', JSON.stringify(context, null, 2));

    try {
        const Sentry = require('@sentry/node');
        Sentry.withScope(scope => {
            Object.entries(context).forEach(([key, value]) => {
                scope.setExtra(key, value);
            });
            Sentry.captureException(error);
        });
    } catch {
        // Already logged to console above
    }
}

/**
 * Capture a message (for warnings, info)
 */
function captureMessage(message, level = 'info', context = {}) {
    console.log(`[${level.toUpperCase()}] ${message}`);

    try {
        const Sentry = require('@sentry/node');
        Sentry.withScope(scope => {
            scope.setLevel(level);
            Object.entries(context).forEach(([key, value]) => {
                scope.setExtra(key, value);
            });
            Sentry.captureMessage(message);
        });
    } catch {
        // Already logged to console above
    }
}

/**
 * Add breadcrumb for debugging
 */
function addBreadcrumb(category, message, data = {}) {
    try {
        const Sentry = require('@sentry/node');
        Sentry.addBreadcrumb({
            category,
            message,
            data,
            level: 'info'
        });
    } catch {
        // Fallback - log to console in debug mode
        if (process.env.NODE_ENV === 'development') {
            console.log(`[Breadcrumb] ${category}: ${message}`);
        }
    }
}

/**
 * Flush pending events (useful before shutdown)
 */
async function flush(timeout = 2000) {
    try {
        const Sentry = require('@sentry/node');
        await Sentry.flush(timeout);
    } catch {
        // No action needed
    }
}

module.exports = {
    initSentry,
    sentryRequestHandler,
    sentryErrorHandler,
    setUserContext,
    clearUserContext,
    captureError,
    captureMessage,
    addBreadcrumb,
    flush
};
