/**
 * Mailgun Email Service
 * 
 * Transactional emails for:
 * - Welcome emails
 * - Password reset
 * - Weekly progress digests
 * - Career milestone notifications
 * - Re-engagement emails
 */

const FormData = require('form-data');

// Mailgun configuration
const MAILGUN_CONFIG = {
    apiKey: process.env.MAILGUN_API_KEY || '',
    domain: process.env.MAILGUN_DOMAIN || '',
    from: process.env.MAILGUN_FROM || 'AI Career Advisor <no-reply@example.com>',
    baseUrl: 'https://api.mailgun.net/v3'
};

/**
 * Send email via Mailgun API
 */
async function sendEmail({ to, subject, text, html, template, variables }) {
    console.log(`📧 Attempting to send email to: ${to}`);
    console.log(`   Subject: ${subject}`);
    
    if (!MAILGUN_CONFIG.apiKey) {
        console.warn('⚠️ Mailgun API key not configured');
        return { success: false, error: 'Email service not configured' };
    }
    
    // Log email content for debugging (in sandbox mode)
    if (MAILGUN_CONFIG.domain.includes('sandbox')) {
        console.log('📧 [SANDBOX MODE] Email would be sent:');
        console.log(`   To: ${to}`);
        console.log(`   Subject: ${subject}`);
        console.log('   Note: Add recipient to Mailgun sandbox authorized recipients to receive emails.');
    }

    try {
        const form = new FormData();
        form.append('from', MAILGUN_CONFIG.from);
        form.append('to', to);
        form.append('subject', subject);

        if (html) {
            form.append('html', html);
        }
        if (text) {
            form.append('text', text);
        }
        if (template) {
            form.append('template', template);
            if (variables) {
                form.append('h:X-Mailgun-Variables', JSON.stringify(variables));
            }
        }

        console.log(`📧 Sending email via Mailgun...`);
        console.log(`   Domain: ${MAILGUN_CONFIG.domain}`);
        console.log(`   From: ${MAILGUN_CONFIG.from}`);
        console.log(`   To: ${to}`);

        const response = await fetch(
            `${MAILGUN_CONFIG.baseUrl}/${MAILGUN_CONFIG.domain}/messages`,
            {
                method: 'POST',
                headers: {
                    'Authorization': 'Basic ' + Buffer.from(`api:${MAILGUN_CONFIG.apiKey}`).toString('base64')
                },
                body: form
            }
        );

        const responseText = await response.text();
        console.log(`   Response status: ${response.status}`);
        
        if (!response.ok) {
            console.error(`   Mailgun error response: ${responseText}`);
            throw new Error(`Mailgun error: ${responseText}`);
        }

        const result = JSON.parse(responseText);
        console.log(`✅ Email sent successfully! Message ID: ${result.id}`);

        return { success: true, messageId: result.id };

    } catch (error) {
        console.error('Email sending failed:', error.message);
        return { success: false, error: error.message };
    }
}

/**
 * Send welcome email to new users
 */
