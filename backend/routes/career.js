const express = require('express');
const router = express.Router();
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { analyzeCareerWithAI, chatWithAI, generateATSResume } = require('../config/github-models');
// Use advanced resume parser instead of basic one
const { processResume } = require('../utils/advancedResumeParser');
const { query, isConnected } = require('../config/db');
// Import offline fallback for when LLMs are unavailable
const { generateOfflineAnalysis, getAvailableCareerPaths } = require('../services/offlineFallback');
const {
    validateSkills,
    getMarketIntelligence,
    analyzeGitHubProfile,
    getCareerRecommendations
} = require('../services/skillsValidation');
const {
    getSupportedCountries,
    getSalaryByCountry,
    compareSalariesGlobally,
    getJobMarketByCountry,
    generateGlobalCareerAnalysis,
    getLinkedInAuthUrl,
    getLinkedInProfile
} = require('../services/globalMarket');
const {
    getLiveExchangeRates,
    searchJobsMultiSource,
    getRealTimeSalaryData,
    convertSalary,
    clearCache: clearRealTimeCache
} = require('../services/realTimeData');
const {
    generateJobSearchUrls,
    aggregateJobListings,
    getLocalSalaryData,
    formatSalary,
    clearJobCache
} = require('../services/jobAggregator');
const {
    fetchDynamicResources,
    generateRoadmapResources,
    clearResourceCache
} = require('../services/resourceScraper');
const {
    getMarketIntelligence: getEnhancedMarketIntel,
    getSupportedCountries: getMarketCountries,
    clearMarketCache
} = require('../services/marketDataScraper');
// Advanced Market Intelligence
const {
    validateSkillsAdvanced,
    getMarketIntelligenceAdvanced,
    getSalaryEstimate,
    getMarketObservatory,
    SKILL_TAXONOMY,
    JOB_ROLES
} = require('../services/advancedMarketIntel');
const {
    getGitHubTrending,
    getStackOverflowInsights,
    getJobMarketPulse,
    getSkillTrends,
    getFullMarketObservatory
} = require('../services/marketScraper');
const {
    getGitHubTrends,
    getStackOverflowTrends,
    getLayoffData,
    generateMarketAlerts,
    getDemandCurves,
    getFullObservabilityData
} = require('../services/marketObservability');
const supermemory = require('../services/supermemoryService');
const {
    fetchGitHubProjects,
    searchProjectsByKeywords
} = require('../services/githubProjectsScraper');
const PDFDocument = require('pdfkit');
const { Document, Packer, Paragraph, TextRun, HeadingLevel } = require('docx');

// Security middleware
const { 
    validateRequest, 
    rateLimit, 
    validateFile,
    logRequest 
} = require('../middleware/routeSecurity');
const { guardPromptInjection } = require('../middleware/validation');

// Configure Multer for PDF uploads
const storage = multer.memoryStorage();
const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only PDF files are allowed'), false);
        }
    }
});

function joinLine(parts, separator = ' • ') {
    return parts.filter(Boolean).join(separator);
}

function buildATSResumePDF(resume) {
    return new Promise((resolve) => {
        const doc = new PDFDocument({
            margin: 50,
            size: 'LETTER',
            bufferPages: true
        });
        const buffers = [];
        doc.on('data', (chunk) => buffers.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(buffers)));

        // Colors for professional ATS-friendly look
        const colors = {
            primary: '#1a1a2e',      // Dark blue-black for headings
            secondary: '#4a4a6a',    // Muted purple-gray for subtext
            text: '#2d2d2d',         // Dark gray for body text
            accent: '#0066cc',       // Blue for links/accents
            divider: '#e0e0e0'       // Light gray for lines
        };

        // Header - Name prominently
        doc.fontSize(24).fillColor(colors.primary).text(resume.fullName || 'Professional', { align: 'center' });

        // Headline
        if (resume.headline) {
            doc.fontSize(12).fillColor(colors.secondary).text(resume.headline, { align: 'center' });
        }

        // Contact info on one line
        const contactParts = [
            resume.contact?.email,
            resume.contact?.phone,
            resume.contact?.location,
            resume.contact?.linkedin,
            resume.contact?.github
        ].filter(Boolean);
        if (contactParts.length) {
            doc.moveDown(0.3);
            doc.fontSize(10).fillColor(colors.secondary).text(contactParts.join(' | '), { align: 'center' });
        }

        // Divider line
        doc.moveDown(0.5);
        doc.moveTo(50, doc.y).lineTo(562, doc.y).strokeColor(colors.divider).stroke();
        doc.moveDown(0.5);

        // Professional Summary
        if (resume.summary) {
            doc.fontSize(12).fillColor(colors.primary).text('PROFESSIONAL SUMMARY', { underline: false });
            doc.moveDown(0.3);
            doc.fontSize(10).fillColor(colors.text).text(resume.summary, { lineGap: 2 });
            doc.moveDown(0.8);
        }

        // Experience Section
        const experience = resume.sections?.experience || [];
        if (experience.length) {
            doc.fontSize(12).fillColor(colors.primary).text('PROFESSIONAL EXPERIENCE');
            doc.moveTo(50, doc.y + 2).lineTo(200, doc.y + 2).strokeColor(colors.primary).lineWidth(1).stroke();
            doc.moveDown(0.4);

            experience.forEach((item, idx) => {
                // Job title and company
                doc.fontSize(11).fillColor(colors.primary).text(item.title || 'Position', { continued: true });
                doc.fillColor(colors.secondary).text(` | ${item.company || 'Company'}`);

                // Location and dates
                const dateRange = joinLine([item.start, item.end || 'Present'], ' - ');
                doc.fontSize(9).fillColor(colors.secondary).text(
                    joinLine([item.location, dateRange], ' | ')
                );
                doc.moveDown(0.2);

                // Bullet points
                (item.highlights || []).forEach((point) => {
                    doc.fontSize(10).fillColor(colors.text).text(`• ${point}`, { indent: 15, lineGap: 2 });
                });

                if (idx < experience.length - 1) doc.moveDown(0.6);
            });
            doc.moveDown(0.8);
        }

        // Projects Section
        const projects = resume.sections?.projects || [];
        if (projects.length) {
            doc.fontSize(12).fillColor(colors.primary).text('PROJECTS');
            doc.moveTo(50, doc.y + 2).lineTo(120, doc.y + 2).strokeColor(colors.primary).lineWidth(1).stroke();
            doc.moveDown(0.4);

            projects.forEach((proj, idx) => {
                // Project name and tech
                doc.fontSize(11).fillColor(colors.primary).text(proj.name || 'Project', { continued: true });
                if (proj.tech?.length) {
                    doc.fontSize(9).fillColor(colors.secondary).text(` | ${proj.tech.join(', ')}`);
                } else {
                    doc.text('');
                }

                // URL if available
                if (proj.url) {
                    doc.fontSize(9).fillColor(colors.accent).text(proj.url);
                }

                // Description and impact
                if (proj.description) {
                    doc.fontSize(10).fillColor(colors.text).text(proj.description, { lineGap: 2 });
                }
                if (proj.impact) {
                    doc.fontSize(10).fillColor(colors.text).text(`Impact: ${proj.impact}`, { lineGap: 2 });
                }

                // Highlights
                (proj.highlights || []).forEach((point) => {
                    doc.fontSize(10).fillColor(colors.text).text(`• ${point}`, { indent: 15, lineGap: 2 });
                });

                if (idx < projects.length - 1) doc.moveDown(0.5);
            });
            doc.moveDown(0.8);
        }

        // Skills Section - Formatted for ATS
        const skills = resume.sections?.skills || {};
        const hasSkills = skills.languages?.length || skills.frameworks?.length ||
            skills.cloud_devops?.length || skills.databases?.length ||
            skills.tools?.length || skills.core?.length;

        if (hasSkills) {
            doc.fontSize(12).fillColor(colors.primary).text('TECHNICAL SKILLS');
            doc.moveTo(50, doc.y + 2).lineTo(170, doc.y + 2).strokeColor(colors.primary).lineWidth(1).stroke();
            doc.moveDown(0.4);

            const skillSections = [
                { label: 'Languages', items: skills.languages || skills.core },
                { label: 'Frameworks & Libraries', items: skills.frameworks },
                { label: 'Cloud & DevOps', items: skills.cloud_devops },
                { label: 'Databases', items: skills.databases },
                { label: 'Tools', items: skills.tools },
                { label: 'Soft Skills', items: skills.soft_skills || skills.soft }
            ].filter(s => s.items?.length);

            skillSections.forEach(section => {
                doc.fontSize(10).fillColor(colors.primary).text(`${section.label}: `, { continued: true });
                doc.fillColor(colors.text).text(section.items.join(', '));
            });
            doc.moveDown(0.8);
        }

        // Education Section
        const education = resume.sections?.education || [];
        if (education.length) {
            doc.fontSize(12).fillColor(colors.primary).text('EDUCATION');
            doc.moveTo(50, doc.y + 2).lineTo(130, doc.y + 2).strokeColor(colors.primary).lineWidth(1).stroke();
            doc.moveDown(0.4);

            education.forEach((ed) => {
                doc.fontSize(11).fillColor(colors.primary).text(ed.degree || ed.school || 'Education');
                if (ed.school && ed.degree) {
                    doc.fontSize(10).fillColor(colors.secondary).text(
                        joinLine([ed.school, ed.location, ed.year], ' | ')
                    );
                } else {
                    doc.fontSize(10).fillColor(colors.secondary).text(ed.year || '');
                }
                if (ed.gpa) {
                    doc.fontSize(9).fillColor(colors.text).text(`GPA: ${ed.gpa}`);
                }
                if (ed.honors) {
                    doc.fontSize(9).fillColor(colors.text).text(ed.honors);
                }
                doc.moveDown(0.3);
            });
            doc.moveDown(0.5);
        }

        // Certifications Section
        const certifications = resume.sections?.certifications || [];
        if (certifications.length) {
            doc.fontSize(12).fillColor(colors.primary).text('CERTIFICATIONS');
            doc.moveTo(50, doc.y + 2).lineTo(160, doc.y + 2).strokeColor(colors.primary).lineWidth(1).stroke();
            doc.moveDown(0.4);

            certifications.forEach((cert) => {
                doc.fontSize(10).fillColor(colors.text).text(
                    `• ${cert.name}${cert.issuer ? ` - ${cert.issuer}` : ''}${cert.date ? ` (${cert.date})` : ''}`
                );
            });
        }

        doc.end();
    });
}

