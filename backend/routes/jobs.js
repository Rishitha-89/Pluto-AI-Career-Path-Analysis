/**
 * Job Tracking API Routes
 * 
 * Handles job application tracking, interviews, and analytics.
 */

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { rateLimit } = require('../middleware/routeSecurity');
const {
    APPLICATION_STATUS,
    INTERVIEW_TYPES,
    createApplication,
    updateApplicationStatus,
    getUserApplications,
    getApplicationById,
    deleteApplication,
    addInterview,
    updateInterview,
    getApplicationAnalytics,
    getUpcomingInterviews
} = require('../services/jobTracking');

/**
 * GET /api/jobs/status-types
 * Get available application status types
 */
router.get('/status-types', (req, res) => {
    res.json({
        success: true,
        statuses: Object.entries(APPLICATION_STATUS).map(([key, value]) => ({
            id: value,
            label: key.charAt(0) + key.slice(1).toLowerCase().replace('_', ' ')
        })),
        interviewTypes: Object.entries(INTERVIEW_TYPES).map(([key, value]) => ({
            id: value,
            label: key.split('_').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ')
        }))
    });
});

/**
 * GET /api/jobs/applications
 * Get all job applications for the authenticated user
 */
router.get('/applications', authenticateToken, async (req, res) => {
    try {
        const { status, company, limit } = req.query;

        const filters = {};
        if (status) filters.status = status;
        if (company) filters.company = company;
        if (limit) filters.limit = parseInt(limit);

        const applications = await getUserApplications(req.user.id, filters);

        res.json({
            success: true,
            count: applications.length,
            applications
        });
    } catch (error) {
        console.error('Error getting applications:', error);
        res.status(500).json({ error: 'Failed to get applications' });
    }
});

/**
 * POST /api/jobs/applications
 * Create a new job application
 */
router.post('/applications', 
    authenticateToken, 
    rateLimit('jobs'),
    async (req, res) => {
    try {
        const { company, position, jobUrl, location, salaryMin, salaryMax, 
                currency, jobType, source, notes, skillsMatch } = req.body;

        if (!company || !position) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Company and position are required'
            });
        }

        const application = await createApplication(req.user.id, {
            company,
            position,
            jobUrl,
            location,
            salaryMin,
            salaryMax,
            currency,
            jobType,
            source,
            notes,
            skillsMatch
        });

        res.status(201).json({
            success: true,
            message: 'Application created successfully',
            application
        });
    } catch (error) {
        console.error('Error creating application:', error);
        res.status(500).json({ error: 'Failed to create application' });
    }
});

/**
 * GET /api/jobs/applications/:id
 * Get a specific application with timeline and interviews
 */
router.get('/applications/:id', authenticateToken, async (req, res) => {
    try {
        const application = await getApplicationById(req.params.id, req.user.id);

        if (!application) {
            return res.status(404).json({
                error: 'Not found',
                message: 'Application not found'
            });
        }

        res.json({
            success: true,
            application
        });
    } catch (error) {
        console.error('Error getting application:', error);
        res.status(500).json({ error: 'Failed to get application' });
    }
});

/**
 * PATCH /api/jobs/applications/:id/status
 * Update application status
 */
router.patch('/applications/:id/status', authenticateToken, async (req, res) => {
    try {
        const { status, notes } = req.body;

        if (!status) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Status is required'
            });
        }

        const application = await updateApplicationStatus(
            req.params.id,
            req.user.id,
            status,
            notes
        );

        res.json({
            success: true,
            message: 'Status updated successfully',
            application
        });
    } catch (error) {
        console.error('Error updating application status:', error);
        if (error.message === 'Application not found') {
            return res.status(404).json({ error: error.message });
        }
        res.status(500).json({ error: 'Failed to update application status' });
    }
});

/**
 * DELETE /api/jobs/applications/:id
 * Delete an application
 */
