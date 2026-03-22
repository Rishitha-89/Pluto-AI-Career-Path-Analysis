const { Pool } = require('pg');

// Neon PostgreSQL Configuration
const connectionString = process.env.DATABASE_URL || "";

let pool = null;

/**
 * Initialize PostgreSQL connection pool
 */
async function initializeDatabase() {
    if (!connectionString) {
        console.warn("⚠️  DATABASE_URL not set - running in demo mode without database");
        return null;
    }

    try {
        pool = new Pool({
            connectionString,
            ssl: {
                rejectUnauthorized: false
            },
            max: 10,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 10000
        });

        // Test connection
        const client = await pool.connect();
        console.log("✅ Connected to Neon PostgreSQL");

        // Create tables if they don't exist
        await createTables(client);

        client.release();
        return pool;
    } catch (error) {
        console.error("❌ PostgreSQL connection failed:", error.message);
        return null;
    }
}

/**
 * Create database tables
 */
async function createTables(client) {
    try {
        // Users table
        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                email VARCHAR(255) UNIQUE NOT NULL,
                name VARCHAR(255) NOT NULL,
                password VARCHAR(255) NOT NULL,
                github VARCHAR(255),
                skills TEXT[] DEFAULT '{}',
                interests TEXT[] DEFAULT '{}',
                resume_uploaded BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("   📦 Table ready: users");

        // Career paths table
        await client.query(`
            CREATE TABLE IF NOT EXISTS career_paths (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID REFERENCES users(id) ON DELETE CASCADE,
                input JSONB NOT NULL,
                analysis JSONB NOT NULL,
                progress JSONB DEFAULT '{"currentWeek": 0, "completedTasks": [], "startedAt": null}',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("   📦 Table ready: career_paths");

        // Learning progress table
        await client.query(`
            CREATE TABLE IF NOT EXISTS learning_progress (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID REFERENCES users(id) ON DELETE CASCADE,
                career_path_id UUID REFERENCES career_paths(id) ON DELETE CASCADE,
                week_number INTEGER NOT NULL,
                task_id VARCHAR(255) NOT NULL,
                completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("   📦 Table ready: learning_progress");

        // ATS resumes table
        await client.query(`
            CREATE TABLE IF NOT EXISTS ats_resumes (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID REFERENCES users(id) ON DELETE CASCADE,
                resume JSONB NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("   📦 Table ready: ats_resumes");

        // Job listings table (scraped jobs from all sources)
        await client.query(`
            CREATE TABLE IF NOT EXISTS job_listings (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                external_id VARCHAR(255),
                source VARCHAR(50) NOT NULL,
                title VARCHAR(500) NOT NULL,
                company VARCHAR(255) NOT NULL,
                company_logo TEXT,
                location VARCHAR(255),
                country VARCHAR(10) DEFAULT 'US',
                salary_min INTEGER,
                salary_max INTEGER,
                currency VARCHAR(10) DEFAULT 'USD',
                job_type VARCHAR(50) DEFAULT 'full-time',
                work_mode VARCHAR(20) DEFAULT 'onsite',
                experience_level VARCHAR(50),
                skills JSONB DEFAULT '[]',
                description TEXT,
                requirements TEXT,
                benefits TEXT,
                apply_url TEXT NOT NULL,
                posted_date TIMESTAMP,
                scraped_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                expires_at TIMESTAMP,
                priority_score INTEGER DEFAULT 50,
                is_active BOOLEAN DEFAULT TRUE,
                view_count INTEGER DEFAULT 0,
                apply_count INTEGER DEFAULT 0,
                UNIQUE(external_id, source)
            )
        `);
        console.log("   📦 Table ready: job_listings");

        // Saved jobs table (user bookmarks)
        await client.query(`
            CREATE TABLE IF NOT EXISTS saved_jobs (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID REFERENCES users(id) ON DELETE CASCADE,
                job_id UUID REFERENCES job_listings(id) ON DELETE CASCADE,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, job_id)
            )
        `);
        console.log("   📦 Table ready: saved_jobs");

        // Job alerts table (user subscriptions for job notifications)
        await client.query(`
            CREATE TABLE IF NOT EXISTS job_alerts (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID REFERENCES users(id) ON DELETE CASCADE,
                name VARCHAR(255),
                role_query VARCHAR(255) NOT NULL,
                filters JSONB DEFAULT '{}',
                frequency VARCHAR(20) DEFAULT 'daily',
                is_active BOOLEAN DEFAULT TRUE,
                last_sent_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("   📦 Table ready: job_alerts");

        // User job preferences and notification settings (add columns if not exist)
        await client.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='job_preferences') THEN
                    ALTER TABLE users ADD COLUMN job_preferences JSONB DEFAULT '{"countries": ["US"], "work_modes": ["remote", "hybrid", "onsite"], "experience_levels": [], "salary_min": null, "salary_max": null}';
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='notification_settings') THEN
                    ALTER TABLE users ADD COLUMN notification_settings JSONB DEFAULT '{"email_job_matches": true, "email_instant_high_match": true, "email_daily_digest": true, "email_weekly_summary": true, "email_saved_job_updates": true, "digest_time": "09:00", "timezone": "UTC"}';
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='last_active_at') THEN
                    ALTER TABLE users ADD COLUMN last_active_at TIMESTAMP;
                END IF;
            END $$;
        `);
        console.log("   📦 Users table extended with job preferences");

        // Scrape history table (track scraping runs)
        await client.query(`
            CREATE TABLE IF NOT EXISTS scrape_history (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                source VARCHAR(50) NOT NULL,
                role_query VARCHAR(255),
                country VARCHAR(10),
                jobs_found INTEGER DEFAULT 0,
                jobs_new INTEGER DEFAULT 0,
                jobs_updated INTEGER DEFAULT 0,
                duration_ms INTEGER,
                status VARCHAR(20) DEFAULT 'completed',
                error_message TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("   📦 Table ready: scrape_history");

        // Security audit log table
        await client.query(`
            CREATE TABLE IF NOT EXISTS security_audit_log (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                event_type VARCHAR(50) NOT NULL,
                user_id UUID REFERENCES users(id) ON DELETE SET NULL,
                ip_address VARCHAR(45),
                user_agent TEXT,
                endpoint VARCHAR(255),
                method VARCHAR(10),
                status_code INTEGER,
                details JSONB DEFAULT '{}',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("   📦 Table ready: security_audit_log");

        // Failed login attempts table (persistent)
        await client.query(`
            CREATE TABLE IF NOT EXISTS login_attempts (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                email VARCHAR(255),
                ip_address VARCHAR(45),
                user_agent TEXT,
                success BOOLEAN DEFAULT FALSE,
                failure_reason VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("   📦 Table ready: login_attempts");

        // API rate limit tracking (persistent for analytics)
        await client.query(`
            CREATE TABLE IF NOT EXISTS rate_limit_events (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ip_address VARCHAR(45),
                endpoint VARCHAR(255),
                blocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("   📦 Table ready: rate_limit_events");

        // Create index for faster lookups
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_career_paths_user_id ON career_paths(user_id)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_ats_resumes_user_id ON ats_resumes(user_id)
        `);
        
        // Security indexes
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_security_audit_user_id ON security_audit_log(user_id)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_security_audit_created_at ON security_audit_log(created_at DESC)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_security_audit_event_type ON security_audit_log(event_type)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON login_attempts(email)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts(ip_address)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_login_attempts_created_at ON login_attempts(created_at DESC)
        `);
        
        // Job listings indexes for fast search
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_job_listings_source ON job_listings(source)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_job_listings_country ON job_listings(country)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_job_listings_work_mode ON job_listings(work_mode)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_job_listings_posted_date ON job_listings(posted_date DESC)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_job_listings_is_active ON job_listings(is_active)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_job_listings_skills ON job_listings USING GIN(skills)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_saved_jobs_user_id ON saved_jobs(user_id)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_job_alerts_user_id ON job_alerts(user_id)
        `);

        // Add password constraints (if column allows)
        console.log("   🔒 Security tables and indexes created");

    } catch (error) {
        console.error("Error creating tables:", error.message);
        throw error;
    }
}

/**
 * Get the pool instance
 */
function getPool() {
    return pool;
}

/**
 * Check if database is connected
 */
function isConnected() {
    return pool !== null;
}

/**
 * Execute a query
 */
async function query(text, params) {
    if (!pool) {
        throw new Error("Database not connected");
    }
    return pool.query(text, params);
}

/**
 * Get a client from the pool
 */
async function getClient() {
    if (!pool) {
        throw new Error("Database not connected");
    }
    return pool.connect();
}

/**
 * Close the pool
 */
async function closePool() {
    if (pool) {
        await pool.end();
        pool = null;
    }
}

module.exports = {
    initializeDatabase,
    getPool,
    isConnected,
    query,
    getClient,
    closePool
};