async function buildATSResumeDocx(resume) {
    const paragraphs = [];

    // Header - Name centered and prominent
    paragraphs.push(new Paragraph({
        children: [new TextRun({ text: resume.fullName || 'Professional', bold: true, size: 32 })],
        alignment: 'center',
        spacing: { after: 100 }
    }));

    // Headline
    if (resume.headline) {
        paragraphs.push(new Paragraph({
            children: [new TextRun({ text: resume.headline, italics: true, size: 22, color: '666666' })],
            alignment: 'center',
            spacing: { after: 100 }
        }));
    }

    // Contact info - all on one line, centered
    const contactParts = [
        resume.contact?.email,
        resume.contact?.phone,
        resume.contact?.location,
        resume.contact?.linkedin,
        resume.contact?.github
    ].filter(Boolean);

    if (contactParts.length) {
        paragraphs.push(new Paragraph({
            children: [new TextRun({ text: contactParts.join(' | '), size: 20, color: '666666' })],
            alignment: 'center',
            spacing: { after: 200 }
        }));
    }

    // Professional Summary
    if (resume.summary) {
        paragraphs.push(new Paragraph({
            children: [new TextRun({ text: 'PROFESSIONAL SUMMARY', bold: true, size: 24 })],
            spacing: { before: 200, after: 100 },
            border: { bottom: { color: '000000', size: 6, style: 'single' } }
        }));
        paragraphs.push(new Paragraph({
            children: [new TextRun({ text: resume.summary, size: 22 })],
            spacing: { after: 200 }
        }));
    }

    // Experience Section
    const experience = resume.sections?.experience || [];
    if (experience.length) {
        paragraphs.push(new Paragraph({
            children: [new TextRun({ text: 'PROFESSIONAL EXPERIENCE', bold: true, size: 24 })],
            spacing: { before: 200, after: 100 },
            border: { bottom: { color: '000000', size: 6, style: 'single' } }
        }));

        experience.forEach((item) => {
            // Job title and company
            paragraphs.push(new Paragraph({
                children: [
                    new TextRun({ text: item.title || 'Position', bold: true, size: 22 }),
                    new TextRun({ text: ` | ${item.company || 'Company'}`, size: 22 })
                ],
                spacing: { before: 100 }
            }));

            // Location and dates
            const dateRange = joinLine([item.start, item.end || 'Present'], ' - ');
            paragraphs.push(new Paragraph({
                children: [new TextRun({
                    text: joinLine([item.location, dateRange], ' | '),
                    size: 20,
                    italics: true,
                    color: '666666'
                })],
                spacing: { after: 50 }
            }));

            // Bullet points
            (item.highlights || []).forEach((point) => {
                paragraphs.push(new Paragraph({
                    children: [new TextRun({ text: point, size: 22 })],
                    bullet: { level: 0 },
                    spacing: { after: 50 }
                }));
            });
            paragraphs.push(new Paragraph({ spacing: { after: 150 } }));
        });
    }

    // Projects Section
    const projects = resume.sections?.projects || [];
    if (projects.length) {
        paragraphs.push(new Paragraph({
            children: [new TextRun({ text: 'PROJECTS', bold: true, size: 24 })],
            spacing: { before: 200, after: 100 },
            border: { bottom: { color: '000000', size: 6, style: 'single' } }
        }));

        projects.forEach((proj) => {
            // Project name with tech stack
            const techStr = proj.tech?.length ? ` | ${proj.tech.join(', ')}` : '';
            paragraphs.push(new Paragraph({
                children: [
                    new TextRun({ text: proj.name || 'Project', bold: true, size: 22 }),
                    new TextRun({ text: techStr, size: 20, color: '666666' })
                ],
                spacing: { before: 100 }
            }));

            // URL if available
            if (proj.url) {
                paragraphs.push(new Paragraph({
                    children: [new TextRun({ text: proj.url, size: 20, color: '0066CC' })],
                    spacing: { after: 50 }
                }));
            }

            // Description
            if (proj.description) {
                paragraphs.push(new Paragraph({
                    children: [new TextRun({ text: proj.description, size: 22 })],
                    spacing: { after: 50 }
                }));
            }

            // Impact
            if (proj.impact) {
                paragraphs.push(new Paragraph({
                    children: [
                        new TextRun({ text: 'Impact: ', bold: true, size: 22 }),
                        new TextRun({ text: proj.impact, size: 22 })
                    ],
                    spacing: { after: 50 }
                }));
            }

            // Highlights
            (proj.highlights || []).forEach((point) => {
                paragraphs.push(new Paragraph({
                    children: [new TextRun({ text: point, size: 22 })],
                    bullet: { level: 0 }
                }));
            });
            paragraphs.push(new Paragraph({ spacing: { after: 150 } }));
        });
    }

    // Technical Skills Section
    const skills = resume.sections?.skills || {};
    const hasSkills = skills.languages?.length || skills.frameworks?.length ||
        skills.cloud_devops?.length || skills.databases?.length ||
        skills.tools?.length || skills.core?.length;

    if (hasSkills) {
        paragraphs.push(new Paragraph({
            children: [new TextRun({ text: 'TECHNICAL SKILLS', bold: true, size: 24 })],
            spacing: { before: 200, after: 100 },
            border: { bottom: { color: '000000', size: 6, style: 'single' } }
        }));

        const skillSections = [
            { label: 'Languages', items: skills.languages || skills.core },
            { label: 'Frameworks & Libraries', items: skills.frameworks },
            { label: 'Cloud & DevOps', items: skills.cloud_devops },
            { label: 'Databases', items: skills.databases },
            { label: 'Tools', items: skills.tools },
            { label: 'Soft Skills', items: skills.soft_skills || skills.soft }
        ].filter(s => s.items?.length);

        skillSections.forEach(section => {
            paragraphs.push(new Paragraph({
                children: [
                    new TextRun({ text: `${section.label}: `, bold: true, size: 22 }),
                    new TextRun({ text: section.items.join(', '), size: 22 })
                ],
                spacing: { after: 50 }
            }));
        });
    }

    // Education Section
    const education = resume.sections?.education || [];
    if (education.length) {
        paragraphs.push(new Paragraph({
            children: [new TextRun({ text: 'EDUCATION', bold: true, size: 24 })],
            spacing: { before: 200, after: 100 },
            border: { bottom: { color: '000000', size: 6, style: 'single' } }
        }));

        education.forEach((ed) => {
            paragraphs.push(new Paragraph({
                children: [
                    new TextRun({ text: ed.degree || ed.school || 'Education', bold: true, size: 22 })
                ]
            }));

            if (ed.school && ed.degree) {
                paragraphs.push(new Paragraph({
                    children: [new TextRun({
                        text: joinLine([ed.school, ed.location, ed.year], ' | '),
                        size: 20,
                        color: '666666'
                    })]
                }));
            }

            if (ed.gpa) {
                paragraphs.push(new Paragraph({
                    children: [new TextRun({ text: `GPA: ${ed.gpa}`, size: 20 })]
                }));
            }

            if (ed.honors) {
                paragraphs.push(new Paragraph({
                    children: [new TextRun({ text: ed.honors, size: 20, italics: true })]
                }));
            }
            paragraphs.push(new Paragraph({ spacing: { after: 100 } }));
        });
    }

    // Certifications Section
    const certifications = resume.sections?.certifications || [];
    if (certifications.length) {
        paragraphs.push(new Paragraph({
            children: [new TextRun({ text: 'CERTIFICATIONS', bold: true, size: 24 })],
            spacing: { before: 200, after: 100 },
            border: { bottom: { color: '000000', size: 6, style: 'single' } }
        }));

        certifications.forEach((cert) => {
            const certText = `${cert.name}${cert.issuer ? ` - ${cert.issuer}` : ''}${cert.date ? ` (${cert.date})` : ''}`;
            paragraphs.push(new Paragraph({
                children: [new TextRun({ text: certText, size: 22 })],
                bullet: { level: 0 }
            }));
        });
    }

    const doc = new Document({
        sections: [
            {
                properties: {
                    page: {
                        margin: {
                            top: 720,    // 0.5 inch
                            right: 720,
                            bottom: 720,
                            left: 720
                        }
                    }
                },
                children: paragraphs
            }
        ]
    });

    return Packer.toBuffer(doc);
}

