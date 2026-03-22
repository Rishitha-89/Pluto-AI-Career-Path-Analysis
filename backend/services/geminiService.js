/**
 * Gemini AI Service - Dedicated ATS Resume Generation & Resume Parsing
 * 
 * Uses Google's Gemini 2.0 Flash model for:
 * - Intelligent resume parsing from PDFs
 * - ATS-optimized resume generation
 * - Professional content enhancement
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

let genAI = null;
let model = null;

/**
 * Initialize Gemini AI
 */
function initializeGemini() {
    const apiKey = process.env.GEMINI_API_KEY;
    const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    
    if (!apiKey) {
        console.warn('⚠️  GEMINI_API_KEY not set - Gemini features disabled');
        return false;
    }
    
    try {
        genAI = new GoogleGenerativeAI(apiKey);
        model = genAI.getGenerativeModel({ model: modelName });
        console.log(`✅ Gemini AI initialized (${modelName})`);
        return true;
    } catch (error) {
        console.error('❌ Gemini initialization failed:', error.message);
        return false;
    }
}

/**
 * Check if Gemini is available
 */
function isGeminiAvailable() {
    return model !== null;
}

/**
 * Parse resume using Gemini AI for intelligent extraction
 * @param {string} resumeText - Raw text extracted from resume
 * @returns {Promise<Object>} - Structured resume data
 */
async function parseResumeWithGemini(resumeText) {
    if (!model) {
        throw new Error('Gemini AI not initialized');
    }
    
    const prompt = `You are an expert resume parser with deep understanding of various resume formats, both traditional and creative.

TASK: Parse this resume text and extract ALL information into a structured JSON format.

## PARSING RULES:
1. Extract EXACT information - do not invent or assume
2. Normalize dates to "Mon YYYY" format (e.g., "January 2022" → "Jan 2022")
3. Parse skills intelligently - recognize abbreviations (JS = JavaScript, ML = Machine Learning)
4. Identify experience level from years of work history
5. Extract ALL projects, even side projects or open source contributions
6. Recognize various section formats (some resumes use different headers)
7. Parse contact info including email, phone, LinkedIn, GitHub, portfolio URLs
8. Extract certifications with issuer and dates if available

## RESUME TEXT:
${resumeText}

## OUTPUT FORMAT (Return ONLY valid JSON):
{
    "parsing_confidence": 0.95,
    "fullName": "Extracted full name",
    "contact": {
        "email": "extracted@email.com",
        "phone": "+1-xxx-xxx-xxxx",
        "location": "City, State/Country",
        "linkedin": "linkedin.com/in/username or null",
        "github": "github.com/username or null",
        "portfolio": "portfolio url or null"
    },
    "professional_summary": "If present in resume, extract verbatim",
    "experience_level": "entry|junior|mid|senior|lead|principal",
    "total_years_experience": 5,
    "current_title": "Most recent job title",
    "current_company": "Most recent company",
    "experience": [
        {
            "title": "Job Title",
            "company": "Company Name",
            "location": "City, State",
            "start_date": "Mon YYYY",
            "end_date": "Present or Mon YYYY",
            "duration_months": 24,
            "responsibilities": ["Bullet point 1", "Bullet point 2"],
            "technologies_used": ["Tech1", "Tech2"],
            "achievements": ["Quantified achievement if mentioned"]
        }
    ],
    "education": [
        {
            "degree": "Degree type and major",
            "institution": "University/College name",
            "location": "City, State/Country",
            "graduation_year": "YYYY",
            "gpa": "X.X/4.0 or null",
            "honors": "Cum Laude, Dean's List, etc. or null",
            "relevant_coursework": ["Course1", "Course2"]
        }
    ],
    "skills": {
        "programming_languages": ["Python", "JavaScript"],
        "frameworks_libraries": ["React", "Django"],
        "databases": ["PostgreSQL", "MongoDB"],
        "cloud_platforms": ["AWS", "GCP"],
        "devops_tools": ["Docker", "Kubernetes"],
        "other_technical": ["Git", "REST APIs"],
        "soft_skills": ["Leadership", "Communication"]
    },
    "certifications": [
        {
            "name": "Certification Name",
            "issuer": "Issuing Organization",
            "date": "Mon YYYY",
            "credential_id": "ID if available"
        }
    ],
    "projects": [
        {
            "name": "Project Name",
            "description": "What it does",
            "technologies": ["Tech1", "Tech2"],
            "url": "GitHub or live URL",
            "highlights": ["Key feature or achievement"]
        }
    ],
    "languages": [
        {"language": "English", "proficiency": "Native"},
        {"language": "Spanish", "proficiency": "Conversational"}
    ],
    "awards": ["Award name - Organization - Year"],
    "publications": ["Publication title - Venue - Year"],
    "raw_sections_detected": ["Summary", "Experience", "Education", "Skills"]
}

IMPORTANT: Return ONLY the JSON object, no additional text or explanation.`;

    try {
        console.log('🔍 Parsing resume with Gemini AI...');
        
        const result = await model.generateContent({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
                temperature: 0.2,
                maxOutputTokens: 4000,
                topP: 0.8,
                topK: 40
            }
        });
        
        const response = result.response.text();
        
        // Extract JSON from response
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            console.log(`   ✅ Resume parsed: ${parsed.fullName || 'Unknown'} (${parsed.experience_level || 'unknown'} level)`);
            return {
                success: true,
                data: parsed,
                provider: 'gemini'
            };
        }
        
        throw new Error('Failed to extract JSON from Gemini response');
    } catch (error) {
        console.error('❌ Gemini resume parsing error:', error.message);
        return {
            success: false,
            error: error.message,
            provider: 'gemini'
        };
    }
}

