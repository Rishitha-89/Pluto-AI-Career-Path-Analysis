/**
 * Resend Email Service
 * 
 * Free email service - 100 emails/day, no domain verification required
 * https://resend.com
 * 
 * Transactional emails for:
 * - Job alerts
 * - Welcome emails
 * - Password reset
 * - Weekly progress digests
 */

// Resend configuration
const RESEND_CONFIG = {
    apiKey: process.env.RESEND_API_KEY || 're_NLEhFLE9_155vi9wAJ64eCf95vbfevSX5',
    from: process.env.RESEND_FROM || 'Pluto <onboarding@resend.dev>',
    baseUrl: 'https://api.resend.com'
};

/**
 * Send email via Resend API
 */
async function sendEmail({ to, subject, text, html }) {
    console.log(`📧 Attempting to send email to: ${to}`);
    console.log(`   Subject: ${subject}`);
    
    if (!RESEND_CONFIG.apiKey) {
        console.warn('⚠️ Resend API key not configured. Set RESEND_API_KEY environment variable.');
        console.log('   Get a free API key at: https://resend.com (100 emails/day free)');
        return { success: false, error: 'Email service not configured' };
    }

    try {
        const response = await fetch(`${RESEND_CONFIG.baseUrl}/emails`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${RESEND_CONFIG.apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                from: RESEND_CONFIG.from,
                to: Array.isArray(to) ? to : [to],
                subject,
                html: html || undefined,
                text: text || undefined
            })
        });

        const responseData = await response.json();
        console.log(`   Response status: ${response.status}`);
        
        if (!response.ok) {
            console.error(`   Resend error: ${JSON.stringify(responseData)}`);
            throw new Error(responseData.message || 'Email send failed');
        }

        console.log(`✅ Email sent successfully! ID: ${responseData.id}`);
        return { success: true, messageId: responseData.id };

    } catch (error) {
        console.error(`❌ Email error: ${error.message}`);
        return { success: false, error: error.message };
    }
}

// Helper functions for email formatting
function getWorkModeIcon(workMode) {
    const icons = {
        'remote': '🏠',
        'hybrid': '🔄',
        'onsite': '🏢',
        'on-site': '🏢'
    };
    return icons[workMode?.toLowerCase()] || '💼';
}

function getSourceIcon(source) {
    const icons = {
        'linkedin': '💼',
        'linkedin_api': '💼',
        'indeed': '🔍',
        'indeed_api': '🔍',
        'jsearch': '🔍',
        'internshala': '',
        'naukri': '',
        'remoteok': '',
        'aggregated': ''
    };
    return icons[source?.toLowerCase()] || '';
}

function capitalizeFirst(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1).replace(/_/g, ' ');
}

/**
 * Send job match notification email - Pluto themed
 * Professional, minimalistic, mobile-responsive design
 */