// In-memory store for demo mode
const demoCareerPaths = new Map();
const demoConversations = new Map();
const demoAtsResumes = new Map(); // key: userId or 'anonymous' -> array of {id, resume, createdAt}

/**
 * POST /api/career/analyze
 * Analyze user profile and generate career recommendations
 */
router.post('/analyze', 
    rateLimit('aiAnalysis'),
    guardPromptInjection(['skills', 'interests']),
    optionalAuth, 
    upload.single('resume'),
    validateFile('resume'),
    async (req, res) => {
    try {
        const { name, skills, interests, github } = req.body;

        // Validate required fields
        if (!skills && !interests && !req.file) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Please provide skills, interests, or upload a resume'
            });
        }

        let resumeText = '';
        let resumeData = null;
        let extractedExperience = null;

        // Process resume if uploaded (using advanced parser)
        if (req.file) {
            console.log(`📄 Processing resume with Advanced Parser: ${req.file.originalname}`);
            resumeData = await processResume(req.file.buffer);

            if (resumeData.success) {
                resumeText = resumeData.parsed.rawText;
                extractedExperience = {
                    level: resumeData.parsed.experienceLevel?.level || 'unknown',
                    yearsOfExperience: resumeData.parsed.experience?.yearsOfExperience || null,
                    skills: resumeData.parsed.skills?.all || [],
                    topSkills: resumeData.parsed.skills?.topSkills || [],
                    skillsByCategory: resumeData.parsed.skills?.byCategory || {},
                    education: resumeData.parsed.education || [],
                    certifications: resumeData.parsed.certifications || [],
                    projects: resumeData.parsed.projects || []
                };
                console.log(`   ✅ Extracted ${resumeData.pdf.numPages} pages`);
                console.log(`   📊 Found ${resumeData.parsed.skills?.all?.length || 0} skills`);
                console.log(`   💼 Experience Level: ${extractedExperience.level} (${extractedExperience.yearsOfExperience || 'N/A'} years)`);
                console.log(`   🎓 Education: ${resumeData.parsed.education?.length || 0} entries`);
                console.log(`   📜 Certifications: ${resumeData.parsed.certifications?.length || 0}`);
            } else {
                console.warn(`   ⚠️ Could not parse resume: ${resumeData.error}`);
            }
        }

        // Prepare profile data for AI analysis
        const profileData = {
            name: name || 'User',
            skills: skills || (resumeData?.parsed?.skills?.extractedSkills?.join(', ') || ''),
            interests: interests || '',
            github: github || resumeData?.parsed?.contact?.github || '',
            resumeText,
            experienceLevel: extractedExperience?.level,
            yearsOfExperience: extractedExperience?.yearsOfExperience
        };

        console.log(`🔍 Analyzing career for: ${profileData.name} using LLM Rotation`);

        // Try AI-powered career analysis first, fall back to offline if all LLMs fail
        let careerAnalysis;
        let usedOfflineFallback = false;

        try {
            careerAnalysis = await analyzeCareerWithAI(profileData);

            // Check if we got a mock response (indicates LLM failure)
            if (careerAnalysis._meta?.provider === 'mock') {
                console.log('   ⚠️ LLM returned mock response, using enhanced offline analysis');
                careerAnalysis = generateOfflineAnalysis(profileData);
                usedOfflineFallback = true;
            }
        } catch (llmError) {
            console.error('   ❌ All LLMs failed, using offline fallback:', llmError.message);
            careerAnalysis = generateOfflineAnalysis(profileData);
            usedOfflineFallback = true;
        }

        // Enhance with resume data if available
        if (extractedExperience) {
            careerAnalysis.resumeAnalysis = {
                experienceLevel: extractedExperience.level,
                yearsOfExperience: extractedExperience.yearsOfExperience,
                topSkills: extractedExperience.topSkills.slice(0, 10),
                skillCategories: Object.keys(extractedExperience.skillsByCategory),
                education: extractedExperience.education,
                certifications: extractedExperience.certifications,
                projectCount: extractedExperience.projects.length
            };
        }

        // Create career path record
        const careerPathId = uuidv4();
        const now = new Date().toISOString();

        const inputData = {
            name: profileData.name,
            skills: profileData.skills.split(',').map(s => s.trim()).filter(Boolean),
            interests: profileData.interests,
            github: profileData.github,
            hasResume: !!req.file,
            experienceLevel: extractedExperience?.level || null,
            yearsOfExperience: extractedExperience?.yearsOfExperience || null
        };

        const progressData = {
            currentWeek: 0,
            completedTasks: [],
            startedAt: null
        };

        // Save to database or demo store
        if (isConnected() && req.user) {
            await query(
                `INSERT INTO career_paths (id, user_id, input, analysis, progress, created_at)
                 VALUES ($1, $2, $3, $4, $5, NOW())`,
                [careerPathId, req.user.id, JSON.stringify(inputData), JSON.stringify(careerAnalysis), JSON.stringify(progressData)]
            );
        } else {
            demoCareerPaths.set(careerPathId, {
                id: careerPathId,
                userId: req.user?.id || null,
                input: inputData,
                analysis: careerAnalysis,
                progress: progressData,
                createdAt: now
            });
        }

        console.log(`   ✅ Generated career path: ${careerAnalysis.role} (${careerAnalysis.matchScore}% match)`);
        if (usedOfflineFallback) {
            console.log(`   📴 Analysis powered by: OFFLINE FALLBACK`);
        }

        // Store analysis in Supermemory for long-term personalization (async)
        const userId = req.user?.id;
        if (userId) {
            // Store roadmap
            supermemory.storeRoadmap(userId, {
                targetRole: careerAnalysis.role,
                currentLevel: extractedExperience?.level || 'Beginner',
                skills: careerAnalysis.skills?.have || [],
                phases: careerAnalysis.roadmap || []
            }).catch(err => console.warn('Supermemory roadmap store failed:', err.message));

            // Store skill assessment
            supermemory.storeSkillAssessment(userId, {
                score: careerAnalysis.matchScore,
                strengths: careerAnalysis.skills?.have || [],
                gaps: careerAnalysis.skills?.missing || [],
                recommendations: careerAnalysis.alternativeRoles || []
            }).catch(err => console.warn('Supermemory skill store failed:', err.message));

            // Store resume data if uploaded
            if (resumeData?.success) {
                supermemory.storeResumeData(userId, {
                    name: profileData.name,
                    skills: extractedExperience?.skills || [],
                    yearsOfExperience: extractedExperience?.yearsOfExperience,
                    education: extractedExperience?.education?.join(', '),
                    targetRole: careerAnalysis.role
                }, careerAnalysis.skills?.missing || []).catch(err => console.warn('Supermemory resume store failed:', err.message));
            }
        }

        res.json({
            success: true,
            id: careerPathId,
            ...careerAnalysis,
            resumeProcessed: resumeData?.success || false,
            extractedSkills: resumeData?.parsed?.skills?.all || resumeData?.parsed?.extractedSkills || [],
            resumeAnalysis: careerAnalysis.resumeAnalysis || null,
            usedOfflineFallback
        });

    } catch (error) {
        console.error('Career analysis error:', error);
        res.status(500).json({
            error: 'Analysis failed',
            message: 'Failed to analyze career path. Please try again.'
        });
    }
});

/**
 * GET /api/career/paths
 * Get user's saved career paths
 */
router.get('/paths', authenticateToken, async (req, res) => {
    try {
        let paths = [];

        if (isConnected()) {
            const result = await query(
                `SELECT id, user_id, input, analysis, progress, created_at
                 FROM career_paths
                 WHERE user_id = $1
                 ORDER BY created_at DESC`,
                [req.user.id]
            );

            paths = result.rows.map(row => ({
                id: row.id,
                userId: row.user_id,
                input: row.input,
                analysis: row.analysis,
                progress: row.progress,
                createdAt: row.created_at
            }));
        } else {
            // Demo mode
            paths = Array.from(demoCareerPaths.values())
                .filter(p => p.userId === req.user.id)
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }

        res.json({ paths });

    } catch (error) {
        console.error('Get career paths error:', error);
        res.status(500).json({
            error: 'Server error',
            message: 'Failed to get career paths'
        });
    }
});

/**
 * GET /api/career/paths/:id
 * Get a specific career path
 */
router.get('/paths/:id', optionalAuth, async (req, res) => {
    try {
        const { id } = req.params;
        let path = null;

        if (isConnected()) {
            const result = await query(
                `SELECT id, user_id, input, analysis, progress, created_at
                 FROM career_paths
                 WHERE id = $1`,
                [id]
            );

            if (result.rows.length > 0) {
                const row = result.rows[0];
                path = {
                    id: row.id,
                    userId: row.user_id,
                    input: row.input,
                    analysis: row.analysis,
                    progress: row.progress,
                    createdAt: row.created_at
                };
            }
        } else {
            path = demoCareerPaths.get(id) || null;
        }

        if (!path) {
            return res.status(404).json({
                error: 'Not found',
                message: 'Career path not found'
            });
        }

        // Check authorization for private paths
        if (path.userId && path.userId !== req.user?.id) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Access denied'
            });
        }

        res.json({ path });

    } catch (error) {
        console.error('Get career path error:', error);
        res.status(500).json({
            error: 'Server error',
            message: 'Failed to get career path'
        });
    }
});

