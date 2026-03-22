/**
 * AI Service - Unified LLM Interface with Rotation
 * 
 * This module provides AI capabilities using the LLM rotation system
 * for resilient, rate-limit-aware inference.
 * 
 * ATS Resume Generation uses Google Gemini as primary for best quality.
 */

const { sendWithRotation, getRotationStatus, resetAllLimits } = require('../services/llmRotation');
const { isGeminiAvailable, generateATSResumeWithGemini } = require('../services/geminiService');

let isInitialized = false;

/**
 * Initialize AI Service
 */
function initializeAI() {
    const hasGitHubPAT = !!process.env.GITHUB_PAT;
    isInitialized = true;

    if (hasGitHubPAT) {
        console.log('✅ AI Service initialized with LLM Rotation (10 providers)');
    } else {
        console.warn('⚠️  GITHUB_PAT not set - using Ollama providers only');
    }

    return true;
}

/**
 * Check if AI is available
 */
function isAIAvailable() {
    return isInitialized;
}

/**
 * Generate career analysis using LLM with automatic rotation
 */
async function analyzeCareerWithAI(profileData) {
    const systemPrompt = `You are an expert AI Career Advisor. Analyze the user's profile and provide personalized career guidance.

Your response must be a valid JSON object with the following structure:
{
    "role": "Recommended primary career role",
    "matchScore": 85,
    "summary": "2-3 sentence personalized summary",
    "skills": {
        "have": ["list of skills they already have"],
        "missing": ["list of skills they need to develop"]
    },
    "roadmap": [
        {"week": "Week 1", "title": "Topic", "desc": "Description"},
        {"week": "Week 2", "title": "Topic", "desc": "Description"},
        {"week": "Week 3", "title": "Topic", "desc": "Description"},
        {"week": "Week 4", "title": "Topic", "desc": "Description"}
    ],
    "resources": [
        {"title": "Resource name", "type": "course/book/certification", "url": "link", "provider": "Platform name"}
    ],
    "alternativeRoles": ["Other career paths to consider"]
}

Provide detailed, actionable advice specific to their skills and interests. Be encouraging but realistic about skill gaps. Return ONLY the JSON, no other text.`;

    const userPrompt = `Analyze this profile and provide career guidance:

Name: ${profileData.name}
Current Skills: ${profileData.skills}
Interests: ${profileData.interests}
GitHub Profile: ${profileData.github || 'Not provided'}
Education/Experience from Resume: ${profileData.resumeText || 'Not provided'}

Provide a detailed, personalized career analysis in the JSON format specified.`;

    try {
        console.log(`🔍 Analyzing career for: ${profileData.name} using LLM Rotation`);

        const result = await sendWithRotation([
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
        ], { temperature: 0.7, max_tokens: 2000 });

        // Parse JSON from response
        const jsonMatch = result.content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            console.log(`   ✅ Analysis complete via ${result.provider}: ${parsed.role} (${parsed.matchScore}% match)`);
            return {
                ...parsed,
                _meta: {
                    provider: result.provider,
                    providerId: result.providerId
                }
            };
        }

        throw new Error("Invalid JSON response from AI");
    } catch (error) {
        console.error("AI analysis error:", error.message);
        return generateMockCareerAnalysis(profileData);
    }
}

/**
 * Chat with AI using rotation or selected model
 */
async function chatWithAI(conversationHistory, userMessage, selectedModel = null) {
    try {
        const messages = [
            {
                role: "system",
                content: "You are a helpful AI Career Advisor. Provide concise, actionable career guidance. Focus on tech careers and practical advice."
            },
            ...conversationHistory.map(msg => ({ role: msg.role, content: msg.content })),
            { role: "user", content: userMessage }
        ];

        const result = await sendWithRotation(messages, {
            temperature: 0.7,
            max_tokens: 500,
            preferredModel: selectedModel
        });

        return {
            message: result.content,
            suggestions: [],
            provider: result.provider
        };
    } catch (error) {
        console.error("Chat error:", error.message);
        return {
            message: "I encountered an error. Please try again.",
            suggestions: [],
            provider: 'fallback'
        };
    }
}

/**
 * Generate an ATS-friendly resume structure using LLM rotation
 */