async function sendJobMatchEmail(user, jobs, options = {}) {
    const { matchThreshold = 85, alertName = 'Job Alert' } = options;
    const topJobs = jobs.slice(0, 5);
    
    // Clean, minimalistic job cards - mobile responsive
    const jobCards = topJobs.map(job => {
        const workMode = job.work_mode || job.workMode || 'Full-time';
        const salary = job.salary_display || job.salaryDisplay || null;
        
        return `
        <tr>
            <td style="padding: 0 0 16px 0;">
                <table width="100%" cellpadding="0" cellspacing="0" style="background: #18181b; border-radius: 12px; border: 1px solid #27272a;">
                    <tr>
                        <td style="padding: 20px;">
                            <!-- Job Title & Match Score -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="vertical-align: top; width: 75%;">
                                        <p style="margin: 0 0 6px 0; color: #fafafa; font-size: 16px; font-weight: 600; line-height: 1.4;">${job.title}</p>
                                        <p style="margin: 0; color: #71717a; font-size: 14px; line-height: 1.4;">${job.company || 'Company'}</p>
                                    </td>
                                    <td style="vertical-align: top; text-align: right; width: 25%;">
                                        <span style="background: #14532d; color: #4ade80; padding: 4px 10px; border-radius: 6px; font-weight: 500; font-size: 12px; white-space: nowrap;">${job.matchScore || matchThreshold}%</span>
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- Location -->
                            <p style="margin: 12px 0 0 0; color: #a1a1aa; font-size: 13px;">${job.location || job.country}</p>
                            
                            <!-- Tags Row -->
                            <table cellpadding="0" cellspacing="0" style="margin-top: 12px;">
                                <tr>
                                    <td style="padding-right: 8px;">
                                        <span style="background: #27272a; color: #a1a1aa; padding: 4px 10px; border-radius: 6px; font-size: 12px; display: inline-block;">${workMode}</span>
                                    </td>
                                    ${salary ? `<td><span style="background: #27272a; color: #a1a1aa; padding: 4px 10px; border-radius: 6px; font-size: 12px; display: inline-block;">${salary}</span></td>` : ''}
                                </tr>
                            </table>
                            
                            <!-- Apply Button -->
                            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 16px;">
                                <tr>
                                    <td>
                                        <a href="${job.apply_url || job.applyUrl || '#'}" target="_blank" style="background: #6366f1; color: #ffffff; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: 500; font-size: 14px; display: inline-block;">Apply</a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>`;
    }).join('');

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>Job Matches - Pluto</title>
    <!--[if mso]>
    <style type="text/css">
        table { border-collapse: collapse; }
        td { padding: 0; }
    </style>
    <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #09090b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased;">
    
    <!-- Wrapper -->
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #09090b;">
        <tr>
            <td align="center" style="padding: 40px 16px;">
                
                <!-- Container -->
                <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 480px;">
                    
                    <!-- Logo -->
                    <tr>
                        <td align="center" style="padding-bottom: 32px;">
                            <table cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); width: 40px; height: 40px; border-radius: 10px; text-align: center; vertical-align: middle;">
                                        <span style="color: #ffffff; font-size: 20px; font-weight: 700;">P</span>
                                    </td>
                                    <td style="padding-left: 12px;">
                                        <p style="margin: 0; color: #fafafa; font-size: 20px; font-weight: 700; letter-spacing: -0.5px;">Pluto</p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    
                    <!-- Main Card -->
                    <tr>
                        <td style="background: #0f0f12; border-radius: 16px; border: 1px solid #27272a;">
                            
                            <!-- Header -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="padding: 32px 24px 24px 24px; border-bottom: 1px solid #27272a;">
                                        <p style="margin: 0 0 4px 0; color: #71717a; font-size: 13px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px;">Job Alert</p>
                                        <h1 style="margin: 0 0 16px 0; color: #fafafa; font-size: 24px; font-weight: 600; line-height: 1.3;">${alertName}</h1>
                                        <p style="margin: 0; color: #a1a1aa; font-size: 15px; line-height: 1.5;">
                                            Hi ${user.name || 'there'}, we found <span style="color: #fafafa; font-weight: 500;">${topJobs.length} new position${topJobs.length > 1 ? 's' : ''}</span> matching your criteria.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- Jobs List -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="padding: 24px;">
                                        <table width="100%" cellpadding="0" cellspacing="0">
                                            ${jobCards}
                                        </table>
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- CTA -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="padding: 0 24px 32px 24px;">
                                        <table width="100%" cellpadding="0" cellspacing="0">
                                            <tr>
                                                <td align="center">
                                                    <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #ffffff; padding: 14px 32px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 15px;">View All Jobs</a>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                            
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="padding: 32px 16px; text-align: center;">
                            <p style="margin: 0 0 8px 0; color: #52525b; font-size: 13px; line-height: 1.5;">
                                You received this email because you have a job alert set up on Pluto.
                            </p>
                            <p style="margin: 0; color: #3f3f46; font-size: 12px;">
                                &copy; ${new Date().getFullYear()} Pluto
                            </p>
                        </td>
                    </tr>
                    
                </table>
            </td>
        </tr>
    </table>
    
</body>
</html>`;

    const text = `Pluto - Job Alert: ${alertName}

Hi ${user.name || 'there'},

We found ${topJobs.length} new position${topJobs.length > 1 ? 's' : ''} matching your criteria:

${topJobs.map((job, i) => `${i + 1}. ${job.title}
   ${job.company || 'Company'} - ${job.location || job.country}
   Match: ${job.matchScore || matchThreshold}%
   Apply: ${job.apply_url || job.applyUrl || 'View on Pluto'}
`).join('\n')}

View all jobs: ${process.env.FRONTEND_URL || 'http://localhost:5173'}