/**
 * PUT /api/career/paths/:id/progress
 * Update progress on a career path
 */
router.put('/paths/:id/progress', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { currentWeek, completedTask } = req.body;

        let path = null;

        if (isConnected()) {
            // Get current path
            const result = await query(
                `SELECT id, user_id, progress FROM career_paths WHERE id = $1 AND user_id = $2`,
                [id, req.user.id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'Career path not found' });
            }

            const row = result.rows[0];
            let progress = row.progress || { currentWeek: 0, completedTasks: [], startedAt: null };

            // Update progress
            if (currentWeek !== undefined) progress.currentWeek = currentWeek;
            if (completedTask && !progress.completedTasks.includes(completedTask)) {
                progress.completedTasks.push(completedTask);
            }
            if (!progress.startedAt) progress.startedAt = new Date().toISOString();

            // Save updated progress
            await query(
                `UPDATE career_paths SET progress = $1 WHERE id = $2`,
                [JSON.stringify(progress), id]
            );

            path = { id: row.id, userId: row.user_id, progress };
        } else {
            path = demoCareerPaths.get(id);
            if (!path || path.userId !== req.user.id) {
                return res.status(404).json({ error: 'Career path not found' });
            }

            if (currentWeek !== undefined) path.progress.currentWeek = currentWeek;
            if (completedTask && !path.progress.completedTasks.includes(completedTask)) {
                path.progress.completedTasks.push(completedTask);
            }
            if (!path.progress.startedAt) path.progress.startedAt = new Date().toISOString();
        }

        res.json({
            message: 'Progress updated',
            progress: path.progress
        });

    } catch (error) {
        console.error('Update progress error:', error);
        res.status(500).json({
            error: 'Server error',
            message: 'Failed to update progress'
        });
    }
});

/**
 * POST /api/career/chat
 * Chat with AI career advisor (with Supermemory integration)
 */
router.post('/chat', 
    rateLimit('aiChat'),
    guardPromptInjection(['message']),
    optionalAuth, 
    async (req, res) => {
    try {
        const { message, conversationId, model } = req.body;

        if (!message) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Message is required'
            });
        }

        // Get or create conversation
        let convId = conversationId || uuidv4();
        const userId = req.user?.id || 'anonymous';
        let conversation = demoConversations.get(convId) || {
            id: convId,
            userId: userId,
            messages: [],
            createdAt: new Date().toISOString()
        };

        // Build memory context from Supermemory (for authenticated users)
        let memoryContext = null;
        let memoryInsights = null;
        if (userId !== 'anonymous') {
            try {
                memoryContext = await supermemory.buildMemoryContext(userId, message);
                if (memoryContext) {
                    console.log(`🧠 Supermemory context loaded for user ${userId}`);
                }
            } catch (memErr) {
                console.warn('   ⚠️ Supermemory context failed:', memErr.message);
            }
        }

        // Add user message
        conversation.messages.push({
            role: 'user',
            content: message,
            timestamp: new Date().toISOString()
        });

        // Prepare messages with memory context
        const messagesWithContext = memoryContext
            ? [
                { role: 'system', content: `Here is context about this user from previous interactions:\n\n${memoryContext}\n\nUse this context to provide personalized advice.` },
                ...conversation.messages
            ]
            : conversation.messages;

        // Get AI response using selected model (or auto-rotation if not specified)
        const response = await chatWithAI(messagesWithContext, message, model);

        // Add assistant message
        conversation.messages.push({
            role: 'assistant',
            content: response.message,
            timestamp: new Date().toISOString()
        });

        // Save conversation
        demoConversations.set(convId, conversation);

        // Store conversation in Supermemory (async, don't block response)
        if (userId !== 'anonymous' && conversation.messages.length >= 4) {
            supermemory.storeConversation(userId, conversation.messages.slice(-4), {
                conversationId: convId,
                topic: message.substring(0, 100)
            }).catch(err => console.warn('Supermemory store failed:', err.message));
        }

        res.json({
            conversationId: convId,
            message: response.message,
            suggestions: response.suggestions,
            hasMemory: !!memoryContext
        });

    } catch (error) {
        console.error('Chat error:', error);
        res.status(500).json({
            error: 'Chat failed',
            message: 'Failed to process chat message'
        });
    }
});

/**
 * POST /api/career/resume/ats
 * Generate an ATS-friendly resume with optional PDF upload
 */
router.post('/resume/ats', 
    rateLimit('aiResume'),
    authenticateToken, 
    upload.single('resume'),
    validateFile('resume'),
    async (req, res) => {
    try {
        let profile = {};
        const { model } = req.body;

        if (req.body.profile) {
            try {
                profile = JSON.parse(req.body.profile);
            } catch (parseErr) {
                return res.status(400).json({
                    error: 'Invalid profile payload',
                    message: 'profile must be valid JSON'
                });
            }
        } else {
            profile = { ...req.body };
        }

        if (!req.file && !profile.summary && !profile.skills) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Provide a resume upload or summary/skills to rewrite'
            });
        }

        let resumeText = '';
        let resumeData = null;

        if (req.file) {
            console.log(`📄 ATS resume rewrite: parsing ${req.file.originalname}`);
            resumeData = await processResume(req.file.buffer);
            if (resumeData.success) {
                resumeText = resumeData.parsed.rawText;
            } else {
                console.warn(`   ⚠️ ATS resume parser failed: ${resumeData.error}`);
            }
        }

        const mergedProfile = {
            fullName: profile.fullName || profile.name || 'Candidate',
            headline: profile.headline || profile.title || '',
            targetRole: profile.targetRole || profile.role || 'Software Engineer',
            email: profile.email || profile.contactEmail || '',
            phone: profile.phone || '',
            location: profile.location || '',
            summary: profile.summary || resumeData?.parsed?.summary || '',
            skills: profile.skills || (resumeData?.parsed?.skills?.all || []).join(', '),
            experience: profile.experience || resumeData?.parsed?.experience || [],
            education: profile.education || resumeData?.parsed?.education || [],
            projects: profile.projects || resumeData?.parsed?.projects || [],
            resumeText: resumeText || profile.resumeText || ''
        };

        const atsResume = await generateATSResume(mergedProfile, {
            resumeText,
            preferredModel: model || null
        });

        const pdfBuffer = await buildATSResumePDF(atsResume);
        const docxBuffer = await buildATSResumeDocx(atsResume);
        const baseName = (mergedProfile.fullName || mergedProfile.targetRole || 'resume')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '') || 'resume';

        // Persist resume for authenticated users (DB if available, otherwise in-memory for this user)
        try {
            if (isConnected()) {
                await query(
                    `INSERT INTO ats_resumes (user_id, resume, created_at)
                     VALUES ($1, $2, NOW())`,
                    [req.user.id, JSON.stringify(atsResume)]
                );
            } else {
                const owner = req.user.id;
                const arr = demoAtsResumes.get(owner) || [];
                arr.push({ id: uuidv4(), resume: atsResume, createdAt: new Date().toISOString() });
                demoAtsResumes.set(owner, arr);
            }
        } catch (persistErr) {
            console.warn('   ⚠️ Failed to persist ATS resume:', persistErr.message);
        }

        res.json({
            success: true,
            resume: atsResume,
            parsedResume: resumeData?.parsed || null,
            files: {
                pdf: pdfBuffer.toString('base64'),
                docx: docxBuffer.toString('base64'),
                pdfFilename: `${baseName}-ats.pdf`,
                docxFilename: `${baseName}-ats.docx`
            },
            provider: atsResume._meta?.provider || null
        });

    } catch (error) {
        console.error('ATS resume generation error:', error);
        res.status(500).json({
            error: 'Resume generation failed',
            message: 'Unable to generate ATS resume. Please try again.'
        });
    }
});

/**
 * GET /api/career/resumes
 * List saved ATS resumes for the authenticated user
 */
router.get('/resumes', authenticateToken, async (req, res) => {
    try {
        let resumes = [];

        if (isConnected()) {
            const result = await query(
                `SELECT id, user_id, resume, created_at
                 FROM ats_resumes
                 WHERE user_id = $1
                 ORDER BY created_at DESC`,
                [req.user.id]
            );

            resumes = result.rows.map(row => ({
                id: row.id,
                userId: row.user_id,
                resume: row.resume,
                createdAt: row.created_at
            }));
        } else {
            const owner = req.user.id;
            const arr = demoAtsResumes.get(owner) || [];
            resumes = arr.map(r => ({ id: r.id, userId: owner, resume: r.resume, createdAt: r.createdAt }));
        }

        res.json({ resumes });
    } catch (error) {
        console.error('Get resumes error:', error);
        res.status(500).json({
            error: 'Server error',
            message: 'Failed to get resumes'
        });
    }
});

/**
 * GET /api/career/resumes/:id
 * Get a specific ATS resume and return generated files for download
 */