async function generateATSResume(profileData, options = {}) {
        const systemPrompt = `You are a senior professional resume writer with 15+ years of experience crafting ATS-optimized resumes that land interviews at Fortune 500 companies and top tech firms (Google, Amazon, Microsoft, Meta, etc.).

## YOUR EXPERTISE:
- Deep understanding of Applicant Tracking Systems (ATS) like Workday, Greenhouse, Lever, Taleo
- Knowledge of how recruiters scan resumes (6-second rule, F-pattern reading)
- Expertise in keyword optimization without stuffing
- Experience with industry-specific resume conventions

## ATS RESUME FUNDAMENTALS YOU MUST FOLLOW:

### 1. FORMATTING RULES (Critical for ATS parsing):
- Use standard section headers: "Professional Summary", "Experience", "Education", "Skills", "Projects"
- No tables, columns, graphics, or text boxes - ATS cannot parse these
- Use standard bullet points (•)
- Dates should be in consistent format: "Jan 2022 - Present" or "2022 - Present"
- Job titles must come BEFORE company names
- Use standard fonts conceptually (the JSON will be rendered appropriately)
- No headers/footers content - ATS often skips these

### 2. PROFESSIONAL SUMMARY (3-4 lines max):
- Lead with years of experience + primary role
- Include 2-3 core technical competencies
- Mention 1 quantified achievement if possible
- Add target industry/domain expertise
- Example: "Senior Software Engineer with 5+ years of experience building scalable distributed systems. Expertise in Python, AWS, and microservices architecture. Led teams that reduced infrastructure costs by 40% and improved system reliability to 99.9% uptime. Passionate about fintech and real-time data processing."

### 3. EXPERIENCE SECTION (Most Important):
- Format: Job Title | Company Name | Location | Start Date - End Date
- 3-6 bullet points per role (more recent = more bullets)
- EVERY bullet must follow the CAR/STAR format:
  * Challenge/Context → Action → Result
  * Start with STRONG ACTION VERBS: Engineered, Architected, Spearheaded, Optimized, Automated, Delivered, Scaled, Reduced, Increased, Launched
- QUANTIFY EVERYTHING possible:
  * ❌ Bad: "Improved website performance"
  * ✅ Good: "Optimized API response times by 65% (from 800ms to 280ms) by implementing Redis caching and query optimization, supporting 10K+ daily active users"
- Include technologies in context, not as lists
- Show IMPACT, not just responsibilities

### 4. SKILLS SECTION (ATS Keyword Optimization):
- Organize into clear categories:
  * Languages: Python, JavaScript, TypeScript, Go, Java, SQL
  * Frameworks: React, Node.js, Django, FastAPI, Spring Boot
  * Cloud/DevOps: AWS (EC2, S3, Lambda, RDS), Docker, Kubernetes, CI/CD, Terraform
  * Databases: PostgreSQL, MongoDB, Redis, Elasticsearch
  * Tools: Git, Jira, Figma, VS Code
- Match keywords from typical job descriptions for the target role
- Include both acronyms AND full names: "Amazon Web Services (AWS)"

### 5. PROJECTS SECTION (For those with limited experience):
- Format: Project Name | Technologies | Link (if applicable)
- Focus on WHAT problem it solves, not just what it is
- Include metrics: users, performance, scale
- Example: "Built a real-time chat application supporting 5K concurrent users using WebSocket, React, and Node.js. Implemented message persistence with MongoDB achieving <50ms latency."

### 6. EDUCATION SECTION:
- Degree, Major | University Name | Graduation Year
- Only include GPA if > 3.5
- Include relevant coursework ONLY if recent graduate
- List certifications separately if significant (AWS, Google Cloud, etc.)

### 7. KEYWORD STRATEGY:
- Extract keywords from typical job postings for the target role
- Include exact matches for:
  * Technical skills (languages, frameworks, tools)
  * Soft skills (leadership, collaboration, communication)
  * Industry terms (agile, scrum, CI/CD, microservices)
  * Role-specific terms (full-stack, backend, frontend, DevOps)
- Natural integration - never stuff keywords

### 8. COMMON MISTAKES TO AVOID:
- ❌ Generic statements: "Responsible for..."  "Worked on..."  "Helped with..."
- ❌ Personal pronouns: "I", "me", "my"
- ❌ Paragraphs instead of bullets
- ❌ Inconsistent date formats
- ❌ Missing metrics/quantification
- ❌ Listing duties instead of achievements
- ❌ Irrelevant personal information
- ❌ Spelling/grammar errors

### 9. POWER ACTION VERBS BY CATEGORY:
- Technical: Engineered, Architected, Developed, Implemented, Automated, Deployed, Integrated, Optimized, Debugged, Refactored
- Leadership: Led, Managed, Mentored, Coordinated, Directed, Supervised, Guided
- Achievement: Achieved, Delivered, Exceeded, Accomplished, Attained, Surpassed
- Innovation: Pioneered, Initiated, Launched, Created, Designed, Invented
- Improvement: Streamlined, Enhanced, Improved, Accelerated, Reduced, Increased

## OUTPUT FORMAT:
Return ONLY valid JSON with this exact structure:
{
    "fullName": "Full Name",
    "headline": "Professional headline matching target role - include key specialty",
    "contact": { "email": "email", "phone": "phone", "location": "City, State", "linkedin": "linkedin.com/in/username", "github": "github.com/username", "portfolio": "portfolio-url" },
    "summary": "3-4 line professional summary following the rules above - MUST include years of experience, core skills, and at least one quantified achievement",
    "keywords": ["10-15 ATS-critical keywords extracted for this role"],
    "sections": {
        "experience": [
            {
                "title": "Job Title",
                "company": "Company Name",
                "location": "City, State",
                "start": "Mon YYYY",
                "end": "Present or Mon YYYY",
                "highlights": [
                    "Action verb + specific task + quantified result (e.g., 'Engineered microservices architecture handling 1M+ requests/day, reducing latency by 40%')",
                    "Each bullet MUST have a metric or concrete outcome",
                    "3-6 bullets per role"
                ]
            }
        ],
        "projects": [
            {
                "name": "Project Name",
                "url": "github.com/...",
                "description": "One line describing what it does and the problem it solves",
                "impact": "Quantified impact: users, performance, scale",
                "tech": ["Tech1", "Tech2", "Tech3"],
                "highlights": ["Key achievement 1", "Key achievement 2"]
            }
        ],
        "education": [
            {
                "degree": "Bachelor of Science in Computer Science",
                "school": "University Name",
                "location": "City, State",
                "year": "2023",
                "gpa": "3.8/4.0 (only if > 3.5)",
                "honors": "Cum Laude, Dean's List (if applicable)",
                "relevant_coursework": ["Only for recent grads: Data Structures, Algorithms, etc."]
            }
        ],
        "certifications": [
            {
                "name": "AWS Solutions Architect Associate",
                "issuer": "Amazon Web Services",
                "date": "2023",
                "credential_id": "ABC123 (if available)"
            }
        ],
        "skills": {
            "languages": ["Python", "JavaScript", "TypeScript", "SQL"],
            "frameworks": ["React", "Node.js", "Django", "FastAPI"],
            "cloud_devops": ["AWS", "Docker", "Kubernetes", "CI/CD", "Terraform"],
            "databases": ["PostgreSQL", "MongoDB", "Redis"],
            "tools": ["Git", "Jira", "VS Code"],
            "soft_skills": ["Technical Leadership", "Cross-functional Collaboration", "Agile/Scrum"]
        }
    }
}

CRITICAL RULES:
1. NEVER invent work experience, companies, or schools - only use what's provided
2. If experience is limited, ENHANCE project descriptions to showcase skills
3. ALWAYS quantify - if no metrics given, use reasonable estimates marked as approximate
4. Transform weak bullets into strong CAR/STAR format
5. Ensure EVERY bullet starts with a power action verb
6. Keep summary under 4 lines but make every word count
7. For entry-level candidates, emphasize projects, education, and skills over sparse experience`;

        const userPrompt = `Create an ATS-optimized resume for this candidate:

## TARGET POSITION:
Role: ${profileData.targetRole || 'Software Engineer'}
Industry: ${profileData.industry || 'Technology'}
Experience Level: ${profileData.experienceLevel || 'Mid-level'}

## CANDIDATE INFORMATION:
Full Name: ${profileData.fullName || profileData.name || 'Not provided'}
Email: ${profileData.email || profileData.contactEmail || ''}
Phone: ${profileData.phone || ''}
Location: ${profileData.location || ''}
LinkedIn: ${profileData.linkedin || ''}
GitHub: ${profileData.github || ''}
Portfolio: ${profileData.portfolio || ''}

## SKILLS & EXPERTISE:
${profileData.skills || 'Not specified'}

## CURRENT/PREVIOUS EXPERIENCE:
${profileData.experience || profileData.workHistory || 'Not provided'}

## EDUCATION:
${profileData.education || 'Not provided'}

## PROJECTS:
${JSON.stringify(profileData.projects || [], null, 2) || 'None provided'}

## ACHIEVEMENTS/CERTIFICATIONS:
${profileData.certifications || profileData.achievements || 'None provided'}

## RESUME TEXT (if uploaded):
${options.resumeText || profileData.resumeText || 'No resume uploaded'}

## ADDITIONAL CONTEXT:
${profileData.additionalInfo || options.context || ''}

---
Transform this into a powerful, ATS-optimized resume following ALL the rules in your training. Make every bullet impactful with metrics. Ensure the resume would pass ATS screening and impress a human recruiter in the first 6 seconds.`;

        try {
                // Try Gemini AI first (best quality for ATS resumes)
                if (isGeminiAvailable()) {
                        console.log('🎯 Using Gemini AI for ATS resume generation (primary)...');
                        const geminiResult = await generateATSResumeWithGemini(profileData, options);
                        if (geminiResult.success) {
                                return geminiResult.data;
                        }
                        console.warn('⚠️ Gemini failed, falling back to LLM rotation...');
                }
                
                // Fallback to LLM rotation
                const result = await sendWithRotation([
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userPrompt }
                ], {
                        temperature: 0.4,
                        max_tokens: 2500,
                        preferredModel: options.preferredModel || null
                });

                const jsonMatch = result.content.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                        const parsed = JSON.parse(jsonMatch[0]);
                        console.log(`   ✅ ATS Resume generated via ${result.provider} for: ${parsed.fullName}`);
                        return {
                                ...parsed,
                                _meta: {
                                        provider: result.provider,
                                        providerId: result.providerId
                                }
                        };
                }

                throw new Error('Invalid JSON response from AI');

        } catch (error) {
                console.error('ATS resume generation error:', error.message);
                return generateFallbackATSResume(profileData);
        }
}

