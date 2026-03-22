/**
 * Job Application Tracking Service
 * 
 * Tracks job applications, interviews, and outcomes for users.
 * Provides analytics on application success rates.
 */

const { query, isConnected } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

// In-memory store for demo mode
const demoApplications = new Map();

// Application status enum
const APPLICATION_STATUS = {
    SAVED: 'saved',           // Job saved for later
    APPLIED: 'applied',       // Application submitted
    SCREENING: 'screening',   // Initial screening/HR call
    INTERVIEW: 'interview',   // Technical/behavioral interview
    FINAL: 'final',          // Final round
    OFFER: 'offer',          // Received offer
    ACCEPTED: 'accepted',     // Accepted offer
    REJECTED: 'rejected',     // Rejected at any stage
    WITHDRAWN: 'withdrawn'    // User withdrew application
};

// Interview types
const INTERVIEW_TYPES = {
    PHONE_SCREEN: 'phone_screen',
    TECHNICAL: 'technical',
    BEHAVIORAL: 'behavioral',
    SYSTEM_DESIGN: 'system_design',
    CODING: 'coding',
    ONSITE: 'onsite',
    FINAL: 'final',
    HR: 'hr'
};

/**
 * Initialize job tracking tables
 */
async function initJobTrackingTables(client) {
    try {
        // Job applications table
        await client.query(`
            CREATE TABLE IF NOT EXISTS job_applications (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID REFERENCES users(id) ON DELETE CASCADE,
                company VARCHAR(255) NOT NULL,
                position VARCHAR(255) NOT NULL,
                job_url TEXT,
                location VARCHAR(255),
                salary_min INTEGER,
                salary_max INTEGER,
                currency VARCHAR(10) DEFAULT 'USD',
                job_type VARCHAR(50),
                status VARCHAR(50) DEFAULT 'saved',
                applied_date DATE,
                source VARCHAR(100),
                notes TEXT,
                skills_match JSONB,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("   📦 Table ready: job_applications");

        // Interviews table
        await client.query(`
            CREATE TABLE IF NOT EXISTS job_interviews (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                application_id UUID REFERENCES job_applications(id) ON DELETE CASCADE,
                user_id UUID REFERENCES users(id) ON DELETE CASCADE,
                interview_type VARCHAR(50) NOT NULL,
                scheduled_at TIMESTAMP,
                duration_minutes INTEGER,
                interviewer_name VARCHAR(255),
                interviewer_role VARCHAR(255),
                status VARCHAR(50) DEFAULT 'scheduled',
                notes TEXT,
                feedback TEXT,
                rating INTEGER CHECK (rating >= 1 AND rating <= 5),
                questions JSONB,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("   📦 Table ready: job_interviews");

        // Application timeline/history table
        await client.query(`
            CREATE TABLE IF NOT EXISTS application_timeline (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                application_id UUID REFERENCES job_applications(id) ON DELETE CASCADE,
                status VARCHAR(50) NOT NULL,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("   📦 Table ready: application_timeline");

        // Indexes
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_job_applications_user_id ON job_applications(user_id)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_job_applications_status ON job_applications(status)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_job_interviews_application_id ON job_interviews(application_id)
        `);

    } catch (error) {
        console.error("Error creating job tracking tables:", error.message);
        throw error;
    }
}

/**
 * Create a new job application
 */
async function createApplication(userId, applicationData) {
    const id = uuidv4();
    const now = new Date().toISOString();

    const application = {
        id,
        userId,
        company: applicationData.company,
        position: applicationData.position,
        jobUrl: applicationData.jobUrl || null,
        location: applicationData.location || null,
        salaryMin: applicationData.salaryMin || null,
        salaryMax: applicationData.salaryMax || null,
        currency: applicationData.currency || 'USD',
        jobType: applicationData.jobType || 'full-time',
        status: applicationData.status || APPLICATION_STATUS.SAVED,
        appliedDate: applicationData.appliedDate || null,
        source: applicationData.source || null,
        notes: applicationData.notes || null,
        skillsMatch: applicationData.skillsMatch || null,
        createdAt: now,
        updatedAt: now
    };

    if (isConnected()) {
        await query(
            `INSERT INTO job_applications 
             (id, user_id, company, position, job_url, location, salary_min, salary_max, 
              currency, job_type, status, applied_date, source, notes, skills_match, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW(), NOW())`,
            [id, userId, application.company, application.position, application.jobUrl,
                application.location, application.salaryMin, application.salaryMax,
                application.currency, application.jobType, application.status,
                application.appliedDate, application.source, application.notes,
                JSON.stringify(application.skillsMatch)]
        );

        // Add to timeline
        await addTimelineEntry(id, application.status, 'Application created');
    } else {
        // Demo mode
        demoApplications.set(id, application);
    }

    return application;
}

/**
 * Update application status
 */
async function updateApplicationStatus(applicationId, userId, newStatus, notes = null) {
    if (!Object.values(APPLICATION_STATUS).includes(newStatus)) {
        throw new Error(`Invalid status: ${newStatus}`);
    }

    if (isConnected()) {
        const result = await query(
            `UPDATE job_applications 
             SET status = $1, notes = COALESCE($2, notes), updated_at = NOW()
             WHERE id = $3 AND user_id = $4
             RETURNING *`,
            [newStatus, notes, applicationId, userId]
        );

        if (result.rows.length === 0) {
            throw new Error('Application not found');
        }

        // Add to timeline
        await addTimelineEntry(applicationId, newStatus, notes);

        return result.rows[0];
    } else {
        // Demo mode
        const app = demoApplications.get(applicationId);
        if (!app || app.userId !== userId) {
            throw new Error('Application not found');
        }
        app.status = newStatus;
        app.updatedAt = new Date().toISOString();
        if (notes) app.notes = notes;
        return app;
    }
}

/**
 * Add timeline entry
 */
async function addTimelineEntry(applicationId, status, notes = null) {
    if (isConnected()) {
        await query(
            `INSERT INTO application_timeline (application_id, status, notes)
             VALUES ($1, $2, $3)`,
            [applicationId, status, notes]
        );
    }
}

/**
 * Get all applications for a user
 */
async function getUserApplications(userId, filters = {}) {
    if (isConnected()) {
        let queryStr = `
            SELECT * FROM job_applications 
            WHERE user_id = $1
        `;
        const params = [userId];
        let paramIndex = 2;

        if (filters.status) {
            queryStr += ` AND status = $${paramIndex}`;
            params.push(filters.status);
            paramIndex++;
        }

        if (filters.company) {
            queryStr += ` AND company ILIKE $${paramIndex}`;
            params.push(`%${filters.company}%`);
            paramIndex++;
        }

        queryStr += ` ORDER BY updated_at DESC`;

        if (filters.limit) {
            queryStr += ` LIMIT $${paramIndex}`;
            params.push(filters.limit);
        }

        const result = await query(queryStr, params);
        return result.rows;
    } else {
        // Demo mode
        let applications = Array.from(demoApplications.values())
            .filter(app => app.userId === userId);

        if (filters.status) {
            applications = applications.filter(app => app.status === filters.status);
        }

        if (filters.company) {
            applications = applications.filter(app =>
                app.company.toLowerCase().includes(filters.company.toLowerCase())
            );
        }

        return applications.sort((a, b) =>
            new Date(b.updatedAt) - new Date(a.updatedAt)
        );
    }
}

/**
 * Get application by ID
 */
async function getApplicationById(applicationId, userId) {
    if (isConnected()) {
        const result = await query(
            `SELECT a.*, 
                    json_agg(DISTINCT t.*) as timeline,
                    json_agg(DISTINCT i.*) as interviews
             FROM job_applications a
             LEFT JOIN application_timeline t ON a.id = t.application_id
             LEFT JOIN job_interviews i ON a.id = i.application_id
             WHERE a.id = $1 AND a.user_id = $2
             GROUP BY a.id`,
            [applicationId, userId]
        );
        return result.rows[0] || null;
    } else {
        return demoApplications.get(applicationId) || null;
    }
}

/**
 * Delete application
 */
async function deleteApplication(applicationId, userId) {
    if (isConnected()) {
        const result = await query(
            `DELETE FROM job_applications WHERE id = $1 AND user_id = $2 RETURNING id`,
            [applicationId, userId]
        );
        return result.rows.length > 0;
    } else {
        const app = demoApplications.get(applicationId);
        if (app && app.userId === userId) {
            demoApplications.delete(applicationId);
            return true;
        }
        return false;
    }
}

/**
 * Add interview to application
 */
async function addInterview(applicationId, userId, interviewData) {
    const id = uuidv4();

    const interview = {
        id,
        applicationId,
        userId,
        interviewType: interviewData.type || INTERVIEW_TYPES.TECHNICAL,
        scheduledAt: interviewData.scheduledAt,
        durationMinutes: interviewData.duration || 60,
        interviewerName: interviewData.interviewerName || null,
        interviewerRole: interviewData.interviewerRole || null,
        status: 'scheduled',
        notes: interviewData.notes || null,
        questions: interviewData.questions || null,
        createdAt: new Date().toISOString()
    };

    if (isConnected()) {
        await query(
            `INSERT INTO job_interviews 
             (id, application_id, user_id, interview_type, scheduled_at, duration_minutes,
              interviewer_name, interviewer_role, status, notes, questions)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [id, applicationId, userId, interview.interviewType, interview.scheduledAt,
                interview.durationMinutes, interview.interviewerName, interview.interviewerRole,
                interview.status, interview.notes, JSON.stringify(interview.questions)]
        );

        // Update application status to interview if needed
        await query(
            `UPDATE job_applications SET status = 'interview', updated_at = NOW()
             WHERE id = $1 AND status IN ('applied', 'screening')`,
            [applicationId]
        );
    }

    return interview;
}

/**
 * Update interview with feedback
 */
async function updateInterview(interviewId, userId, updateData) {
    if (isConnected()) {
        const result = await query(
            `UPDATE job_interviews 
             SET status = COALESCE($1, status),
                 feedback = COALESCE($2, feedback),
                 rating = COALESCE($3, rating),
                 notes = COALESCE($4, notes)
             WHERE id = $5 AND user_id = $6
             RETURNING *`,
            [updateData.status, updateData.feedback, updateData.rating,
                updateData.notes, interviewId, userId]
        );
        return result.rows[0] || null;
    }
    return null;
}

/**
 * Get application analytics for a user
 */
async function getApplicationAnalytics(userId) {
    if (isConnected()) {
        // Status breakdown
        const statusResult = await query(
            `SELECT status, COUNT(*) as count 
             FROM job_applications 
             WHERE user_id = $1 
             GROUP BY status`,
            [userId]
        );

        // Response rate (applications that got past 'applied' status)
        const responseResult = await query(
            `SELECT 
                COUNT(*) FILTER (WHERE status NOT IN ('saved', 'applied')) as responded,
                COUNT(*) FILTER (WHERE status != 'saved') as total_applied
             FROM job_applications 
             WHERE user_id = $1`,
            [userId]
        );

        // Success rate (offers received)
        const successResult = await query(
            `SELECT 
                COUNT(*) FILTER (WHERE status IN ('offer', 'accepted')) as offers,
                COUNT(*) as total
             FROM job_applications 
             WHERE user_id = $1 AND status != 'saved'`,
            [userId]
        );

        // Applications over time (last 30 days)
        const timelineResult = await query(
            `SELECT DATE(created_at) as date, COUNT(*) as count
             FROM job_applications
             WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '30 days'
             GROUP BY DATE(created_at)
             ORDER BY date`,
            [userId]
        );

        // Top companies applied to
        const companiesResult = await query(
            `SELECT company, COUNT(*) as count
             FROM job_applications
             WHERE user_id = $1
             GROUP BY company
             ORDER BY count DESC
             LIMIT 10`,
            [userId]
        );

        const responded = parseInt(responseResult.rows[0]?.responded || 0);
        const totalApplied = parseInt(responseResult.rows[0]?.total_applied || 0);
        const offers = parseInt(successResult.rows[0]?.offers || 0);
        const total = parseInt(successResult.rows[0]?.total || 0);

        return {
            totalApplications: statusResult.rows.reduce((sum, r) => sum + parseInt(r.count), 0),
            statusBreakdown: statusResult.rows.reduce((acc, r) => {
                acc[r.status] = parseInt(r.count);
                return acc;
            }, {}),
            responseRate: totalApplied > 0 ? Math.round((responded / totalApplied) * 100) : 0,
            successRate: total > 0 ? Math.round((offers / total) * 100) : 0,
            applicationsTimeline: timelineResult.rows,
            topCompanies: companiesResult.rows,
            averageTimeToResponse: null, // Would need more complex calculation
            insights: generateInsights(statusResult.rows, responded, totalApplied, offers)
        };
    } else {
        // Demo mode - return mock analytics
        const apps = Array.from(demoApplications.values()).filter(a => a.userId === userId);
        const statusCounts = {};
        apps.forEach(a => {
            statusCounts[a.status] = (statusCounts[a.status] || 0) + 1;
        });

        return {
            totalApplications: apps.length,
            statusBreakdown: statusCounts,
            responseRate: 45,
            successRate: 12,
            applicationsTimeline: [],
            topCompanies: [],
            insights: ['Start tracking your applications to get personalized insights!']
        };
    }
}

/**
 * Generate insights from analytics
 */
function generateInsights(statusData, responded, totalApplied, offers) {
    const insights = [];

    if (totalApplied < 10) {
        insights.push('💡 Tip: Apply to more positions. Most successful job seekers apply to 10-20 jobs per week.');
    }

    if (totalApplied > 0) {
        const responseRate = (responded / totalApplied) * 100;
        if (responseRate < 30) {
            insights.push('📝 Your response rate is below average. Consider tailoring your resume for each application.');
        } else if (responseRate > 50) {
            insights.push('🎯 Great response rate! Your resume is resonating with employers.');
        }
    }

    if (offers > 0) {
        insights.push(`🎉 Congratulations on receiving ${offers} offer(s)! You're doing great.`);
    }

    const rejections = statusData.find(s => s.status === 'rejected');
    if (rejections && parseInt(rejections.count) > 5) {
        insights.push('🔄 Multiple rejections are normal. Use each as a learning opportunity and keep going!');
    }

    return insights;
}

/**
 * Get upcoming interviews
 */
async function getUpcomingInterviews(userId, days = 7) {
    if (isConnected()) {
        const result = await query(
            `SELECT i.*, a.company, a.position
             FROM job_interviews i
             JOIN job_applications a ON i.application_id = a.id
             WHERE i.user_id = $1 
               AND i.scheduled_at >= NOW()
               AND i.scheduled_at <= NOW() + INTERVAL '${days} days'
               AND i.status = 'scheduled'
             ORDER BY i.scheduled_at ASC`,
            [userId]
        );
        return result.rows;
    }
    return [];
}

module.exports = {
    APPLICATION_STATUS,
    INTERVIEW_TYPES,
    initJobTrackingTables,
    createApplication,
    updateApplicationStatus,
    getUserApplications,
    getApplicationById,
    deleteApplication,
    addInterview,
    updateInterview,
    getApplicationAnalytics,
    getUpcomingInterviews
};