router.get('/resumes/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        let record = null;

        if (isConnected()) {
            const result = await query(
                `SELECT id, user_id, resume, created_at
                 FROM ats_resumes
                 WHERE id = $1 AND user_id = $2`,
                [id, req.user.id]
            );

            if (result.rows.length > 0) {
                record = result.rows[0];
            }
        } else {
            const owner = req.user.id;
            const arr = demoAtsResumes.get(owner) || [];
            const found = arr.find(r => r.id === id);
            if (found) {
                record = { id, user_id: owner, resume: found.resume, created_at: found.createdAt };
            }
        }

        if (!record) {
            return res.status(404).json({ error: 'Not found', message: 'Resume not found' });
        }

        const atsResume = record.resume;
        const pdfBuffer = await buildATSResumePDF(atsResume);
        const docxBuffer = await buildATSResumeDocx(atsResume);
        const baseName = (atsResume.fullName || atsResume.targetRole || 'resume')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '') || 'resume';

        res.json({
            resume: atsResume,
            files: {
                pdf: pdfBuffer.toString('base64'),
                docx: docxBuffer.toString('base64'),
                pdfFilename: `${baseName}-ats.pdf`,
                docxFilename: `${baseName}-ats.docx`
            },
            createdAt: record.created_at
        });
    } catch (error) {
        console.error('Get resume error:', error);
        res.status(500).json({ error: 'Server error', message: 'Failed to get resume' });
    }
});

/**
 * GET /api/career/resources
 * Get personalized learning resources based on role and skills
 */
router.get('/resources', async (req, res) => {
    try {
        const { role, skills } = req.query;

        if (!role) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Role parameter is required for personalized resources'
            });
        }

        console.log(`📚 Fetching resources for role: ${role}, skills: ${skills || 'none'}`);

        // Fetch dynamic personalized resources based on role and skills
        const dynamicResources = await fetchDynamicResources(role, skills);

        // Transform to match frontend expected format
        const resources = {
            courses: dynamicResources.courses.slice(0, 6).map(course => ({
                title: course.title,
                provider: course.provider,
                url: course.url,
                type: course.type || 'course',
                level: course.level || 'beginner'
            })),
            tools: dynamicResources.tools.slice(0, 5).map(tool => ({
                name: tool.name,
                description: tool.description,
                url: tool.url,
                category: tool.category || 'tool'
            })),
            communities: dynamicResources.communities.slice(0, 5).map(community => ({
                name: community.name,
                url: community.url,
                description: community.description,
                type: community.type || 'community'
            })),
            meta: {
                role: dynamicResources.role,
                skills: dynamicResources.skills,
                generatedAt: dynamicResources.timestamp,
                cached: dynamicResources.cached || false,
                personalized: true
            }
        };

        res.json({ resources });

    } catch (error) {
        console.error('Get resources error:', error);
        res.status(500).json({
            error: 'Server error',
            message: 'Failed to get personalized resources'
        });
    }
});

/**
 * POST /api/career/validate-skills
 * Validate skills against known database and get suggestions
 */
router.post('/validate-skills', 
    rateLimit('marketData'),
    async (req, res) => {
    try {
        const { skills } = req.body;

        if (!skills) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Skills input is required'
            });
        }

        console.log(`🔍 Validating skills: ${skills.substring(0, 50)}...`);
        const validation = validateSkills(skills);

        res.json({
            success: true,
            ...validation
        });

    } catch (error) {
        console.error('Skills validation error:', error);
        res.status(500).json({
            error: 'Validation failed',
            message: 'Failed to validate skills'
        });
    }
});

/**
 * GET /api/career/market-intel/countries
 * Get list of supported countries for market intelligence
 */
router.get('/market-intel/countries', (req, res) => {
    try {
        const countries = getMarketCountries();
        res.json({ success: true, countries });
    } catch (error) {
        console.error('Countries fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch countries' });
    }
});

/**
 * POST /api/career/market-intel
 * Get comprehensive market intelligence for skills with country support
 */
router.post('/market-intel', 
    rateLimit('marketData'),
    async (req, res) => {
    try {
        const { skills, country = 'us' } = req.body;

        if (!skills) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Skills input is required'
            });
        }

        // Handle skills as both array and string
        const skillsArray = Array.isArray(skills)
            ? skills
            : skills.split(',').map(s => s.trim()).filter(Boolean);

        const skillsPreview = skillsArray.slice(0, 3).join(', ') + (skillsArray.length > 3 ? '...' : '');

        console.log(`📊 Getting market intelligence for: ${skillsPreview} in ${country}`);

        // First validate the skills
        const validation = validateSkills(skillsArray.join(', '));

        if (!validation.valid) {
            return res.status(400).json({
                error: 'Invalid skills',
                message: 'No valid skills found',
                suggestions: validation.suggestions
            });
        }

        // Get enhanced market intelligence with real-time data
        const marketData = await getEnhancedMarketIntel(validation.validated, country);

        res.json({
            success: true,
            validatedSkills: validation.validated,
            invalidSkills: validation.invalid,
            categories: validation.categories,
            ...marketData
        });

    } catch (error) {
        console.error('Market intel error:', error);
        res.status(500).json({
            error: 'Market analysis failed',
            message: 'Failed to get market intelligence'
        });
    }
});

/**
 * POST /api/career/github-analyze
 * Analyze GitHub profile and extract skills
 */
router.post('/github-analyze', 
    rateLimit('marketData'),
    async (req, res) => {
    try {
        const { githubUrl } = req.body;

        if (!githubUrl) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'GitHub URL is required'
            });
        }

        console.log(`🐙 Analyzing GitHub profile: ${githubUrl}`);
        const analysis = await analyzeGitHubProfile(githubUrl);

        if (!analysis.success) {
            return res.status(400).json({
                error: 'GitHub analysis failed',
                message: analysis.error
            });
        }

        // Get market intel for extracted skills
        let marketData = null;
        if (analysis.extractedSkills?.length > 0) {
            marketData = getMarketIntelligence(analysis.extractedSkills);
        }

        res.json({
            success: true,
            ...analysis,
            marketIntelligence: marketData
        });

    } catch (error) {
        console.error('GitHub analysis error:', error);
        res.status(500).json({
            error: 'GitHub analysis failed',
            message: 'Failed to analyze GitHub profile'
        });
    }
});

/**
 * POST /api/career/comprehensive-analyze
 * Full career analysis with validation, GitHub, and market data
 */
router.post('/comprehensive-analyze', 
    rateLimit('aiAnalysis'),
    optionalAuth, 
    validateFile({ maxSize: 5 * 1024 * 1024, types: ['application/pdf'] }),
    upload.single('resume'), 
    async (req, res) => {
    try {
        const { name, skills, interests, github } = req.body;

        if (!skills && !interests && !req.file && !github) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Please provide skills, interests, GitHub, or upload a resume'
            });
        }

        let resumeText = '';
        let resumeData = null;

        // Process resume if uploaded
        if (req.file) {
            console.log(`📄 Processing resume: ${req.file.originalname}`);
            resumeData = await processResume(req.file.buffer);
            if (resumeData.success) {
                resumeText = resumeData.parsed.rawText;
            }
        }

        // Combine all skill sources
        const allSkills = [
            skills || '',
            resumeData?.parsed?.extractedSkills?.join(', ') || ''
        ].filter(Boolean).join(', ');

        // Step 1: Validate skills
        console.log(`🔍 Step 1: Validating skills...`);
        const skillValidation = validateSkills(allSkills);

        // Step 2: Analyze GitHub if provided
        let githubAnalysis = null;
        const githubUrl = github || resumeData?.parsed?.contact?.github;
        if (githubUrl) {
            console.log(`🐙 Step 2: Analyzing GitHub profile...`);
            githubAnalysis = await analyzeGitHubProfile(githubUrl);

            // Add GitHub skills to validated skills
            if (githubAnalysis.success && githubAnalysis.extractedSkills) {
                githubAnalysis.extractedSkills.forEach(skill => {
                    if (!skillValidation.validated.includes(skill)) {
                        skillValidation.validated.push(skill);
                    }
                });
            }
        }

        // Step 3: Get market intelligence
        console.log(`📊 Step 3: Getting market intelligence...`);
        const marketData = getMarketIntelligence(skillValidation.validated);

        // Step 4: Get career recommendations
        console.log(`🎯 Step 4: Generating career recommendations...`);
        skillValidation.categories = {};
        const recommendations = getCareerRecommendations(skillValidation, marketData, githubAnalysis);

        // Step 5: Get AI-powered analysis
        console.log(`🤖 Step 5: Getting AI-powered analysis...`);
        const profileData = {
            name: name || 'User',
            skills: skillValidation.validated.join(', '),
            interests: interests || '',
            github: githubUrl || '',
            resumeText,
            validatedSkillCount: skillValidation.validated.length,
            marketContext: `Average demand: ${marketData.summary.averageDemand}%, Salary range: $${marketData.salaryRange.min}-$${marketData.salaryRange.max}`
        };

        const aiAnalysis = await analyzeCareerWithAI(profileData);

        // Create comprehensive result
        const careerPathId = uuidv4();
        const result = {
            success: true,
            id: careerPathId,

            // AI Analysis
            role: aiAnalysis.role,
            matchScore: aiAnalysis.matchScore,
            summary: aiAnalysis.summary,
            roadmap: aiAnalysis.roadmap,
            alternativeRoles: aiAnalysis.alternativeRoles,

            // Enhanced data
            skillValidation: {
                validated: skillValidation.validated,
                invalid: skillValidation.invalid,
                suggestions: skillValidation.suggestions,
                stats: skillValidation.stats
            },

            marketIntelligence: {
                summary: marketData.summary,
                hotSkills: marketData.hotSkills,
                emergingSkills: marketData.emergingSkills,
                salaryRange: marketData.salaryRange
            },

            githubProfile: githubAnalysis?.success ? {
                username: githubAnalysis.profile.username,
                activityScore: githubAnalysis.activityScore,
                activityLevel: githubAnalysis.activityLevel,
                languages: githubAnalysis.languages,
                topRepos: githubAnalysis.topRepos
            } : null,

            recommendations: recommendations,

            // Legacy compatibility
            skills: aiAnalysis.skills || {
                have: skillValidation.validated,
                missing: aiAnalysis.skills?.missing || []
            },
            resources: aiAnalysis.resources || [],

            resumeProcessed: resumeData?.success || false
        };

        // Save to database if authenticated
        if (isConnected() && req.user) {
            await query(
                `INSERT INTO career_paths (id, user_id, input, analysis, progress, created_at)
                 VALUES ($1, $2, $3, $4, $5, NOW())`,
                [
                    careerPathId,
                    req.user.id,
                    JSON.stringify({ name, skills: skillValidation.validated, interests, github: githubUrl }),
                    JSON.stringify(result),
                    JSON.stringify({ currentWeek: 0, completedTasks: [], startedAt: null })
                ]
            );
        }

        console.log(`   ✅ Comprehensive analysis complete: ${result.role} (${result.matchScore}% match)`);
        console.log(`      📊 Market demand: ${marketData.summary.averageDemand}%, Hot skills: ${marketData.hotSkills.join(', ')}`);

        res.json(result);

    } catch (error) {
        console.error('Comprehensive analysis error:', error);
        res.status(500).json({
            error: 'Analysis failed',
            message: 'Failed to complete comprehensive analysis. Please try again.'
        });
    }
});

