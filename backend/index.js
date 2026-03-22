/**
 * AI Career Advisor - Backend API Server
 * 
 * A comprehensive backend for the AI Career Path Advisor application.
 * Features:
 * - LLM Rotation System with 10 providers for resilient AI inference
 * - Neon PostgreSQL for data persistence
 * - JWT-based authentication
 * - PDF resume parsing
 * - RESTful API design
 * - Sentry error tracking
 * - Mailgun email service
 * - Zod input validation
 * 
 * LLM Providers (in rotation order):
 * 1. GitHub Models (GPT-4.1) - Primary
 * 2. GPT-OSS 120B Cloud (Ollama)
 * 3. GPT-OSS 20B Cloud (Ollama)
 * 4. DeepSeek V3.1 671B Cloud (Ollama)
 * 5. Qwen3 Coder 480B Cloud (Ollama)
 * 6. Qwen3 VL 235B Cloud (Ollama)
 * 7. MiniMax M2 Cloud (Ollama)
 * 8. GLM 4.6 Cloud (Ollama)
 * 9. Gemini 3 Flash Preview Cloud (Ollama)
 * 10. Llama 3.2 1B (Ollama Local Fallback)
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

// Import configurations
const { initializeDatabase, isConnected: isDBConnected } = require('./config/db');
const { initializeAI, isAIAvailable, getRotationStatus, resetAllLimits } = require('./config/github-models');
const { initializeGemini, isGeminiAvailable } = require('./services/geminiService');

// Import middleware
const { sanitize } = require('./middleware/validation');
const { errorHandler, notFoundHandler, circuitBreakers } = require('./middleware/errorHandler');
const {
    securityScanner,
    bruteForceProtection,
    tokenRateLimit,
    requestFingerprint,
    secureHeaders,
    getSecurityReport
} = require('./middleware/guardrails');
const { checkDatabaseHealth, getQueryStats } = require('./config/dbSecurity');

// Import services
const { initSentry, sentryRequestHandler, sentryErrorHandler, captureError, flush } = require('./services/sentryService');

// Import routes
const authRoutes = require('./routes/auth');
const careerRoutes = require('./routes/career');
const learningRoutes = require('./routes/learning');
const skillsRoutes = require('./routes/skills');
const jobsRoutes = require('./routes/jobs');
const jobSearchRoutes = require('./routes/jobSearch');

// Import job scheduler
const jobScheduler = require('./services/jobScheduler');

// Validate required third-party keys are supplied via environment variables
if (!process.env.ELEVENLABS_API_KEY) {
    console.warn('ELEVENLABS_API_KEY is not set. Voice features may be limited.');
}

if (!process.env.DID_API_KEY) {
    console.warn('DID_API_KEY is not set. Avatar/video features may be limited.');
}

// Azure Speech TTS (fallback when ElevenLabs quota exceeded)
if (!process.env.AZURE_SPEECH_KEY) {
    console.warn('AZURE_SPEECH_KEY is not set. Azure speech fallback is disabled.');
}
process.env.AZURE_SPEECH_REGION = process.env.AZURE_SPEECH_REGION || 'centralindia';

// Create Express app
const app = express();
const PORT = process.env.PORT || 3000;

// ===========================================
// Initialize Sentry (FIRST - before other middleware)
// ===========================================
initSentry(app);

// Use Sentry request handler (MUST be first middleware)
app.use(sentryRequestHandler());

// ===========================================
// Middleware Configuration
// ===========================================

// Security headers (enhanced)
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'", "https://api.mailgun.net", "https://sentry.io"]
        }
    }
}));

// CORS configuration - Dynamic origin for development
const allowedOrigins = process.env.FRONTEND_URL 
    ? [process.env.FRONTEND_URL] 
    : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:5176', 'http://localhost:3001', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174', 'http://127.0.0.1:5175'];

app.use(cors({
    origin: function(origin, callback) {
        // Allow requests with no origin (mobile apps, curl, etc)
        if (!origin) return callback(null, true);
        
        // Check if origin matches allowed patterns
        if (allowedOrigins.includes(origin) || origin.match(/^http:\/\/localhost:\d+$/)) {
            return callback(null, true);
        }
        
        callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

// Request logging
app.use(morgan('dev'));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Global input sanitization
app.use(sanitize);

// Security headers
app.use(secureHeaders);

// Request fingerprinting
app.use(requestFingerprint);

// Security scanner (SQL injection, XSS, prompt injection detection)
app.use(securityScanner({
    checkSQL: true,
    checkXSS: true,
    checkPromptInjection: true,
    checkPathTraversal: true,
    checkFieldSizes: true,
    logThreats: true
}));

// Token-based rate limiting (per auth token)
app.use(tokenRateLimit({ maxRequests: 200, windowMs: 60000 }));

// Rate limiting (per IP)
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200, // limit each IP to 200 requests per windowMs
    message: {
        error: 'Too many requests',
        message: 'Please try again after 15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false
});
app.use('/api/', limiter);

// Stricter rate limit for auth endpoints
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20, // 20 attempts per 15 minutes
    message: {
        error: 'Too many authentication attempts',
        message: 'Please try again after 15 minutes'
    }
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// ===========================================
// Routes
// ===========================================

// Health check endpoint
app.get('/', (req, res) => {
    const rotationStatus = getRotationStatus();
    res.json({
        name: 'AI Career Advisor API',
        version: '2.0.0',
        status: 'running',
        timestamp: new Date().toISOString(),
        services: {
            database: isDBConnected() ? 'connected (Neon PostgreSQL)' : 'demo mode',
            ai: {
                status: isAIAvailable() ? 'connected' : 'initializing',
                currentProvider: rotationStatus.currentProvider,
                totalProviders: 10,
                rotationType: 'Cascading Failover'
            },
            email: 'Mailgun',
            errorTracking: 'Sentry'
        }
    });
});

// API status endpoint
app.get('/api/status', (req, res) => {
    const rotationStatus = getRotationStatus();
    res.json({
        status: 'ok',
        database: {
            type: 'Neon PostgreSQL',
            connected: isDBConnected()
        },
        ai: {
            type: 'LLM Rotation System',
            currentProvider: rotationStatus.currentProvider,
            totalProviders: rotationStatus.providers.length,
            stats: {
                totalRequests: rotationStatus.stats.totalRequests,
                successfulRequests: rotationStatus.stats.successfulRequests,
                rateLimitHits: rotationStatus.stats.rateLimitHits,
                rotations: rotationStatus.stats.rotations,
                fullCycles: rotationStatus.stats.fullCycles
            }
        },
        circuitBreakers: {
            ai: circuitBreakers.ai.getState(),
            github: circuitBreakers.github.getState(),
            email: circuitBreakers.email.getState()
        },
        features: {
            careerAnalysis: true,
            resumeParsing: true,
            advancedResumeParsing: true,
            authentication: true,
            chat: true,
            llmRotation: true,
            offlineFallback: true,
            skillVerification: true,
            jobTracking: true,
            globalMarket: true,
            realTimeJobs: true,
            emailNotifications: true,
            errorTracking: true
        }
    });
});

// LLM Rotation status endpoint
app.get('/api/llm/status', (req, res) => {
    res.json(getRotationStatus());
});

// Reset LLM rate limits (admin endpoint)
app.post('/api/llm/reset', (req, res) => {
    resetAllLimits();
    res.json({
        success: true,
        message: 'All LLM rate limits have been reset',
        status: getRotationStatus()
    });
});

// Security status endpoint
app.get('/api/security/status', async (req, res) => {
    try {
        const dbHealth = await checkDatabaseHealth();
        const queryStats = getQueryStats();
        const securityReport = getSecurityReport();

        res.json({
            success: true,
            security: {
                ...securityReport,
                guardrails: {
                    sqlInjectionProtection: true,
                    xssProtection: true,
                    promptInjectionGuard: true,
                    pathTraversalProtection: true,
                    bruteForceProtection: true,
                    rateLimiting: true,
                    tokenRateLimiting: true
                }
            },
            database: {
                health: dbHealth,
                queryStats
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Mount route handlers
app.use('/api/auth', authRoutes);
app.use('/api/career', careerRoutes);
app.use('/api/learn', learningRoutes);
app.use('/api/skills', skillsRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/job-search', jobSearchRoutes);

// ===========================================
// Error Handling
// ===========================================

// Sentry error handler (MUST be before other error handlers)
app.use(sentryErrorHandler());

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

// ===========================================
// Server Startup
// ===========================================

async function startServer() {
    console.log('\n🚀 Starting AI Career Advisor Backend...\n');
    console.log('━'.repeat(60));

    // Initialize services
    console.log('\n📦 Initializing services...\n');

    // Initialize AI with LLM Rotation
    initializeAI();
    
    // Initialize Gemini AI (for ATS Resume & Resume Parsing)
    initializeGemini();

    // Initialize Neon PostgreSQL
    await initializeDatabase();

    // Initialize Job Scheduler (scraping and notifications)
    try {
        await jobScheduler.initializeScheduler();
        console.log('   ✅ Job Scheduler initialized');
    } catch (err) {
        console.warn('   ⚠️ Job Scheduler initialization failed:', err.message);
    }

    console.log('\n' + '━'.repeat(60));
    console.log('\n🔄 LLM Rotation System Active:');
    console.log('   Priority order for failover:');
    console.log('   1. GitHub Models GPT-4.1 (Primary)');
    console.log('   2. GPT-OSS 120B Cloud');
    console.log('   3. GPT-OSS 20B Cloud');
    console.log('   4. DeepSeek V3.1 671B Cloud');
    console.log('   5. Qwen3 Coder 480B Cloud');
    console.log('   6. Qwen3 VL 235B Cloud');
    console.log('   7. MiniMax M2 Cloud');
    console.log('   8. GLM 4.6 Cloud');
    console.log('   9. Gemini 3 Flash Preview Cloud');
    console.log('   10. Llama 3.2 1B (Fallback)');

    console.log('\n' + '━'.repeat(60));

    // Start server
    app.listen(PORT, () => {
        console.log(`\n✨ Server is running on port ${PORT}`);
        console.log(`   Local:   http://localhost:${PORT}`);
        console.log(`   API:     http://localhost:${PORT}/api/status`);
        console.log(`   LLM:     http://localhost:${PORT}/api/llm/status`);
        console.log('\n📝 Core Services:');
        console.log('   ✅ Sentry Error Tracking');
        console.log('   ✅ Mailgun Email Service');
        console.log('   ✅ Zod Input Validation');
        console.log('   ✅ DOMPurify XSS Protection');
        console.log('   ✅ Circuit Breaker Pattern');
        console.log('\n📝 Available Endpoints:');
        console.log('   POST /api/auth/register  - User registration');
        console.log('   POST /api/auth/login     - User login');
        console.log('   GET  /api/auth/me        - Get current user');
        console.log('   PUT  /api/auth/profile   - Update profile');
        console.log('   POST /api/career/analyze - Analyze career (LLM Rotation)');
        console.log('   GET  /api/career/paths   - Get saved career paths');
        console.log('   POST /api/career/chat    - Chat with AI (LLM Rotation)');
        console.log('   GET  /api/career/resources - Get learning resources');
        console.log('   POST /api/career/jobs-aggregate - Real-time job search');
        console.log('   POST /api/career/salary-local - Country-specific salaries');
        console.log('   GET  /api/job-search/countries - Available countries');
        console.log('   GET  /api/job-search/filters   - Filter options');
        console.log('   GET  /api/job-search/trending  - Trending roles');
        console.log('   POST /api/job-search/search    - Real-time job search');
        console.log('   POST /api/job-search/with-market-intel - Jobs + Market Data');
        console.log('   GET  /api/learn/languages - Get supported languages');
        console.log('   POST /api/learn/generate - Generate learning content');
        console.log('   POST /api/learn/audio    - Generate audio');
        console.log('   GET  /api/llm/status     - LLM rotation status');
        console.log('   POST /api/llm/reset      - Reset rate limits');
        console.log('\n' + '━'.repeat(60) + '\n');
    });
}

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception:', err);
    captureError(err, { type: 'uncaughtException' });
    flush(2000).then(() => process.exit(1));
});

process.on('unhandledRejection', (err) => {
    console.error('❌ Unhandled Rejection:', err);
    captureError(err, { type: 'unhandledRejection' });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('📴 SIGTERM received. Shutting down gracefully...');
    await flush(2000);
    process.exit(0);
});

// Start the server
startServer();

module.exports = app;