/**
 * Generate ATS-optimized resume using Gemini AI
 * @param {Object} profileData - User's profile and extracted resume data
 * @param {Object} options - Generation options
 * @returns {Promise<Object>} - ATS-optimized resume structure
 */
async function generateATSResumeWithGemini(profileData, options = {}) {
    if (!model) {
        throw new Error('Gemini AI not initialized');
    }
    
    const systemPrompt = `You are a world-class professional resume writer with 20+ years of experience at top executive search firms. You have helped thousands of candidates land interviews at Fortune 500 companies, FAANG, and top startups.

## YOUR EXPERTISE:
- Deep mastery of Applicant Tracking Systems (ATS): Workday, Greenhouse, Lever, Taleo, iCIMS
- Understanding of the "6-second rule" - how recruiters scan resumes
- Keyword optimization that's natural, not stuffed
- Industry-specific conventions for tech, finance, healthcare, etc.
- Converting weak experience into powerful achievement statements

## ATS RESUME MASTERY - FOLLOW THESE RULES EXACTLY:

### FORMATTING (Critical for ATS):
✓ Standard section headers: "Professional Summary", "Experience", "Education", "Skills", "Projects"
✓ NO tables, columns, text boxes, graphics - ATS cannot parse these
✓ Standard bullet points (•)
✓ Consistent date format: "Mon YYYY - Present" or "YYYY - Present"
✓ Job Title BEFORE Company Name
✓ No headers/footers - ATS skips these

### PROFESSIONAL SUMMARY (4 lines max):
- Line 1: Years of experience + Primary role + Specialty
- Line 2: Core technical competencies (top 3-4)
- Line 3: Major quantified achievement
- Line 4: Industry expertise + what you bring

Example: "Senior Software Engineer with 6+ years of experience building high-performance distributed systems. Expert in Python, Go, AWS, and microservices architecture, with deep knowledge of event-driven systems. Delivered platform improvements saving $2M annually while achieving 99.99% uptime. Passionate about fintech infrastructure and real-time data processing."

### EXPERIENCE BULLETS (Most Critical):
Every bullet MUST follow CAR/STAR format:
- Challenge/Context → Action → Result (with NUMBERS)

Pattern: [POWER VERB] + [WHAT you did] + [HOW/technologies] + [RESULT with METRICS]

Examples of GREAT bullets:
✓ "Architected microservices migration from monolith, reducing deployment time from 4 hours to 15 minutes and enabling 10x faster feature releases"
✓ "Engineered real-time data pipeline processing 2M events/hour using Kafka and Spark, reducing data latency from 30 minutes to under 60 seconds"
✓ "Led team of 5 engineers to deliver payment processing system handling $50M monthly transactions with 99.99% reliability"
✓ "Optimized PostgreSQL queries and implemented Redis caching, improving API response times by 73% (from 850ms to 230ms)"

Examples of BAD bullets (NEVER write like this):
✗ "Responsible for backend development"
✗ "Worked on improving the system"
✗ "Helped with the team's projects"
✗ "Used Python and JavaScript"

### POWER VERBS BY CATEGORY:
- Engineering: Architected, Engineered, Developed, Implemented, Automated, Deployed, Scaled, Optimized, Refactored, Integrated
- Leadership: Led, Directed, Mentored, Coordinated, Spearheaded, Managed, Supervised, Guided
- Achievement: Delivered, Achieved, Exceeded, Accomplished, Attained, Launched, Shipped
- Improvement: Streamlined, Enhanced, Accelerated, Reduced, Increased, Transformed, Modernized

### SKILLS SECTION:
Organize into clear categories:
- Languages: Python, JavaScript, TypeScript, Go, Java, SQL
- Frameworks: React, Node.js, Django, FastAPI, Spring Boot, Next.js
- Cloud & DevOps: AWS (EC2, S3, Lambda, RDS), Docker, Kubernetes, Terraform, CI/CD
- Databases: PostgreSQL, MongoDB, Redis, Elasticsearch, DynamoDB
- Tools & Practices: Git, Jira, Agile/Scrum, REST APIs, GraphQL, Microservices

### QUANTIFICATION GUIDE:
If exact numbers aren't provided, use reasonable estimates:
- Small app: "hundreds of users" → "500+ users"
- Medium app: "thousands of users" → "5,000+ users"  
- Performance improvement: "faster" → "improved by X%" (estimate 30-60%)
- Team size: mention if you led or collaborated with X team members
- Timeline: "delivered in X weeks/months"
- Cost/Revenue: if applicable, estimate impact

### KEYWORD OPTIMIZATION:
Extract from job description patterns:
- Technical: Languages, frameworks, tools, platforms
- Methodologies: Agile, Scrum, TDD, CI/CD, DevOps
- Soft skills: Leadership, collaboration, communication, problem-solving
- Domain: Full-stack, backend, frontend, cloud, DevOps, ML/AI`;

    const userPrompt = `Create an exceptional ATS-optimized resume for this candidate:

═══════════════════════════════════════════
TARGET POSITION
═══════════════════════════════════════════
Role: ${profileData.targetRole || options.targetRole || 'Software Engineer'}
Industry: ${profileData.industry || 'Technology'}
Experience Level: ${profileData.experienceLevel || 'Mid-level'}

═══════════════════════════════════════════
CANDIDATE INFORMATION  
═══════════════════════════════════════════
Full Name: ${profileData.fullName || profileData.name || 'Professional Candidate'}
Email: ${profileData.email || profileData.contact?.email || ''}
Phone: ${profileData.phone || profileData.contact?.phone || ''}
Location: ${profileData.location || profileData.contact?.location || ''}
LinkedIn: ${profileData.linkedin || profileData.contact?.linkedin || ''}
GitHub: ${profileData.github || profileData.contact?.github || ''}
Portfolio: ${profileData.portfolio || profileData.contact?.portfolio || ''}

═══════════════════════════════════════════
SKILLS & EXPERTISE
═══════════════════════════════════════════
${typeof profileData.skills === 'string' ? profileData.skills : 
  typeof profileData.skills === 'object' ? JSON.stringify(profileData.skills, null, 2) : 'Not specified'}

═══════════════════════════════════════════
WORK EXPERIENCE
═══════════════════════════════════════════
${Array.isArray(profileData.experience) ? 
    profileData.experience.map(exp => `
${exp.title} at ${exp.company}
${exp.start_date || exp.start} - ${exp.end_date || exp.end}
${exp.location || ''}
${(exp.responsibilities || exp.highlights || []).map(r => `• ${r}`).join('\n')}
Technologies: ${(exp.technologies_used || []).join(', ')}
`).join('\n---\n') : 
    profileData.experience || profileData.workHistory || 'Not provided'}

═══════════════════════════════════════════
EDUCATION
═══════════════════════════════════════════
${Array.isArray(profileData.education) ?
    profileData.education.map(edu => `
${edu.degree} - ${edu.institution || edu.school}
${edu.graduation_year || edu.year} ${edu.gpa ? `| GPA: ${edu.gpa}` : ''}
${edu.honors || ''} ${edu.relevant_coursework?.length ? `| Coursework: ${edu.relevant_coursework.join(', ')}` : ''}
`).join('\n') :
    profileData.education || 'Not provided'}

═══════════════════════════════════════════
PROJECTS
═══════════════════════════════════════════
${Array.isArray(profileData.projects) ?
    profileData.projects.map(proj => `
${proj.name}: ${proj.description || ''}
Technologies: ${(proj.technologies || proj.tech || []).join(', ')}
${proj.url ? `URL: ${proj.url}` : ''}
${(proj.highlights || []).map(h => `• ${h}`).join('\n')}
`).join('\n---\n') :
    JSON.stringify(profileData.projects || [], null, 2)}

═══════════════════════════════════════════
CERTIFICATIONS & ACHIEVEMENTS
═══════════════════════════════════════════
${Array.isArray(profileData.certifications) ?
    profileData.certifications.map(cert => `• ${cert.name} - ${cert.issuer} (${cert.date || ''})`).join('\n') :
    profileData.certifications || profileData.achievements || 'None provided'}

═══════════════════════════════════════════
ORIGINAL RESUME TEXT (for additional context)
═══════════════════════════════════════════
${options.resumeText || profileData.resumeText || profileData.professional_summary || 'No resume text provided'}

═══════════════════════════════════════════
ADDITIONAL NOTES
═══════════════════════════════════════════
${profileData.additionalInfo || options.context || 'None'}

═══════════════════════════════════════════
YOUR TASK:
Transform this into a POWERFUL, ATS-optimized resume that will:
1. Pass any ATS screening system
2. Impress a recruiter in the first 6 seconds
3. Get this candidate interviews at top companies

Make EVERY bullet impactful with metrics. Use strong action verbs.
Return ONLY the JSON in the format specified below.
═══════════════════════════════════════════

OUTPUT FORMAT (Return ONLY valid JSON):
{
    "fullName": "Full Name",
    "headline": "Professional headline - Role | Key Specialty | Unique Value",
    "contact": {
        "email": "email@example.com",
        "phone": "+1-xxx-xxx-xxxx",
        "location": "City, State",
        "linkedin": "linkedin.com/in/username",
        "github": "github.com/username",
        "portfolio": "portfolio-url"
    },
    "summary": "4-line professional summary following the exact pattern specified above",
    "keywords": ["15-20 ATS-critical keywords for this role"],
    "sections": {
        "experience": [
            {
                "title": "Job Title",
                "company": "Company Name",
                "location": "City, State",
                "start": "Mon YYYY",
                "end": "Present",
                "highlights": [
                    "POWER VERB + specific action + quantified result",
                    "Each bullet follows CAR/STAR with numbers",
                    "4-6 bullets, most recent job gets most"
                ]
            }
        ],
        "projects": [
            {
                "name": "Project Name",
                "url": "github.com/...",
                "description": "One-line description of what it does",
                "impact": "Quantified impact or scale",
                "tech": ["Tech1", "Tech2"],
                "highlights": ["Key achievement with metrics"]
            }
        ],
        "education": [
            {
                "degree": "Degree and Major",
                "school": "University Name",
                "location": "City, State",
                "year": "YYYY",
                "gpa": "X.X/4.0 (if > 3.5)",
                "honors": "Honors if any",
                "relevant_coursework": ["Course1", "Course2"]
            }
        ],
        "certifications": [
            {
                "name": "Certification Name",
                "issuer": "Issuing Organization",
                "date": "YYYY",
                "credential_id": "ID if available"
            }
        ],
        "skills": {
            "languages": ["Python", "JavaScript"],
            "frameworks": ["React", "Node.js"],
            "cloud_devops": ["AWS", "Docker", "Kubernetes"],
            "databases": ["PostgreSQL", "MongoDB"],
            "tools": ["Git", "Jira"],
            "soft_skills": ["Technical Leadership", "Cross-functional Collaboration"]
        }
    }
}`;

    try {
        console.log(`🎯 Generating ATS resume with Gemini for: ${profileData.fullName || profileData.name || 'candidate'}`);
        
        const result = await model.generateContent({
            contents: [{ role: 'user', parts: [{ text: systemPrompt + '\n\n' + userPrompt }] }],
            generationConfig: {
                temperature: 0.4,
                maxOutputTokens: 4000,
                topP: 0.9,
                topK: 40
            }
        });
        
        const response = result.response.text();
        
        // Extract JSON from response
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            console.log(`   ✅ ATS Resume generated via Gemini for: ${parsed.fullName}`);
            return {
                success: true,
                data: {
                    ...parsed,
                    _meta: {
                        provider: 'gemini',
                        model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
                        generatedAt: new Date().toISOString()
                    }
                }
            };
        }
        
        throw new Error('Failed to extract JSON from Gemini response');
    } catch (error) {
        console.error('❌ Gemini ATS resume generation error:', error.message);
        return {
            success: false,
            error: error.message,
            provider: 'gemini'
        };
    }
}