async function sendWelcomeEmail(user) {
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🚀 Welcome to AI Career Advisor!</h1>
            </div>
            <div class="content">
                <h2>Hi ${user.name || 'there'}! 👋</h2>
                <p>Thank you for joining AI Career Advisor. We're excited to help you navigate your tech career journey!</p>
                
                <h3>What's next?</h3>
                <ul>
                    <li>📊 <strong>Analyze your skills</strong> - Get AI-powered career insights</li>
                    <li>🗺️ <strong>Build your roadmap</strong> - Personalized learning path</li>
                    <li>💼 <strong>Find opportunities</strong> - Real-time job listings from 15+ platforms</li>
                    <li>💰 <strong>Know your worth</strong> - Country-specific salary data</li>
                </ul>
                
                <p style="text-align: center;">
                    <a href="http://localhost:5173" class="button">Start Your Analysis →</a>
                </p>
                
                <p>If you have any questions, just reply to this email!</p>
                
                <p>Best of luck,<br>The AI Career Advisor Team 🎯</p>
            </div>
            <div class="footer">
                <p>© 2026 AI Career Advisor | India-first, Global Scale</p>
            </div>
        </div>
    </body>
    </html>
    `;

    return sendEmail({
        to: user.email,
        subject: '🚀 Welcome to AI Career Advisor - Let\'s Build Your Career!',
        html
    });
}

/**
 * Send weekly progress digest
 */
async function sendWeeklyDigest(user, progress) {
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .stat-box { background: white; padding: 15px; border-radius: 8px; margin: 10px 0; display: inline-block; width: 45%; text-align: center; }
            .stat-value { font-size: 24px; font-weight: bold; color: #11998e; }
            .button { display: inline-block; background: #11998e; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>📈 Your Weekly Progress</h1>
            </div>
            <div class="content">
                <h2>Hi ${user.name}! 👋</h2>
                <p>Here's your career progress for this week:</p>
                
                <div style="text-align: center;">
                    <div class="stat-box">
                        <div class="stat-value">${progress.completedTasks || 0}</div>
                        <div>Tasks Completed</div>
                    </div>
                    <div class="stat-box">
                        <div class="stat-value">${progress.weeklyStreak || 0}</div>
                        <div>Week Streak 🔥</div>
                    </div>
                </div>
                
                <h3>This Week's Recommendations:</h3>
                <ul>
                    <li>Complete your ${progress.nextMilestone || 'next learning milestone'}</li>
                    <li>Check out new job postings matching your skills</li>
                    <li>Update your skill assessment</li>
                </ul>
                
                <p style="text-align: center;">
                    <a href="http://localhost:5173" class="button">Continue Learning →</a>
                </p>
            </div>
        </div>
    </body>
    </html>
    `;

    return sendEmail({
        to: user.email,
        subject: `📈 ${user.name}, your weekly career progress is ready!`,
        html
    });
}

/**
 * Send career milestone notification
 */