// ==================================================================
// GLOBAL MARKET INTELLIGENCE ENDPOINTS (India-first, Global Scale)
// ==================================================================

/**
 * GET /api/career/countries
 * Get list of supported countries for dropdown
 */
router.get('/countries', (req, res) => {
    const countries = getSupportedCountries();
    res.json({
        success: true,
        defaultCountry: 'IN',
        countries
    });
});

/**
 * POST /api/career/salary-by-country
 * Get salary for a specific role in a specific country/city
 */
router.post('/salary-by-country', 
    rateLimit('marketData'),
    (req, res) => {
    try {
        const { role, countryCode, city, experienceLevel } = req.body;

        if (!role) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Role is required'
            });
        }

        console.log(`💰 Getting salary for ${role} in ${countryCode || 'IN'}${city ? ` (${city})` : ''}`);

        const salary = getSalaryByCountry(
            role,
            countryCode || 'IN',
            city || null,
            experienceLevel || 'mid'
        );

        res.json({
            success: true,
            ...salary
        });

    } catch (error) {
        console.error('Salary lookup error:', error);
        res.status(500).json({
            error: 'Salary lookup failed',
            message: 'Failed to get salary data'
        });
    }
});

/**
 * POST /api/career/salary-compare-global
 * Compare salaries across multiple countries
 */
router.post('/salary-compare-global', 
    rateLimit('marketData'),
    (req, res) => {
    try {
        const { role, experienceLevel, countries } = req.body;

        if (!role) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Role is required'
            });
        }

        console.log(`🌍 Comparing global salaries for ${role}`);

        const comparison = compareSalariesGlobally(
            role,
            experienceLevel || 'mid',
            countries || null
        );

        res.json({
            success: true,
            ...comparison
        });

    } catch (error) {
        console.error('Global salary comparison error:', error);
        res.status(500).json({
            error: 'Comparison failed',
            message: 'Failed to compare global salaries'
        });
    }
});

/**
 * POST /api/career/job-market
 * Get job market intelligence for a country
 */
router.post('/job-market', 
    rateLimit('marketData'),
    (req, res) => {
    try {
        const { countryCode, skills } = req.body;

        if (!countryCode) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Country code is required'
            });
        }

        console.log(`📊 Getting job market data for ${countryCode}`);

        // Validate skills if provided
        let validatedSkills = [];
        if (skills) {
            const validation = validateSkills(skills);
            validatedSkills = validation.validated;
        }

        const market = getJobMarketByCountry(countryCode, validatedSkills);

        if (!market.success) {
            return res.status(400).json({
                error: 'Country not supported',
                message: market.error
            });
        }

        res.json(market);

    } catch (error) {
        console.error('Job market error:', error);
        res.status(500).json({
            error: 'Market analysis failed',
            message: 'Failed to get job market data'
        });
    }
});

/**
 * POST /api/career/global-analysis
 * Full global career analysis with salary, market, and recommendations
 */
router.post('/global-analysis', 
    rateLimit('aiAnalysis'),
    async (req, res) => {
    try {
        const { role, skills, primaryCountry, compareWith } = req.body;

        if (!role) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Role is required'
            });
        }

        console.log(`🌐 Generating global career analysis for ${role} (Primary: ${primaryCountry || 'IN'})`);

        // Validate skills
        let validatedSkills = [];
        if (skills) {
            const validation = validateSkills(skills);
            validatedSkills = validation.validated;
        }

        const analysis = generateGlobalCareerAnalysis(
            role,
            validatedSkills,
            primaryCountry || 'IN',
            compareWith || ['US', 'GB', 'DE', 'SG', 'AE']
        );

        res.json({
            success: true,
            ...analysis
        });

    } catch (error) {
        console.error('Global analysis error:', error);
        res.status(500).json({
            error: 'Global analysis failed',
            message: 'Failed to generate global career analysis'
        });
    }
});

/**
 * GET /api/career/linkedin/auth
 * Initialize LinkedIn OAuth flow
 */
router.get('/linkedin/auth', (req, res) => {
    const { state } = req.query;
    const result = getLinkedInAuthUrl(state);

    if (!result.success) {
        return res.status(501).json({
            error: 'Not configured',
            message: result.error,
            setupInstructions: 'Set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET in .env'
        });
    }

    res.json(result);
});

/**
 * GET /api/career/linkedin/callback
 * Handle LinkedIn OAuth callback
 */
router.get('/linkedin/callback', async (req, res) => {
    const { code, state, error } = req.query;

    if (error) {
        return res.status(400).json({
            error: 'OAuth failed',
            message: error
        });
    }

    if (!code) {
        return res.status(400).json({
            error: 'Missing code',
            message: 'Authorization code is required'
        });
    }

    const result = await getLinkedInProfile(code);

    if (!result.success) {
        return res.status(400).json({
            error: 'Profile fetch failed',
            message: result.error
        });
    }

    // Return profile data (in production, you'd create/update user and redirect)
    res.json({
        success: true,
        message: 'LinkedIn profile linked successfully',
        profile: result.profile
    });
});

// ==================================================================
// REAL-TIME DATA ENDPOINTS (Live Exchange Rates, Job Scraping)
// ==================================================================

/**
 * GET /api/career/exchange-rates
 * Get live exchange rates for all supported currencies
 */
router.get('/exchange-rates', async (req, res) => {
    try {
        console.log('📊 Fetching live exchange rates...');
        const result = await getLiveExchangeRates('USD');

        if (!result.success) {
            return res.json({
                success: false,
                error: result.error,
                fallback: result.fallback,
                message: 'Using fallback rates'
            });
        }

        res.json(result);

    } catch (error) {
        console.error('Exchange rates error:', error);
        res.status(500).json({
            error: 'Failed to get exchange rates',
            message: error.message
        });
    }
});

/**
 * POST /api/career/jobs-live
 * Search for real-time job postings from multiple sources
 */
router.post('/jobs-live', 
    rateLimit('jobs'),
    async (req, res) => {
    try {
        const { query: searchQuery, country, limit } = req.body;

        if (!searchQuery) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Search query is required'
            });
        }

        console.log(`🔍 Live job search: ${searchQuery} in ${country || 'IN'}`);

        const result = await searchJobsMultiSource(
            searchQuery,
            country || 'IN',
            limit || 20
        );

        res.json({
            success: true,
            ...result
        });

    } catch (error) {
        console.error('Live jobs search error:', error);
        res.status(500).json({
            error: 'Job search failed',
            message: error.message
        });
    }
});

/**
 * POST /api/career/salary-live
 * Get real-time salary data for a role
 */
router.post('/salary-live', 
    rateLimit('marketData'),
    async (req, res) => {
    try {
        const { role, country } = req.body;

        if (!role) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Role is required'
            });
        }

        console.log(`💰 Live salary lookup: ${role} in ${country || 'IN'}`);

        const salaryData = await getRealTimeSalaryData(role, country || 'IN');

        // Also get live exchange rates for currency conversion
        const rates = await getLiveExchangeRates('USD');

        res.json({
            success: true,
            ...salaryData,
            exchangeRates: rates.success ? rates.rates : null
        });

    } catch (error) {
        console.error('Live salary lookup error:', error);
        res.status(500).json({
            error: 'Salary lookup failed',
            message: error.message
        });
    }
});