/**
 * Enhance resume bullet points using Gemini
 * @param {Array<string>} bullets - Original bullet points
 * @param {string} jobTitle - The job title for context
 * @returns {Promise<Array<string>>} - Enhanced bullet points
 */
async function enhanceBulletPoints(bullets, jobTitle = 'Software Engineer') {
    if (!model) {
        throw new Error('Gemini AI not initialized');
    }
    
    const prompt = `You are an expert resume writer. Transform these weak bullet points into powerful, ATS-optimized achievement statements.

## RULES:
1. Start with strong action verb (Engineered, Architected, Led, Delivered, Optimized)
2. Include specific technologies when relevant
3. Add quantified results (%, numbers, time saved, users impacted)
4. Follow CAR format: Context → Action → Result
5. Keep each bullet under 2 lines

## JOB TITLE: ${jobTitle}

## ORIGINAL BULLETS:
${bullets.map((b, i) => `${i + 1}. ${b}`).join('\n')}

## OUTPUT FORMAT (Return ONLY a JSON array):
["Enhanced bullet 1", "Enhanced bullet 2", ...]`;

    try {
        const result = await model.generateContent({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
                temperature: 0.5,
                maxOutputTokens: 1000
            }
        });
        
        const response = result.response.text();
        const jsonMatch = response.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }
        
        return bullets; // Return original if parsing fails
    } catch (error) {
        console.error('Bullet enhancement error:', error.message);
        return bullets;
    }
}