--
Pluto - Your AI Career Companion
`;

    return await sendEmail({
        to: user.email,
        subject: `${topJobs.length} New Job${topJobs.length > 1 ? 's' : ''} - ${alertName}`,
        html,
        text
    });
}

/**
 * Send welcome email - Professional minimalistic design
 */
async function sendWelcomeEmail(user) {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>Welcome to Pluto</title>
</head>
<body style="margin: 0; padding: 0; background-color: #09090b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased;">
    
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #09090b;">
        <tr>
            <td align="center" style="padding: 40px 16px;">
                
                <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 480px;">
                    
                    <!-- Logo -->
                    <tr>
                        <td align="center" style="padding-bottom: 32px;">
                            <table cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); width: 40px; height: 40px; border-radius: 10px; text-align: center; vertical-align: middle;">
                                        <span style="color: #ffffff; font-size: 20px; font-weight: 700;">P</span>
                                    </td>
                                    <td style="padding-left: 12px;">
                                        <p style="margin: 0; color: #fafafa; font-size: 20px; font-weight: 700; letter-spacing: -0.5px;">Pluto</p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    
                    <!-- Main Card -->
                    <tr>
                        <td style="background: #0f0f12; border-radius: 16px; border: 1px solid #27272a;">
                            
                            <!-- Header -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="padding: 32px 24px; border-bottom: 1px solid #27272a;">
                                        <h1 style="margin: 0 0 16px 0; color: #fafafa; font-size: 24px; font-weight: 600;">Welcome, ${user.name || 'there'}</h1>
                                        <p style="margin: 0; color: #a1a1aa; font-size: 15px; line-height: 1.6;">
                                            Your account is ready. Pluto helps you discover opportunities, track your progress, and advance your career.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- Features -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="padding: 24px;">
                                        
                                        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 16px;">
                                            <tr>
                                                <td style="width: 40px; vertical-align: top;">
                                                    <div style="background: #18181b; width: 32px; height: 32px; border-radius: 8px; text-align: center; line-height: 32px; color: #a1a1aa; font-size: 14px;">1</div>
                                                </td>
                                                <td style="vertical-align: top; padding-left: 12px;">
                                                    <p style="margin: 0 0 4px 0; color: #fafafa; font-size: 14px; font-weight: 500;">Search Jobs</p>
                                                    <p style="margin: 0; color: #71717a; font-size: 13px;">Browse positions from multiple sources</p>
                                                </td>
                                            </tr>
                                        </table>
                                        
                                        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 16px;">
                                            <tr>
                                                <td style="width: 40px; vertical-align: top;">
                                                    <div style="background: #18181b; width: 32px; height: 32px; border-radius: 8px; text-align: center; line-height: 32px; color: #a1a1aa; font-size: 14px;">2</div>
                                                </td>
                                                <td style="vertical-align: top; padding-left: 12px;">
                                                    <p style="margin: 0 0 4px 0; color: #fafafa; font-size: 14px; font-weight: 500;">Set Alerts</p>
                                                    <p style="margin: 0; color: #71717a; font-size: 13px;">Get notified when new jobs match your criteria</p>
                                                </td>
                                            </tr>
                                        </table>
                                        
                                        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 16px;">
                                            <tr>
                                                <td style="width: 40px; vertical-align: top;">
                                                    <div style="background: #18181b; width: 32px; height: 32px; border-radius: 8px; text-align: center; line-height: 32px; color: #a1a1aa; font-size: 14px;">3</div>
                                                </td>
                                                <td style="vertical-align: top; padding-left: 12px;">
                                                    <p style="margin: 0 0 4px 0; color: #fafafa; font-size: 14px; font-weight: 500;">Track Progress</p>
                                                    <p style="margin: 0; color: #71717a; font-size: 13px;">Build your career roadmap with AI guidance</p>
                                                </td>
                                            </tr>
                                        </table>
                                        
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- CTA -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="padding: 0 24px 32px 24px;">
                                        <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" target="_blank" style="display: block; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #ffffff; padding: 14px 32px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 15px; text-align: center;">Get Started</a>
                                    </td>
                                </tr>
                            </table>
                            
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="padding: 32px 16px; text-align: center;">
                            <p style="margin: 0; color: #3f3f46; font-size: 12px;">
                                &copy; ${new Date().getFullYear()} Pluto
                            </p>
                        </td>
                    </tr>
                    
                </table>
            </td>
        </tr>
    </table>
    
</body>
</html>`;

    const text = `Welcome to Pluto

Hi ${user.name || 'there'},

Your account is ready. Pluto helps you discover opportunities, track your progress, and advance your career.

1. Search Jobs - Browse positions from multiple sources
2. Set Alerts - Get notified when new jobs match your criteria
3. Track Progress - Build your career roadmap with AI guidance

Get started: ${process.env.FRONTEND_URL || 'http://localhost:5173'}

--
Pluto
`;

    return await sendEmail({
        to: user.email,
        subject: 'Welcome to Pluto',
        html,
        text
    });
}