/**
 * POST /api/career/convert-salary
 * Convert salary between currencies using live rates
 */
router.post('/convert-salary', 
    rateLimit('marketData'),
    async (req, res) => {
    try {
        const { amount, fromCurrency, toCurrency } = req.body;

        if (!amount || !fromCurrency || !toCurrency) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Amount, fromCurrency, and toCurrency are required'
            });
        }

        console.log(`💱 Converting ${amount} ${fromCurrency} to ${toCurrency}`);

        const result = await convertSalary(amount, fromCurrency, toCurrency);

        res.json({
            success: true,
            ...result
        });

    } catch (error) {
        console.error('Currency conversion error:', error);
        res.status(500).json({
            error: 'Conversion failed',
            message: error.message
        });
    }
});

/**
 * POST /api/career/clear-cache
 * Clear all real-time data caches (admin endpoint)
 */
router.post('/clear-cache', 
    authenticateToken, // Admin only
    rateLimit('admin'),
    (req, res) => {
    clearRealTimeCache();
    res.json({
        success: true,
        message: 'All real-time data caches cleared'
    });
});

// ==================================================================
// JOB AGGREGATOR ENDPOINTS (15+ Platforms with Direct Apply URLs)
// ==================================================================

/**
 * POST /api/career/job-platforms
 * Get direct search URLs for all job platforms (user can click and apply)
 */
router.post('/job-platforms', 
    rateLimit('jobs'),
    (req, res) => {
    try {
        const { query, location, country } = req.body;

        if (!query) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Search query is required'
            });
        }

        console.log(`🔗 Generating job platform URLs for: ${query} in ${country || 'IN'}`);

        const platforms = generateJobSearchUrls(query, location || '', country || 'IN');

        res.json({
            success: true,
            query,
            country: country || 'IN',
            location: location || '',
            platforms,
            totalPlatforms: platforms.length,
            note: 'Click on any URL to search and apply directly on that platform'
        });

    } catch (error) {
        console.error('Job platforms error:', error);
        res.status(500).json({
            error: 'Failed to generate platform URLs',
            message: error.message
        });
    }
});

/**
 * POST /api/career/jobs-aggregate
 * Get aggregated job listings from multiple sources with apply URLs
 */
router.post('/jobs-aggregate', 
    rateLimit('jobs'),
    async (req, res) => {
    try {
        const { query, country, location, limit } = req.body;

        if (!query) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Search query is required'
            });
        }

        console.log(`🌐 Aggregating jobs for: ${query} in ${country || 'IN'}`);

        const result = await aggregateJobListings(
            query,
            country || 'IN',
            location || '',
            limit || 30
        );

        res.json({
            success: true,
            ...result
        });

    } catch (error) {
        console.error('Job aggregation error:', error);
        res.status(500).json({
            error: 'Job aggregation failed',
            message: error.message
        });
    }
});

/**
 * POST /api/career/salary-local
 * Get country-specific salary data (REAL local data, NOT converted from USD)
 */
router.post('/salary-local', 
    rateLimit('marketData'),
    (req, res) => {
    try {
        const { role, country, level } = req.body;

        if (!role) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Role is required'
            });
        }

        console.log(`💰 Getting local salary data for: ${role} in ${country || 'IN'}`);

        const salaryData = getLocalSalaryData(role, country || 'IN');

        // Format salaries for display
        const formattedSalaries = {};
        Object.entries(salaryData.salaryByLevel).forEach(([lvl, data]) => {
            formattedSalaries[lvl] = {
                ...data,
                formatted: {
                    min: formatSalary(data.min, salaryData.currency, salaryData.currencySymbol),
                    max: formatSalary(data.max, salaryData.currency, salaryData.currencySymbol),
                    median: formatSalary(data.median, salaryData.currency, salaryData.currencySymbol)
                }
            };
        });

        res.json({
            success: true,
            ...salaryData,
            formattedSalaries,
            requestedLevel: level ? formattedSalaries[level] : null
        });

    } catch (error) {
        console.error('Local salary error:', error);
        res.status(500).json({
            error: 'Salary lookup failed',
            message: error.message
        });
    }
});

/**
 * GET /api/career/resources
 * Get dynamic learning resources based on role and skills
 */
router.get('/resources', async (req, res) => {
    try {
        const { role, skills } = req.query;

        if (!role) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Role is required'
            });
        }

        console.log(`📚 Fetching dynamic resources for: ${role}`);

        // Parse skills from comma-separated string
        const skillsArray = skills
            ? skills.split(',').map(s => s.trim()).filter(Boolean)
            : [];

        const resources = await fetchDynamicResources(role, skillsArray);

        res.json({
            success: true,
            resources
        });

    } catch (error) {
        console.error('Resources error:', error);
        res.status(500).json({
            error: 'Resource fetch failed',
            message: error.message
        });
    }
});

// ==========================================
// SUPERMEMORY INTEGRATION ENDPOINTS
// ==========================================

/**
 * GET /api/career/memory/insights
 * Get user's memory insights and profile facts
 */
router.get('/memory/insights', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const insights = await supermemory.getMemoryInsights(userId);

        res.json({
            success: true,
            ...insights
        });
    } catch (error) {
        console.error('Memory insights error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get memory insights',
            message: error.message
        });
    }
});

/**
 * GET /api/career/memory/greeting
 * Get personalized greeting based on user memory
 */
router.get('/memory/greeting', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const userName = req.user.name;
        const greeting = await supermemory.getPersonalizedGreeting(userId, userName);

        res.json({
            success: true,
            ...greeting
        });
    } catch (error) {
        console.error('Memory greeting error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get greeting',
            message: error.message
        });
    }
});

/**
 * GET /api/career/memory/profile
 * Get user's memory profile with context
 */
router.get('/memory/profile', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { query } = req.query;
        const profile = await supermemory.getUserProfile(userId, query || '');

        res.json({
            success: true,
            ...profile
        });
    } catch (error) {
        console.error('Memory profile error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get memory profile',
            message: error.message
        });
    }
});

/**
 * POST /api/career/memory/search
 * Search user's memories
 */
router.post('/memory/search', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { query, limit } = req.body;

        if (!query) {
            return res.status(400).json({
                success: false,
                error: 'Query is required'
            });
        }

        const results = await supermemory.searchMemories(userId, query, { limit: limit || 5 });

        res.json({
            success: true,
            ...results
        });
    } catch (error) {
        console.error('Memory search error:', error);
        res.status(500).json({
            success: false,
            error: 'Memory search failed',
            message: error.message
        });
    }
});

/**
 * POST /api/career/memory/store
 * Store a custom memory (for frontend integrations)
 */
router.post('/memory/store', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { content, type, metadata } = req.body;

        if (!content) {
            return res.status(400).json({
                success: false,
                error: 'Content is required'
            });
        }

        const result = await supermemory.addMemory(content, userId, {
            type: type || 'custom',
            ...metadata
        });

        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Memory store error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to store memory',
            message: error.message
        });
    }
});

/**
 * POST /api/career/memory/goal
 * Store a career goal
 */
router.post('/memory/goal', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { goal, targetDate, priority, description, actionItems } = req.body;

        if (!goal) {
            return res.status(400).json({
                success: false,
                error: 'Goal is required'
            });
        }

        const result = await supermemory.storeCareerGoal(userId, {
            goal,
            targetDate,
            priority,
            description,
            actionItems: actionItems || []
        });

        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Goal store error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to store goal',
            message: error.message
        });
    }
});

/**
 * GET /api/career/memory/goals
 * Get user's career goals
 */
router.get('/memory/goals', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const goals = await supermemory.getCareerGoals(userId);

        res.json({
            success: true,
            ...goals
        });
    } catch (error) {
        console.error('Goals fetch error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get goals',
            message: error.message
        });
    }
});

/**
 * POST /api/career/memory/learning
 * Store learning progress
 */
router.post('/memory/learning', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { topic, course, status, completion, timeSpent, notes } = req.body;

        if (!topic && !course) {
            return res.status(400).json({
                success: false,
                error: 'Topic or course is required'
            });
        }

        const result = await supermemory.storeLearningProgress(userId, {
            topic,
            course,
            status,
            completion,
            timeSpent,
            notes
        });

        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Learning store error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to store learning progress',
            message: error.message
        });
    }
});

/**
 * GET /api/career/memory/learning
 * Get user's learning history
 */
router.get('/memory/learning', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const learning = await supermemory.getLearningHistory(userId);

        res.json({
            success: true,
            ...learning
        });
    } catch (error) {
        console.error('Learning fetch error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get learning history',
            message: error.message
        });
    }
});

/**
 * GET /api/career/memory/health
 * Check Supermemory API health
 */
router.get('/memory/health', async (req, res) => {
    try {
        const health = await supermemory.checkHealth();
        res.json({
            success: true,
            supermemory: health
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Health check failed',
            message: error.message
        });
    }
});