router.delete('/applications/:id', authenticateToken, async (req, res) => {
    try {
        const deleted = await deleteApplication(req.params.id, req.user.id);

        if (!deleted) {
            return res.status(404).json({
                error: 'Not found',
                message: 'Application not found'
            });
        }

        res.json({
            success: true,
            message: 'Application deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting application:', error);
        res.status(500).json({ error: 'Failed to delete application' });
    }
});

/**
 * POST /api/jobs/applications/:id/interviews
 * Add an interview to an application
 */
router.post('/applications/:id/interviews', 
    authenticateToken, 
    rateLimit('jobs'),
    async (req, res) => {
    try {
        const { type, scheduledAt, duration, interviewerName, interviewerRole, notes, questions } = req.body;

        if (!scheduledAt) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Scheduled date/time is required'
            });
        }

        const interview = await addInterview(req.params.id, req.user.id, {
            type,
            scheduledAt,
            duration,
            interviewerName,
            interviewerRole,
            notes,
            questions
        });

        res.status(201).json({
            success: true,
            message: 'Interview scheduled successfully',
            interview
        });
    } catch (error) {
        console.error('Error adding interview:', error);
        res.status(500).json({ error: 'Failed to add interview' });
    }
});

/**
 * PATCH /api/jobs/interviews/:id
 * Update interview with feedback
 */
router.patch('/interviews/:id', authenticateToken, async (req, res) => {
    try {
        const { status, feedback, rating, notes } = req.body;

        const interview = await updateInterview(req.params.id, req.user.id, {
            status,
            feedback,
            rating,
            notes
        });

        if (!interview) {
            return res.status(404).json({
                error: 'Not found',
                message: 'Interview not found'
            });
        }

        res.json({
            success: true,
            message: 'Interview updated successfully',
            interview
        });
    } catch (error) {
        console.error('Error updating interview:', error);
        res.status(500).json({ error: 'Failed to update interview' });
    }
});

/**
 * GET /api/jobs/interviews/upcoming
 * Get upcoming interviews
 */
router.get('/interviews/upcoming', authenticateToken, async (req, res) => {
    try {
        const { days = 7 } = req.query;
        const interviews = await getUpcomingInterviews(req.user.id, parseInt(days));

        res.json({
            success: true,
            count: interviews.length,
            interviews
        });
    } catch (error) {
        console.error('Error getting upcoming interviews:', error);
        res.status(500).json({ error: 'Failed to get upcoming interviews' });
    }
});

/**
 * GET /api/jobs/analytics
 * Get application analytics for the user
 */
router.get('/analytics', authenticateToken, async (req, res) => {
    try {
        const analytics = await getApplicationAnalytics(req.user.id);

        res.json({
            success: true,
            analytics
        });
    } catch (error) {
        console.error('Error getting analytics:', error);
        res.status(500).json({ error: 'Failed to get analytics' });
    }
});

/**
 * POST /api/jobs/applications/bulk
 * Bulk create applications (e.g., from import)
 */
router.post('/applications/bulk', 
    authenticateToken, 
    rateLimit('jobs'),
    async (req, res) => {
    try {
        const { applications } = req.body;

        if (!applications || !Array.isArray(applications)) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Applications array is required'
            });
        }

        const results = {
            success: [],
            failed: []
        };

        for (const appData of applications) {
            try {
                if (!appData.company || !appData.position) {
                    results.failed.push({ data: appData, error: 'Missing company or position' });
                    continue;
                }
                const app = await createApplication(req.user.id, appData);
                results.success.push(app);
            } catch (err) {
                results.failed.push({ data: appData, error: err.message });
            }
        }

        res.json({
            success: true,
            message: `Created ${results.success.length} applications, ${results.failed.length} failed`,
            created: results.success.length,
            failed: results.failed.length,
            errors: results.failed
        });
    } catch (error) {
        console.error('Error bulk creating applications:', error);
        res.status(500).json({ error: 'Failed to bulk create applications' });
    }
});

module.exports = router;