async function sendMilestoneEmail(user, milestone) {
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .celebration { font-size: 48px; text-align: center; margin: 20px 0; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🎉 Milestone Achieved!</h1>
            </div>
            <div class="content">
                <div class="celebration">🏆</div>
                <h2 style="text-align: center;">Congratulations, ${user.name}!</h2>
                <p style="text-align: center; font-size: 18px;">
                    You've completed: <strong>${milestone.name}</strong>
                </p>
                <p style="text-align: center;">
                    ${milestone.description || 'Keep up the amazing work!'}
                </p>
            </div>
        </div>
    </body>
    </html>
    `;

    return sendEmail({
        to: user.email,
        subject: `🎉 Milestone unlocked: ${milestone.name}!`,
        html
    });
}

/**
 * Send password reset email
 */
async function sendPasswordResetEmail(user, resetToken) {
    const resetUrl = `http://localhost:5173/reset-password?token=${resetToken}`;

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 10px; }
            .button { display: inline-block; background: #e74c3c; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 10px 15px; margin: 15px 0; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="content">
                <h2>🔐 Password Reset Request</h2>
                <p>Hi ${user.name || 'there'},</p>
                <p>We received a request to reset your password for your AI Career Advisor account.</p>
                
                <p style="text-align: center;">
                    <a href="${resetUrl}" class="button">Reset Password</a>
                </p>
                
                <div class="warning">
                    <strong>⚠️ This link expires in 1 hour.</strong><br>
                    If you didn't request this, please ignore this email.
                </div>
                
                <p style="color: #666; font-size: 12px;">
                    Link: ${resetUrl}
                </p>
            </div>
        </div>
    </body>
    </html>
    `;

    return sendEmail({
        to: user.email,
        subject: '🔐 Reset your AI Career Advisor password',
        html
    });
}

/**
 * Send re-engagement email for inactive users
 */
async function sendReEngagementEmail(user, daysSinceLastVisit) {
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>👋 We Miss You!</h1>
            </div>
            <div class="content">
                <h2>Hey ${user.name}!</h2>
                <p>It's been ${daysSinceLastVisit} days since your last visit. A lot has happened in the tech world!</p>
                
                <h3>What's new:</h3>
                <ul>
                    <li>📊 New job opportunities matching your profile</li>
                    <li>💰 Updated salary data for ${new Date().getFullYear()}</li>
                    <li>🎯 New AI-powered career insights</li>
                </ul>
                
                <p style="text-align: center;">
                    <a href="http://localhost:5173" class="button">Check What's New →</a>
                </p>
            </div>
        </div>
    </body>
    </html>
    `;

    return sendEmail({
        to: user.email,
        subject: `👋 ${user.name}, we miss you! Check out what's new`,
        html
    });
}

// ============================================================================
// JOB NOTIFICATION EMAILS
// ============================================================================

/**
 * Send instant job match email (for >85% match score)
 */
async function sendJobMatchEmail(user, jobs, options = {}) {
    const { matchThreshold = 85 } = options;
    const topJobs = jobs.slice(0, 5); // Max 5 jobs per instant notification
    
    const jobCards = topJobs.map(job => `
        <div style="background: white; border-radius: 12px; padding: 20px; margin: 15px 0; box-shadow: 0 2px 8px rgba(0,0,0,0.08); border-left: 4px solid #10b981;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                <div>
                    <h3 style="margin: 0 0 5px 0; color: #1f2937;">${job.title}</h3>
                    <p style="margin: 0; color: #6b7280; font-size: 14px;">${job.company || 'Company'} • ${job.location || job.country}</p>
                </div>
                <div style="background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 8px 15px; border-radius: 20px; font-weight: bold; font-size: 14px;">
                    ${job.matchScore || matchThreshold}% Match
                </div>
            </div>
            <div style="margin-top: 15px;">
                ${job.salary_display ? `<span style="background: #f3f4f6; padding: 5px 10px; border-radius: 5px; font-size: 13px; color: #374151; margin-right: 10px;">💰 ${job.salary_display}</span>` : ''}
                <span style="background: #f3f4f6; padding: 5px 10px; border-radius: 5px; font-size: 13px; color: #374151; margin-right: 10px;">${getWorkModeIcon(job.work_mode)} ${job.work_mode || 'Full-time'}</span>
                <span style="background: #f3f4f6; padding: 5px 10px; border-radius: 5px; font-size: 13px; color: #374151;">${getSourceIcon(job.source)} ${capitalizeFirst(job.source)}</span>
            </div>
            ${job.skills?.length > 0 ? `
            <div style="margin-top: 12px;">
                ${job.skills.slice(0, 5).map(skill => `<span style="background: #ede9fe; color: #7c3aed; padding: 4px 10px; border-radius: 15px; font-size: 12px; margin-right: 5px; display: inline-block; margin-top: 5px;">${skill}</span>`).join('')}
            </div>
            ` : ''}
            <div style="margin-top: 15px; text-align: right;">
                <a href="${job.apply_url}" target="_blank" style="background: #3b82f6; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: 500; font-size: 14px;">Apply Now →</a>
            </div>
        </div>
    `).join('');

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            body { font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background: #f3f4f6; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; text-align: center; border-radius: 16px 16px 0 0; }
            .header h1 { margin: 0; font-size: 24px; }
            .header p { margin: 10px 0 0 0; opacity: 0.9; }
            .content { background: #ffffff; padding: 25px; border-radius: 0 0 16px 16px; }
            .footer { text-align: center; color: #9ca3af; font-size: 12px; margin-top: 20px; padding: 20px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🎯 Hot Job Matches!</h1>
                <p>We found ${topJobs.length} job${topJobs.length > 1 ? 's' : ''} with ${matchThreshold}%+ match to your profile</p>
            </div>
            <div class="content">
                <p>Hi ${user.name || 'there'}! 👋</p>
                <p>Great news! These jobs are an excellent match for your skills:</p>
                
                ${jobCards}
                
                <div style="background: linear-gradient(135deg, #f0fdf4, #dcfce7); border-radius: 12px; padding: 20px; margin-top: 20px; text-align: center;">
                    <p style="margin: 0 0 15px 0; font-size: 15px;">Don't wait - top candidates apply within 24 hours!</p>
                    <a href="http://localhost:5173/jobs" style="background: #059669; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">View All Matches →</a>
                </div>
            </div>
            <div class="footer">
                <p>You're receiving this because you have job alerts enabled for high-match opportunities.</p>
                <p><a href="http://localhost:5173/settings/notifications" style="color: #6b7280;">Manage notification preferences</a></p>
                <p>© ${new Date().getFullYear()} AI Career Advisor</p>
            </div>
        </div>
    </body>
    </html>
    `;

    return sendEmail({
        to: user.email,
        subject: `🎯 ${topJobs.length} job${topJobs.length > 1 ? 's' : ''} with ${matchThreshold}%+ match - Apply now!`,
        html
    });
}

/**
 * Send daily job digest email (9 AM)
 */
async function sendJobDigestEmail(user, jobs, options = {}) {
    const { date = new Date() } = options;
    const dateStr = date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    
    // Group jobs by match score
    const highMatch = jobs.filter(j => (j.matchScore || 0) >= 80).slice(0, 3);
    const goodMatch = jobs.filter(j => (j.matchScore || 0) >= 60 && (j.matchScore || 0) < 80).slice(0, 5);
    const trending = jobs.slice(0, 4);
    
    const renderJobCard = (job, compact = false) => `
        <div style="background: white; border-radius: 10px; padding: ${compact ? '12px 15px' : '18px'}; margin: 10px 0; border: 1px solid #e5e7eb; ${job.matchScore >= 80 ? 'border-left: 4px solid #10b981;' : ''}">
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div style="flex: 1;">
                    <a href="${job.apply_url}" style="color: #1f2937; text-decoration: none; font-weight: 600; font-size: ${compact ? '14px' : '16px'};">${job.title}</a>
                    <p style="margin: 3px 0 0 0; color: #6b7280; font-size: 13px;">${job.company || 'Company'} • ${job.location || job.country}${job.salary_display ? ` • ${job.salary_display}` : ''}</p>
                </div>
                ${job.matchScore ? `<div style="background: ${job.matchScore >= 80 ? '#dcfce7' : '#fef3c7'}; color: ${job.matchScore >= 80 ? '#166534' : '#92400e'}; padding: 4px 10px; border-radius: 15px; font-size: 12px; font-weight: 600; white-space: nowrap;">${job.matchScore}%</div>` : ''}
            </div>
        </div>
    `;

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            body { font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background: #f9fafb; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div style="background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); color: white; padding: 25px; text-align: center; border-radius: 16px 16px 0 0;">
                <h1 style="margin: 0; font-size: 22px;">📮 Your Daily Job Digest</h1>
                <p style="margin: 8px 0 0 0; opacity: 0.9; font-size: 14px;">${dateStr}</p>
            </div>
            
            <div style="background: white; padding: 25px; border-radius: 0 0 16px 16px;">
                <p style="margin: 0 0 20px 0;">Good morning, ${user.name || 'there'}! ☀️</p>
                <p style="margin: 0 0 25px 0; color: #6b7280;">Here's your personalized job roundup with <strong>${jobs.length} opportunities</strong> matching your profile.</p>
                
                ${highMatch.length > 0 ? `
                <div style="margin-bottom: 25px;">
                    <h3 style="color: #059669; font-size: 16px; margin: 0 0 10px 0; display: flex; align-items: center;">
                        <span style="background: #dcfce7; width: 28px; height: 28px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-right: 10px;">🎯</span>
                        Top Matches (80%+)
                    </h3>
                    ${highMatch.map(j => renderJobCard(j)).join('')}
                </div>
                ` : ''}
                
                ${goodMatch.length > 0 ? `
                <div style="margin-bottom: 25px;">
                    <h3 style="color: #d97706; font-size: 16px; margin: 0 0 10px 0; display: flex; align-items: center;">
                        <span style="background: #fef3c7; width: 28px; height: 28px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-right: 10px;">👍</span>
                        Good Matches (60-80%)
                    </h3>
                    ${goodMatch.map(j => renderJobCard(j, true)).join('')}
                </div>
                ` : ''}
                
                <div style="margin-bottom: 25px;">
                    <h3 style="color: #6366f1; font-size: 16px; margin: 0 0 10px 0; display: flex; align-items: center;">
                        <span style="background: #e0e7ff; width: 28px; height: 28px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-right: 10px;">🔥</span>
                        Trending Today
                    </h3>
                    ${trending.map(j => renderJobCard(j, true)).join('')}
                </div>
                
                <div style="background: #f3f4f6; border-radius: 12px; padding: 20px; text-align: center; margin-top: 20px;">
                    <p style="margin: 0 0 15px 0; font-size: 15px; color: #374151;">Explore ${jobs.length > 10 ? 'all ' + jobs.length : 'more'} opportunities on our platform</p>
                    <a href="http://localhost:5173/jobs" style="background: #3b82f6; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">Browse All Jobs →</a>
                </div>
                
                <div style="margin-top: 25px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                    <p style="margin: 0; color: #9ca3af; font-size: 13px; text-align: center;">
                        💡 <strong>Pro tip:</strong> Update your skills to improve job matching accuracy
                    </p>
                </div>
            </div>
            
            <div style="text-align: center; color: #9ca3af; font-size: 12px; margin-top: 20px; padding: 15px;">
                <p style="margin: 0;"><a href="http://localhost:5173/settings/notifications" style="color: #6b7280;">Manage email preferences</a> | <a href="http://localhost:5173/settings/alerts" style="color: #6b7280;">Edit job alerts</a></p>
                <p style="margin: 10px 0 0 0;">© ${new Date().getFullYear()} AI Career Advisor</p>
            </div>
        </div>
    </body>
    </html>
    `;

    return sendEmail({
        to: user.email,
        subject: `📮 ${jobs.length} new jobs for you - ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
        html
    });
}

/**
 * Send weekly job summary email (Monday 9 AM)
 */
async function sendWeeklyJobSummaryEmail(user, summary) {
    const {
        totalJobsThisWeek = 0,
        newJobsThisWeek = 0,
        appliedJobs = 0,
        savedJobs = 0,
        topRoles = [],
        topCompanies = [],
        salaryTrends = {},
        matchStats = { highMatch: 0, goodMatch: 0 }
    } = summary;

    const topRolesHtml = topRoles.slice(0, 5).map((role, i) => `
        <div style="display: flex; align-items: center; padding: 10px 0; border-bottom: 1px solid #f3f4f6;">
            <span style="background: #3b82f6; color: white; width: 24px; height: 24px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold; margin-right: 12px;">${i + 1}</span>
            <span style="flex: 1; color: #374151;">${role.title}</span>
            <span style="color: #6b7280; font-size: 13px;">${role.count} openings</span>
        </div>
    `).join('');

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background: #f0f9ff;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 50%, #3b82f6 100%); color: white; padding: 30px; text-align: center; border-radius: 16px 16px 0 0;">
                <h1 style="margin: 0; font-size: 24px;">📊 Your Weekly Job Market Report</h1>
                <p style="margin: 10px 0 0 0; opacity: 0.9;">Week of ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
            </div>
            
            <div style="background: white; padding: 25px; border-radius: 0 0 16px 16px;">
                <p style="margin: 0 0 25px 0; font-size: 16px;">Hi ${user.name || 'there'}! 👋 Here's your weekly job market insights:</p>
                
                <!-- Stats Grid -->
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin-bottom: 25px;">
                    <div style="background: linear-gradient(135deg, #ecfdf5, #d1fae5); border-radius: 12px; padding: 20px; text-align: center;">
                        <div style="font-size: 28px; font-weight: bold; color: #059669;">${totalJobsThisWeek}</div>
                        <div style="color: #065f46; font-size: 13px;">Jobs Available</div>
                    </div>
                    <div style="background: linear-gradient(135deg, #eff6ff, #dbeafe); border-radius: 12px; padding: 20px; text-align: center;">
                        <div style="font-size: 28px; font-weight: bold; color: #2563eb;">${newJobsThisWeek}</div>
                        <div style="color: #1e40af; font-size: 13px;">New This Week</div>
                    </div>
                    <div style="background: linear-gradient(135deg, #fef3c7, #fde68a); border-radius: 12px; padding: 20px; text-align: center;">
                        <div style="font-size: 28px; font-weight: bold; color: #d97706;">${matchStats.highMatch || 0}</div>
                        <div style="color: #92400e; font-size: 13px;">80%+ Matches</div>
                    </div>
                    <div style="background: linear-gradient(135deg, #fae8ff, #f5d0fe); border-radius: 12px; padding: 20px; text-align: center;">
                        <div style="font-size: 28px; font-weight: bold; color: #a855f7;">${savedJobs}</div>
                        <div style="color: #7e22ce; font-size: 13px;">Jobs Saved</div>
                    </div>
                </div>
                
                ${topRoles.length > 0 ? `
                <!-- Top Roles -->
                <div style="margin-bottom: 25px;">
                    <h3 style="color: #1f2937; font-size: 16px; margin: 0 0 15px 0;">🔥 Trending Roles This Week</h3>
                    <div style="background: #f9fafb; border-radius: 12px; padding: 15px;">
                        ${topRolesHtml}
                    </div>
                </div>
                ` : ''}
                
                ${salaryTrends.average ? `
                <!-- Salary Insights -->
                <div style="background: linear-gradient(135deg, #f0fdf4, #dcfce7); border-radius: 12px; padding: 20px; margin-bottom: 25px;">
                    <h3 style="color: #166534; font-size: 15px; margin: 0 0 10px 0;">💰 Salary Insights</h3>
                    <p style="margin: 0; color: #15803d; font-size: 14px;">
                        Average salary for your target roles: <strong>${salaryTrends.currency || '$'}${(salaryTrends.average / 1000).toFixed(0)}K</strong>
                        ${salaryTrends.trend > 0 ? `<span style="color: #059669;"> ↑ ${salaryTrends.trend}%</span>` : ''}
                    </p>
                </div>
                ` : ''}
                
                <!-- CTA -->
                <div style="background: #f3f4f6; border-radius: 12px; padding: 25px; text-align: center;">
                    <p style="margin: 0 0 15px 0; font-size: 15px; color: #374151;">Ready to take the next step in your career?</p>
                    <a href="http://localhost:5173/jobs?sort=match" style="background: linear-gradient(135deg, #8b5cf6, #6366f1); color: white; padding: 14px 35px; border-radius: 10px; text-decoration: none; font-weight: 600; display: inline-block; box-shadow: 0 4px 14px rgba(99, 102, 241, 0.3);">Find Your Next Role →</a>
                </div>
            </div>
            
            <div style="text-align: center; color: #9ca3af; font-size: 12px; margin-top: 20px; padding: 15px;">
                <p style="margin: 0;"><a href="http://localhost:5173/settings/notifications" style="color: #6b7280;">Manage preferences</a></p>
                <p style="margin: 10px 0 0 0;">© ${new Date().getFullYear()} AI Career Advisor</p>
            </div>
        </div>
    </body>
    </html>
    `;

    return sendEmail({
        to: user.email,
        subject: `📊 Weekly Report: ${newJobsThisWeek} new jobs + your market insights`,
        html
    });
}

// Helper functions for email templates
function getWorkModeIcon(workMode) {
    const icons = {
        'remote': '🏠',
        'hybrid': '🔀',
        'onsite': '🏢',
        'on-site': '🏢'
    };
    return icons[workMode?.toLowerCase()] || '💼';
}

function getSourceIcon(source) {
    const icons = {
        'linkedin': '💼',
        'indeed': '🔍',
        'glassdoor': '⭐',
        'naukri': '🇮🇳',
        'internshala': '🎓',
        'remoteok': '🌐',
        'weworkremotely': '💻',
        'wellfound': '🚀'
    };
    return icons[source?.toLowerCase()] || '📋';
}

function capitalizeFirst(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

module.exports = {
    sendEmail,
    sendWelcomeEmail,
    sendWeeklyDigest,
    sendMilestoneEmail,
    sendPasswordResetEmail,
    sendReEngagementEmail,
    // Job notification emails
    sendJobMatchEmail,
    sendJobDigestEmail,
    sendWeeklyJobSummaryEmail,
    MAILGUN_CONFIG
};