// ============================================================
// MARKET OBSERVABILITY ENDPOINTS
// ============================================================

/**
 * GET /api/career/observability
 * Get full market observability data (GitHub, StackOverflow, Layoffs, Alerts, Demand)
 */
router.get('/observability', async (req, res) => {
    try {
        const { skills } = req.query;
        const userSkills = skills ? skills.split(',').map(s => s.trim()) : [];

        console.log(`📊 Market Observability request for skills: ${userSkills.join(', ') || 'general'}`);

        const data = await getFullObservabilityData(userSkills);

        res.json({
            success: true,
            ...data
        });
    } catch (error) {
        console.error('Market observability error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get market observability data',
            message: error.message
        });
    }
});

/**
 * GET /api/career/observability/github
 * Get GitHub trending data
 */
router.get('/observability/github', async (req, res) => {
    try {
        const data = await getGitHubTrends();
        res.json({ success: true, ...data });
    } catch (error) {
        console.error('GitHub trends error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get GitHub trends',
            message: error.message
        });
    }
});

/**
 * GET /api/career/observability/stackoverflow
 * Get Stack Overflow trends
 */
router.get('/observability/stackoverflow', async (req, res) => {
    try {
        const data = await getStackOverflowTrends();
        res.json({ success: true, ...data });
    } catch (error) {
        console.error('Stack Overflow trends error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get Stack Overflow trends',
            message: error.message
        });
    }
});

/**
 * GET /api/career/observability/layoffs
 * Get layoff and hiring data
 */
router.get('/observability/layoffs', async (req, res) => {
    try {
        const data = await getLayoffData();
        res.json({ success: true, ...data });
    } catch (error) {
        console.error('Layoff data error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get layoff data',
            message: error.message
        });
    }
});

/**
 * GET /api/career/observability/alerts
 * Get market alerts based on user skills
 */
router.get('/observability/alerts', async (req, res) => {
    try {
        const { skills } = req.query;
        const userSkills = skills ? skills.split(',').map(s => s.trim()) : [];

        const data = await generateMarketAlerts(userSkills);
        res.json({ success: true, ...data });
    } catch (error) {
        console.error('Market alerts error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to generate market alerts',
            message: error.message
        });
    }
});

/**
 * GET /api/career/observability/demand
 * Get demand curves for specific skills
 */
router.get('/observability/demand', async (req, res) => {
    try {
        const { skills } = req.query;
        const skillList = skills
            ? skills.split(',').map(s => s.trim())
            : ['python', 'javascript', 'react', 'aws', 'kubernetes'];

        const data = await getDemandCurves(skillList);
        res.json({ success: true, ...data });
    } catch (error) {
        console.error('Demand curves error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get demand curves',
            message: error.message
        });
    }
});

// ============================================================================
// ADVANCED MARKET INTELLIGENCE ENDPOINTS (v2)
// ============================================================================

/**
 * POST /api/career/market-intel-v2
 * Advanced market intelligence with 500+ skills and comprehensive role matching
 */
router.post('/market-intel-v2', 
    rateLimit('marketData'),
    async (req, res) => {
    try {
        const { skills, country = 'US' } = req.body;

        if (!skills) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Skills are required (comma-separated string or array)'
            });
        }

        console.log('📊 Advanced market intel request for:', skills);

        const intelligence = getMarketIntelligenceAdvanced(skills, country);

        res.json({
            success: true,
            version: 'v2',
            ...intelligence
        });

    } catch (error) {
        console.error('Advanced market intel error:', error);
        res.status(500).json({
            error: 'Market analysis failed',
            message: error.message
        });
    }
});

/**
 * GET /api/career/market-observatory
 * Full market observatory with aggregated data from multiple sources
 */
router.get('/market-observatory', async (req, res) => {
    try {
        console.log('🔭 Fetching market observatory data...');

        // Get static taxonomy data
        const taxonomyData = getMarketObservatory();

        // Get real-time scraped data
        const [fullObservatory, jobPulse] = await Promise.all([
            getFullMarketObservatory(),
            getJobMarketPulse('Software Engineer')
        ]);

        res.json({
            success: true,
            timestamp: new Date().toISOString(),
            taxonomy: taxonomyData,
            realTimeData: fullObservatory,
            jobMarketPulse: jobPulse
        });

    } catch (error) {
        console.error('Market observatory error:', error);
        res.status(500).json({
            error: 'Observatory fetch failed',
            message: error.message
        });
    }
});

/**
 * POST /api/career/skill-trends
 * Get trending analysis for specific skills
 */
router.post('/skill-trends', 
    rateLimit('marketData'),
    async (req, res) => {
    try {
        const { skills } = req.body;

        if (!skills) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Skills are required'
            });
        }

        const skillArray = typeof skills === 'string'
            ? skills.split(',').map(s => s.trim())
            : skills;

        console.log('📈 Analyzing skill trends for:', skillArray);

        const trends = getSkillTrends(skillArray);

        res.json({
            success: true,
            ...trends
        });

    } catch (error) {
        console.error('Skill trends error:', error);
        res.status(500).json({
            error: 'Trend analysis failed',
            message: error.message
        });
    }
});

/**
 * GET /api/career/github-trending
 * Get trending GitHub repositories
 */
router.get('/github-trending', async (req, res) => {
    try {
        const { language, since = 'weekly' } = req.query;

        console.log('🐙 Fetching GitHub trending:', language || 'all');

        const trending = await getGitHubTrending(language, since);

        res.json({
            success: true,
            ...trending
        });

    } catch (error) {
        console.error('GitHub trending error:', error);
        res.status(500).json({
            error: 'GitHub fetch failed',
            message: error.message
        });
    }
});

/**
 * GET /api/career/developer-survey
 * Get Stack Overflow Developer Survey insights
 */
router.get('/developer-survey', async (req, res) => {
    try {
        console.log('📋 Fetching developer survey insights...');

        const insights = getStackOverflowInsights();

        res.json({
            success: true,
            ...insights
        });

    } catch (error) {
        console.error('Developer survey error:', error);
        res.status(500).json({
            error: 'Survey fetch failed',
            message: error.message
        });
    }
});

/**
 * GET /api/career/skill-taxonomy
 * Get complete skill taxonomy with categories and counts
 */
router.get('/skill-taxonomy', async (req, res) => {
    try {
        const categories = Object.entries(SKILL_TAXONOMY).map(([key, cat]) => ({
            id: key,
            name: cat.name,
            icon: cat.icon,
            skillCount: cat.skills.length,
            skills: cat.skills
        }));

        const totalSkills = categories.reduce((sum, c) => sum + c.skillCount, 0);

        res.json({
            success: true,
            totalSkills,
            totalCategories: categories.length,
            categories
        });

    } catch (error) {
        console.error('Skill taxonomy error:', error);
        res.status(500).json({
            error: 'Taxonomy fetch failed',
            message: error.message
        });
    }
});

/**
 * GET /api/career/job-roles
 * Get all tracked job roles with demand and salary data
 */
router.get('/job-roles', async (req, res) => {
    try {
        const { category } = req.query;

        let roles = Object.entries(JOB_ROLES).map(([key, role]) => ({
            id: key,
            title: role.title,
            category: role.category,
            levels: role.levels,
            demandScore: role.demandScore,
            growthRate: role.growthRate,
            salaryMultiplier: role.salaryMultiplier
        }));

        if (category) {
            roles = roles.filter(r => r.category.toLowerCase() === category.toLowerCase());
        }

        // Sort by demand score
        roles.sort((a, b) => b.demandScore - a.demandScore);

        res.json({
            success: true,
            totalRoles: roles.length,
            roles
        });

    } catch (error) {
        console.error('Job roles error:', error);
        res.status(500).json({
            error: 'Roles fetch failed',
            message: error.message
        });
    }
});

/**
 * POST /api/career/salary-estimate
 * Get salary estimate for a role and level
 */
router.post('/salary-estimate', 
    rateLimit('marketData'),
    async (req, res) => {
    try {
        const { role, level = 'mid', country = 'US' } = req.body;

        if (!role) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Role is required'
            });
        }

        const estimate = getSalaryEstimate(role, level, country);

        res.json({
            success: true,
            ...estimate
        });

    } catch (error) {
        console.error('Salary estimate error:', error);
        res.status(500).json({
            error: 'Salary estimate failed',
            message: error.message
        });
    }
});

// ============================================
// GITHUB PROJECTS - Fetch similar projects for inspiration
// ============================================
router.post('/github-projects', 
    rateLimit('marketData'),
    async (req, res) => {
    try {
        const { topics, keywords } = req.body;

        if (!topics && !keywords) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Either topics or keywords are required'
            });
        }

        console.log(`🔍 Fetching GitHub projects for: ${topics?.join(', ') || keywords?.join(', ')}`);

        let projects;
        if (topics && topics.length > 0) {
            projects = await fetchGitHubProjects(topics, 12);
        } else {
            projects = await searchProjectsByKeywords(keywords, 12);
        }

        res.json({
            success: true,
            count: projects.length,
            projects,
            searchTerms: topics || keywords
        });

    } catch (error) {
        console.error('GitHub projects error:', error);
        res.status(500).json({
            error: 'Failed to fetch GitHub projects',
            message: error.message
        });
    }
});

module.exports = router;