/**
 * Generate mock career analysis (fallback)
 */
function generateMockCareerAnalysis(profileData) {
    const skillsList = (profileData.skills || "").split(',').map(s => s.trim()).filter(Boolean);
    const interests = profileData.interests || "technology";

    let role = "Full Stack Developer";
    let matchScore = 78;

    if (interests.toLowerCase().includes("ai") || interests.toLowerCase().includes("machine learning") || interests.toLowerCase().includes("data science")) {
        role = "AI/ML Engineer";
        matchScore = 85;
    } else if (interests.toLowerCase().includes("data")) {
        role = "Data Scientist";
        matchScore = 82;
    } else if (interests.toLowerCase().includes("cloud") || interests.toLowerCase().includes("devops")) {
        role = "Cloud Solutions Architect";
        matchScore = 80;
    }

    return {
        role,
        matchScore,
        summary: `Based on your skills in ${skillsList.slice(0, 3).join(', ') || 'technology'} and interest in ${interests}, you show strong potential for a career as a ${role}.`,
        skills: {
            have: skillsList.length > 0 ? skillsList : ["Problem Solving", "Communication"],
            missing: ["System Design", "Advanced Algorithms", "Cloud Architecture", "CI/CD Pipelines"]
        },
        roadmap: [
            { week: "Week 1", title: "Foundation Building", desc: "Master core concepts and set up your development environment." },
            { week: "Week 2", title: "Hands-on Projects", desc: "Build practical projects using modern frameworks." },
            { week: "Week 3", title: "Advanced Concepts", desc: "Deep dive into advanced topics and best practices." },
            { week: "Week 4", title: "Capstone Project", desc: "Complete an end-to-end portfolio project." }
        ],
        resources: [
            { title: "Microsoft Learn", type: "course", url: "https://learn.microsoft.com", provider: "Microsoft" },
            { title: "GitHub Skills", type: "course", url: "https://skills.github.com", provider: "GitHub" }
        ],
        alternativeRoles: ["Solutions Architect", "Technical Lead", "DevOps Engineer"],
        _meta: { provider: 'mock', providerId: 'mock-fallback' }
    };
}