/**
 * Send password reset email - Professional minimalistic design
 */
async function sendPasswordResetEmail(user, resetToken) {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;
    
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>Reset Password - Pluto</title>
</head>
<body style="margin: 0; padding: 0; background-color: #09090b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased;">
    
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #09090b;">
        <tr>
            <td align="center" style="padding: 40px 16px;">
                
                <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 480px;">
                    
                    <!-- Logo -->
                    <tr>
                        <td align="center" style="padding-bottom: 32px;">
                            <table cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); width: 40px; height: 40px; border-radius: 10px; text-align: center; vertical-align: middle;">
                                        <span style="color: #ffffff; font-size: 20px; font-weight: 700;">P</span>
                                    </td>
                                    <td style="padding-left: 12px;">
                                        <p style="margin: 0; color: #fafafa; font-size: 20px; font-weight: 700; letter-spacing: -0.5px;">Pluto</p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    
                    <!-- Main Card -->
                    <tr>
                        <td style="background: #0f0f12; border-radius: 16px; border: 1px solid #27272a;">
                            
                            <!-- Header -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="padding: 32px 24px; border-bottom: 1px solid #27272a;">
                                        <h1 style="margin: 0 0 16px 0; color: #fafafa; font-size: 24px; font-weight: 600;">Reset your password</h1>
                                        <p style="margin: 0; color: #a1a1aa; font-size: 15px; line-height: 1.6;">
                                            Hi ${user.name || 'there'}, we received a request to reset your password. Click the button below to create a new one.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- CTA -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="padding: 32px 24px;">
                                        <a href="${resetUrl}" target="_blank" style="display: block; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #ffffff; padding: 14px 32px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 15px; text-align: center;">Reset Password</a>
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- Security Note -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="padding: 0 24px 32px 24px;">
                                        <table width="100%" cellpadding="0" cellspacing="0" style="background: #18181b; border-radius: 8px;">
                                            <tr>
                                                <td style="padding: 12px 16px;">
                                                    <p style="margin: 0; color: #71717a; font-size: 13px; line-height: 1.5;">
                                                        This link expires in 1 hour. If you didn't request this, you can ignore this email.
                                                    </p>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                            
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="padding: 32px 16px; text-align: center;">
                            <p style="margin: 0; color: #3f3f46; font-size: 12px;">
                                &copy; ${new Date().getFullYear()} Pluto
                            </p>
                        </td>
                    </tr>
                    
                </table>
            </td>
        </tr>
    </table>
    
</body>
</html>`;

    const text = `Reset your password

Hi ${user.name || 'there'},

We received a request to reset your password. Click the link below to create a new one:

${resetUrl}

This link expires in 1 hour. If you didn't request this, you can ignore this email.

--
Pluto
`;

    return await sendEmail({
        to: user.email,
        subject: 'Reset your password - Pluto',
        html,
        text
    });
}

/**
 * Send test email to verify configuration
 */
async function sendTestEmail(to) {
    return await sendEmail({
        to,
        subject: 'Email Configuration Test - Pluto',
        html: `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #09090b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #09090b;">
        <tr>
            <td align="center" style="padding: 40px 16px;">
                <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 400px;">
                    <tr>
                        <td style="background: #0f0f12; border-radius: 16px; border: 1px solid #27272a; padding: 32px; text-align: center;">
                            <div style="background: #14532d; color: #4ade80; width: 48px; height: 48px; border-radius: 50%; line-height: 48px; margin: 0 auto 16px; font-size: 24px;">✓</div>
                            <h1 style="margin: 0 0 8px 0; color: #fafafa; font-size: 20px; font-weight: 600;">Email Working</h1>
                            <p style="margin: 0; color: #71717a; font-size: 14px;">Your configuration is correct.</p>
                            <p style="margin: 16px 0 0 0; color: #3f3f46; font-size: 12px;">${new Date().toISOString()}</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`,
        text: 'Pluto - Email test successful. Your configuration is working.'
    });
}

module.exports = {
    sendEmail,
    sendJobMatchEmail,
    sendWelcomeEmail,
    sendPasswordResetEmail,
    sendTestEmail,
    RESEND_CONFIG
};