/**
 * Generate tailored summary for specific job
 * @param {Object} profile - Candidate profile
 * @param {string} targetJob - Target job description
 * @returns {Promise<string>} - Tailored summary
 */
async function generateTailoredSummary(profile, targetJob) {
    if (!model) {
        throw new Error('Gemini AI not initialized');
    }
    
    const prompt = `Create a powerful 4-line professional summary tailored to this job.

## CANDIDATE:
Name: ${profile.fullName || profile.name}
Experience: ${profile.experienceLevel || 'Mid-level'}
Skills: ${typeof profile.skills === 'string' ? profile.skills : Object.values(profile.skills || {}).flat().join(', ')}
Current Role: ${profile.currentTitle || profile.targetRole || 'Software Engineer'}

## TARGET JOB:
${targetJob}

## FORMAT:
Line 1: [Years] + [Role] + [Specialty area]
Line 2: Expert in [Top 3-4 Technologies] with [Domain expertise]
Line 3: [Major quantified achievement - estimate if needed]
Line 4: [Industry passion] + [What you bring to this role]

Return ONLY the summary text, no JSON or labels.`;

    try {
        const result = await model.generateContent({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
                temperature: 0.6,
                maxOutputTokens: 300
            }
        });
        
        return result.response.text().trim();
    } catch (error) {
        console.error('Summary generation error:', error.message);
        return '';
    }
}

module.exports = {
    initializeGemini,
    isGeminiAvailable,
    parseResumeWithGemini,
    generateATSResumeWithGemini,
    enhanceBulletPoints,
    generateTailoredSummary
};