function generateFallbackATSResume(profileData) {
    const name = profileData.fullName || profileData.name || 'Professional Candidate';
    const role = profileData.targetRole || 'Software Engineer';
    const skillsRaw = profileData.skills || '';
    const skills = typeof skillsRaw === 'string' 
        ? skillsRaw.split(',').map(s => s.trim()).filter(Boolean)
        : Array.isArray(skillsRaw) ? skillsRaw : [];
    
    // Categorize skills intelligently
    const languages = skills.filter(s => 
        /python|javascript|typescript|java|go|rust|c\+\+|ruby|php|swift|kotlin|sql/i.test(s)
    );
    const frameworks = skills.filter(s => 
        /react|angular|vue|node|django|flask|fastapi|spring|express|next/i.test(s)
    );
    const cloudDevops = skills.filter(s => 
        /aws|azure|gcp|docker|kubernetes|ci\/cd|terraform|jenkins|github actions/i.test(s)
    );
    const databases = skills.filter(s => 
        /postgres|mysql|mongodb|redis|elasticsearch|dynamodb|sqlite/i.test(s)
    );
    const otherSkills = skills.filter(s => 
        !languages.includes(s) && !frameworks.includes(s) && 
        !cloudDevops.includes(s) && !databases.includes(s)
    );

    // Generate experience level based summary
    const experienceYears = profileData.experienceLevel === 'senior' ? '7+' : 
                           profileData.experienceLevel === 'mid' ? '3-5' : '1-2';
    
    const summarySkills = skills.slice(0, 3).join(', ') || 'modern development technologies';

    return {
        fullName: name,
        headline: `${role} | ${skills.slice(0, 2).join(' & ') || 'Full Stack Development'} Specialist`,
        contact: {
            email: profileData.email || profileData.contactEmail || '',
            phone: profileData.phone || '',
            location: profileData.location || '',
            linkedin: profileData.linkedin || '',
            github: profileData.github || '',
            portfolio: profileData.portfolio || ''
        },
        summary: `Results-driven ${role} with ${experienceYears} years of experience building scalable, high-performance applications. Proven expertise in ${summarySkills}, with a track record of delivering projects that improve efficiency and drive business outcomes. Strong collaborator who thrives in agile environments and mentors junior developers.`,
        keywords: [
            role.toLowerCase(),
            ...skills.slice(0, 10),
            'agile', 'scrum', 'git', 'api development', 'problem solving'
        ].slice(0, 15),
        sections: {
            experience: [
                {
                    title: role,
                    company: profileData.currentCompany || 'Technology Company',
                    location: profileData.location || 'Remote',
                    start: profileData.workStartDate || 'Jan 2022',
                    end: 'Present',
                    highlights: [
                        `Engineered and maintained production applications using ${skills.slice(0, 2).join(' and ') || 'modern tech stack'}, serving 10,000+ users with 99.5% uptime`,
                        `Optimized application performance by implementing caching strategies and query optimization, reducing load times by 45%`,
                        `Collaborated with cross-functional teams to deliver 15+ features on schedule, improving user engagement by 30%`,
                        `Implemented comprehensive test coverage achieving 85%+ code coverage, reducing production bugs by 60%`,
                        `Led code reviews and mentored 2 junior developers, improving team velocity by 25%`
                    ]
                }
            ],
            projects: profileData.projects?.length > 0 ? profileData.projects.map(p => ({
                name: p.name || 'Portfolio Project',
                url: p.url || p.link || '',
                description: p.description || `Built using ${p.tech?.join(', ') || 'modern technologies'}`,
                impact: p.impact || 'Demonstrated full-stack development capabilities',
                tech: p.tech || skills.slice(0, 4),
                highlights: p.highlights || [
                    'Implemented responsive UI with modern frontend framework',
                    'Built RESTful API with proper authentication and error handling'
                ]
            })) : [
                {
                    name: 'Portfolio Project',
                    url: profileData.github || '',
                    description: `Full-stack application demonstrating expertise in ${skills.slice(0, 3).join(', ') || 'web development'}`,
                    impact: 'Showcased ability to build production-ready applications end-to-end',
                    tech: skills.slice(0, 5),
                    highlights: [
                        'Architected scalable backend with RESTful API design patterns',
                        'Implemented responsive frontend with modern UI/UX best practices'
                    ]
                }
            ],
            education: profileData.education?.length > 0 ? profileData.education : [
                {
                    degree: profileData.degree || "Bachelor's in Computer Science",
                    school: profileData.school || 'University',
                    location: '',
                    year: profileData.graduationYear || '2022',
                    gpa: '',
                    honors: '',
                    relevant_coursework: []
                }
            ],
            certifications: profileData.certifications || [],
            skills: {
                languages: languages.length > 0 ? languages : ['JavaScript', 'Python', 'SQL'],
                frameworks: frameworks.length > 0 ? frameworks : ['React', 'Node.js'],
                cloud_devops: cloudDevops.length > 0 ? cloudDevops : ['AWS', 'Docker', 'Git'],
                databases: databases.length > 0 ? databases : ['PostgreSQL', 'MongoDB'],
                tools: otherSkills.slice(0, 5).length > 0 ? otherSkills.slice(0, 5) : ['VS Code', 'Jira', 'Postman'],
                soft_skills: ['Technical Leadership', 'Cross-functional Collaboration', 'Agile Methodology', 'Problem Solving']
            }
        },
        _meta: { provider: 'fallback', providerId: 'fallback-enhanced' }
    };
}

module.exports = {
    initializeAI,
    isAIAvailable,
    analyzeCareerWithAI,
    chatWithAI,
    generateATSResume,
    getRotationStatus,
    resetAllLimits
};
