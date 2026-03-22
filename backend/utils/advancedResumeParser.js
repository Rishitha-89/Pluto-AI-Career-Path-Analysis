/**
 * Advanced Resume Parser
 * 
 * Extracts structured information from resumes including:
 * - Contact information
 * - Work experience with duration and level
 * - Education details
 * - Skills with proficiency estimation
 * - Projects and achievements
 * - Certifications
 * 
 * Uses Azure AI Document Intelligence as primary parser (Microsoft Imagine Cup requirement)
 * with local fallback for reliability.
 */

const pdfParse = require('pdf-parse');
const { parseResumeWithAzure, isAzureConfigured } = require('../services/azureDocumentIntelligence');

// Comprehensive tech skills database with categories
const TECH_SKILLS_DATABASE = {
    // Programming Languages
    programming: [
        'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'c', 'go', 'golang',
        'rust', 'ruby', 'php', 'swift', 'kotlin', 'scala', 'r', 'matlab', 'perl',
        'haskell', 'elixir', 'clojure', 'dart', 'lua', 'groovy', 'fortran', 'cobol',
        'assembly', 'vba', 'objective-c', 'f#', 'julia', 'solidity', 'move'
    ],
    // Frontend
    frontend: [
        'react', 'reactjs', 'react.js', 'vue', 'vuejs', 'vue.js', 'angular', 'angularjs',
        'svelte', 'next.js', 'nextjs', 'nuxt', 'nuxt.js', 'gatsby', 'html', 'html5',
        'css', 'css3', 'sass', 'scss', 'less', 'tailwind', 'tailwindcss', 'bootstrap',
        'material-ui', 'mui', 'chakra', 'styled-components', 'emotion', 'webpack',
        'vite', 'parcel', 'rollup', 'babel', 'eslint', 'prettier', 'redux', 'zustand',
        'mobx', 'recoil', 'jotai', 'pinia', 'vuex', 'jquery', 'backbone', 'ember'
    ],
    // Backend
    backend: [
        'node.js', 'nodejs', 'node', 'express', 'expressjs', 'fastify', 'nest.js',
        'nestjs', 'koa', 'hapi', 'django', 'flask', 'fastapi', 'tornado', 'pyramid',
        'spring', 'spring boot', 'springboot', 'hibernate', 'rails', 'ruby on rails',
        'laravel', 'symfony', 'codeigniter', 'asp.net', '.net', 'dotnet', '.net core',
        'gin', 'echo', 'fiber', 'actix', 'rocket', 'phoenix', 'ktor'
    ],
    // Databases
    database: [
        'sql', 'mysql', 'postgresql', 'postgres', 'sqlite', 'oracle', 'sql server',
        'mssql', 'mariadb', 'mongodb', 'mongoose', 'redis', 'memcached', 'elasticsearch',
        'opensearch', 'cassandra', 'dynamodb', 'firestore', 'firebase', 'supabase',
        'couchdb', 'neo4j', 'graphql', 'prisma', 'sequelize', 'typeorm', 'knex',
        'drizzle', 'influxdb', 'timescaledb', 'cockroachdb', 'planetscale', 'neon'
    ],
    // Cloud & DevOps
    cloud: [
        'aws', 'amazon web services', 'ec2', 's3', 'lambda', 'rds', 'cloudfront',
        'azure', 'microsoft azure', 'gcp', 'google cloud', 'google cloud platform',
        'heroku', 'vercel', 'netlify', 'digitalocean', 'linode', 'vultr',
        'docker', 'kubernetes', 'k8s', 'helm', 'terraform', 'pulumi', 'ansible',
        'chef', 'puppet', 'vagrant', 'jenkins', 'gitlab ci', 'github actions',
        'circleci', 'travis ci', 'argo', 'argocd', 'flux', 'istio', 'envoy',
        'nginx', 'apache', 'cloudflare', 'serverless', 'fargate', 'ecs', 'eks', 'aks'
    ],
    // Data & ML
    data: [
        'pandas', 'numpy', 'scipy', 'matplotlib', 'seaborn', 'plotly', 'bokeh',
        'scikit-learn', 'sklearn', 'tensorflow', 'tf', 'keras', 'pytorch', 'torch',
        'huggingface', 'transformers', 'bert', 'gpt', 'llm', 'openai', 'langchain',
        'opencv', 'computer vision', 'nlp', 'natural language processing',
        'machine learning', 'deep learning', 'neural networks', 'ai', 'artificial intelligence',
        'spark', 'pyspark', 'hadoop', 'hive', 'kafka', 'airflow', 'dbt', 'snowflake',
        'databricks', 'mlflow', 'kubeflow', 'sagemaker', 'vertex ai', 'tableau',
        'power bi', 'looker', 'metabase', 'superset', 'jupyter', 'colab'
    ],
    // Mobile
    mobile: [
        'react native', 'flutter', 'dart', 'ios', 'android', 'swift', 'swiftui',
        'kotlin', 'jetpack compose', 'xamarin', 'ionic', 'cordova', 'capacitor',
        'expo', 'nativescript'
    ],
    // Testing
    testing: [
        'jest', 'mocha', 'chai', 'jasmine', 'cypress', 'playwright', 'selenium',
        'puppeteer', 'vitest', 'testing library', 'enzyme', 'pytest', 'unittest',
        'rspec', 'junit', 'testng', 'postman', 'insomnia', 'k6', 'locust', 'jmeter'
    ],
    // Security
    security: [
        'penetration testing', 'pentest', 'owasp', 'burp suite', 'nmap', 'metasploit',
        'wireshark', 'kali', 'security+', 'cissp', 'ceh', 'oscp', 'siem', 'splunk',
        'oauth', 'jwt', 'saml', 'sso', 'encryption', 'ssl', 'tls', 'https'
    ],
    // Tools & Misc
    tools: [
        'git', 'github', 'gitlab', 'bitbucket', 'svn', 'jira', 'confluence', 'trello',
        'asana', 'notion', 'slack', 'figma', 'sketch', 'adobe xd', 'photoshop',
        'illustrator', 'linux', 'unix', 'bash', 'shell', 'powershell', 'vim',
        'vscode', 'intellij', 'agile', 'scrum', 'kanban', 'ci/cd', 'rest', 'api',
        'microservices', 'websocket', 'grpc', 'soap', 'xml', 'json', 'yaml'
    ]
};

// All skills flattened for easy search
const ALL_SKILLS = Object.values(TECH_SKILLS_DATABASE).flat();

// Experience level indicators
const EXPERIENCE_INDICATORS = {
    senior: ['senior', 'sr.', 'lead', 'principal', 'staff', 'architect', 'director', 'head of', 'vp ', 'chief', 'cto', 'cio'],
    mid: ['mid', 'intermediate', 'ii', 'iii', 'level 2', 'level 3'],
    junior: ['junior', 'jr.', 'associate', 'entry', 'intern', 'trainee', 'fresher', 'graduate', 'level 1', 'i ']
};

// Duration patterns
const DURATION_PATTERNS = [
    /(\d+)\+?\s*years?/i,
    /(\d+)\+?\s*yrs?/i,
    /(\d+)\s*-\s*(\d+)\s*years?/i,
    /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,]+(\d{4})\s*[-–to]+\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,]+(\d{4})/i,
    /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,]+(\d{4})\s*[-–to]+\s*present/i,
    /(\d{4})\s*[-–to]+\s*(\d{4})/i,
    /(\d{4})\s*[-–to]+\s*present/i
];

// Education patterns
const DEGREE_PATTERNS = {
    phd: /ph\.?d|doctorate|doctor of/i,
    masters: /master|m\.?s\.?|m\.?tech|mba|m\.?eng|m\.?sc/i,
    bachelors: /bachelor|b\.?s\.?|b\.?tech|b\.?e\.?|b\.?sc|b\.?eng|undergraduate/i,
    associate: /associate|a\.?s\.?|diploma/i
};

// Certification patterns
const CERT_PATTERNS = [
    /aws\s+(certified|solutions|developer|sysops|devops|architect)/i,
    /azure\s+(certified|solutions|developer|administrator)/i,
    /google\s+(cloud|professional|associate)/i,
    /certified\s+\w+\s+(engineer|developer|architect|administrator|professional)/i,
    /pmp|cissp|ceh|oscp|ccna|ccnp|cka|ckad|terraform|kubernetes/i,
    /scrum\s*(master|product owner|developer)/i,
    /agile\s+certified/i
];

/**
 * Extract text content from PDF buffer
 */
async function extractTextFromPDF(pdfBuffer) {
    try {
        if (!pdfBuffer || pdfBuffer.length === 0) {
            throw new Error('Empty PDF buffer provided');
        }

        const data = await pdfParse(pdfBuffer);

        return {
            success: true,
            text: data.text,
            numPages: data.numpages,
            info: {
                title: data.info?.Title || null,
                author: data.info?.Author || null,
                creationDate: data.info?.CreationDate || null
            },
            metadata: data.metadata || null
        };
    } catch (error) {
        console.error('PDF parsing error:', error.message);
        return {
            success: false,
            text: '',
            error: error.message
        };
    }
}

/**
 * Extract contact information
 */
function extractContact(text) {
    const contact = {
        emails: [],
        phones: [],
        linkedin: null,
        github: null,
        portfolio: null,
        location: null
    };

    // Email
    const emailPattern = /[\w.-]+@[\w.-]+\.\w+/g;
    contact.emails = [...new Set(text.match(emailPattern) || [])];

    // Phone (various formats)
    const phonePattern = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
    contact.phones = [...new Set(text.match(phonePattern) || [])].map(p => p.trim());

    // LinkedIn
    const linkedinPattern = /linkedin\.com\/in\/[\w-]+/gi;
    const linkedin = text.match(linkedinPattern);
    contact.linkedin = linkedin ? linkedin[0] : null;

    // GitHub
    const githubPattern = /github\.com\/[\w-]+/gi;
    const github = text.match(githubPattern);
    contact.github = github ? github[0] : null;

    // Portfolio (common patterns)
    const portfolioPattern = /(portfolio|website|site)[\s:]+([a-zA-Z0-9.-]+\.[a-z]{2,})/i;
    const portfolio = text.match(portfolioPattern);
    contact.portfolio = portfolio ? portfolio[2] : null;

    // Location (city, state patterns)
    const locationPattern = /([A-Z][a-z]+(?:\s[A-Z][a-z]+)?),\s*([A-Z]{2}|[A-Z][a-z]+)/;
    const location = text.match(locationPattern);
    contact.location = location ? `${location[1]}, ${location[2]}` : null;

    return contact;
}

/**
 * Extract skills with proficiency estimation
 */
function extractSkillsAdvanced(text) {
    const lowerText = text.toLowerCase();
    const foundSkills = {};

    // Search for all skills
    for (const [category, skills] of Object.entries(TECH_SKILLS_DATABASE)) {
        for (const skill of skills) {
            // Create regex for whole word matching
            const pattern = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
            const matches = text.match(pattern);

            if (matches) {
                const normalizedSkill = normalizeSkillName(skill);
                const count = matches.length;

                // Estimate proficiency based on context
                const proficiency = estimateProficiency(text, skill, count);

                if (!foundSkills[normalizedSkill] || foundSkills[normalizedSkill].proficiency < proficiency) {
                    foundSkills[normalizedSkill] = {
                        name: normalizedSkill,
                        category: category,
                        mentions: count,
                        proficiency: proficiency,
                        proficiencyLabel: getProficiencyLabel(proficiency)
                    };
                }
            }
        }
    }

    return Object.values(foundSkills).sort((a, b) => b.proficiency - a.proficiency);
}

/**
 * Normalize skill name for consistency
 */
function normalizeSkillName(skill) {
    const normalizations = {
        'nodejs': 'Node.js',
        'node': 'Node.js',
        'node.js': 'Node.js',
        'reactjs': 'React',
        'react.js': 'React',
        'vuejs': 'Vue.js',
        'vue.js': 'Vue.js',
        'angularjs': 'Angular',
        'nextjs': 'Next.js',
        'next.js': 'Next.js',
        'typescript': 'TypeScript',
        'javascript': 'JavaScript',
        'postgresql': 'PostgreSQL',
        'postgres': 'PostgreSQL',
        'mongodb': 'MongoDB',
        'kubernetes': 'Kubernetes',
        'k8s': 'Kubernetes',
        'tensorflow': 'TensorFlow',
        'pytorch': 'PyTorch',
        'scikit-learn': 'Scikit-learn',
        'sklearn': 'Scikit-learn'
    };

    const lower = skill.toLowerCase();
    return normalizations[lower] || skill.charAt(0).toUpperCase() + skill.slice(1);
}

/**
 * Estimate skill proficiency based on context
 */
function estimateProficiency(text, skill, mentions) {
    const lowerText = text.toLowerCase();
    const skillLower = skill.toLowerCase();

    let score = 40; // Base score

    // More mentions = higher proficiency (up to +20)
    score += Math.min(mentions * 5, 20);

    // Check for proficiency indicators near the skill
    const expertPatterns = /expert|advanced|proficient|extensive|deep|strong/i;
    const intermediatePatterns = /intermediate|working knowledge|familiar|experienced/i;
    const beginnerPatterns = /basic|beginner|learning|exposure|some/i;

    // Search context around the skill (200 chars)
    const skillIndex = lowerText.indexOf(skillLower);
    if (skillIndex !== -1) {
        const context = lowerText.substring(Math.max(0, skillIndex - 100), skillIndex + 100);

        if (expertPatterns.test(context)) score += 30;
        else if (intermediatePatterns.test(context)) score += 15;
        else if (beginnerPatterns.test(context)) score -= 10;
    }

    // Check if skill appears in project descriptions
    if (/built|developed|created|implemented|designed|architected/i.test(text)) {
        const projectContext = text.match(new RegExp(`(built|developed|created|implemented|designed|architected)[^.]*${skill}`, 'i'));
        if (projectContext) score += 15;
    }

    // Check for years of experience with skill
    const yearsPattern = new RegExp(`(\\d+)\\+?\\s*years?[^.]*${skill}|${skill}[^.]*?(\\d+)\\+?\\s*years?`, 'i');
    const yearsMatch = text.match(yearsPattern);
    if (yearsMatch) {
        const years = parseInt(yearsMatch[1] || yearsMatch[2]);
        score += Math.min(years * 5, 25);
    }

    return Math.min(Math.max(score, 20), 100);
}

/**
 * Get proficiency label
 */
function getProficiencyLabel(score) {
    if (score >= 85) return 'Expert';
    if (score >= 70) return 'Advanced';
    if (score >= 50) return 'Intermediate';
    return 'Beginner';
}

/**
 * Extract work experience
 */
function extractExperience(text) {
    const experiences = [];
    const lines = text.split('\n');

    // Common job title patterns
    const titlePattern = /(software|senior|junior|lead|principal|staff|frontend|backend|full[\s-]?stack|devops|data|ml|ai|cloud|security|mobile|web|product|project|qa|test|systems?|solutions?|applications?)\s*(engineer|developer|architect|manager|analyst|scientist|administrator|consultant|specialist|intern|designer|lead)/gi;

    // Find experience section
    let inExperienceSection = false;
    let currentExperience = null;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        const lowerLine = line.toLowerCase();

        // Detect experience section
        if (/^(work\s+)?experience|employment|career|professional/i.test(line)) {
            inExperienceSection = true;
            continue;
        }

        // Exit experience section
        if (inExperienceSection && /^(education|skills|certifications?|projects?|awards?)/i.test(line)) {
            if (currentExperience) {
                experiences.push(currentExperience);
            }
            break;
        }

        if (inExperienceSection) {
            // Check for job title
            const titleMatch = line.match(titlePattern);
            if (titleMatch || /\b(manager|director|vp|chief|head)\b/i.test(line)) {
                if (currentExperience) {
                    experiences.push(currentExperience);
                }

                currentExperience = {
                    title: titleMatch ? titleMatch[0] : line.substring(0, 50),
                    company: null,
                    duration: null,
                    startDate: null,
                    endDate: null,
                    level: detectExperienceLevel(line),
                    responsibilities: [],
                    technologies: []
                };

                // Try to find company name in next line
                if (i + 1 < lines.length) {
                    const nextLine = lines[i + 1].trim();
                    if (nextLine && !/^\d|^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(nextLine)) {
                        currentExperience.company = nextLine.substring(0, 100);
                    }
                }
            }

            // Extract duration
            for (const pattern of DURATION_PATTERNS) {
                const durationMatch = line.match(pattern);
                if (durationMatch && currentExperience) {
                    currentExperience.duration = line.substring(0, 50);
                    break;
                }
            }

            // Extract responsibilities (bullet points)
            if (currentExperience && /^[-•●*]\s*/.test(line)) {
                currentExperience.responsibilities.push(line.replace(/^[-•●*]\s*/, ''));

                // Extract technologies mentioned in responsibility
                const techInLine = extractSkillsFromLine(line);
                currentExperience.technologies.push(...techInLine);
            }
        }
    }

    if (currentExperience) {
        experiences.push(currentExperience);
    }

    // Deduplicate technologies
    experiences.forEach(exp => {
        exp.technologies = [...new Set(exp.technologies)];
    });

    return experiences;
}

/**
 * Detect experience level from text
 */
function detectExperienceLevel(text) {
    const lowerText = text.toLowerCase();

    for (const [level, indicators] of Object.entries(EXPERIENCE_INDICATORS)) {
        for (const indicator of indicators) {
            if (lowerText.includes(indicator)) {
                return level;
            }
        }
    }

    return 'mid'; // Default to mid-level
}

/**
 * Extract skills from a single line
 */
function extractSkillsFromLine(line) {
    const skills = [];
    const lowerLine = line.toLowerCase();

    for (const skill of ALL_SKILLS) {
        const pattern = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (pattern.test(lowerLine)) {
            skills.push(normalizeSkillName(skill));
        }
    }

    return skills;
}

/**
 * Extract education
 */
function extractEducation(text) {
    const education = [];
    const lines = text.split('\n');

    let inEducationSection = false;

    for (const line of lines) {
        const trimmedLine = line.trim();

        if (/^education|academic|qualification/i.test(trimmedLine)) {
            inEducationSection = true;
            continue;
        }

        if (inEducationSection && /^(experience|skills|certifications?|projects?)/i.test(trimmedLine)) {
            break;
        }

        if (inEducationSection && trimmedLine) {
            // Check for degree type
            for (const [degreeType, pattern] of Object.entries(DEGREE_PATTERNS)) {
                if (pattern.test(trimmedLine)) {
                    education.push({
                        degree: degreeType,
                        description: trimmedLine.substring(0, 200),
                        field: extractField(trimmedLine),
                        year: extractYear(trimmedLine)
                    });
                    break;
                }
            }
        }
    }

    return education;
}

/**
 * Extract field of study
 */
function extractField(text) {
    const fieldPatterns = [
        /computer\s+science/i,
        /software\s+engineering/i,
        /information\s+technology/i,
        /data\s+science/i,
        /electrical\s+engineering/i,
        /mechanical\s+engineering/i,
        /business\s+administration/i,
        /information\s+systems/i,
        /mathematics/i,
        /statistics/i,
        /physics/i
    ];

    for (const pattern of fieldPatterns) {
        const match = text.match(pattern);
        if (match) return match[0];
    }

    return null;
}

/**
 * Extract year from text
 */
function extractYear(text) {
    const yearMatch = text.match(/20\d{2}|19\d{2}/);
    return yearMatch ? parseInt(yearMatch[0]) : null;
}

/**
 * Extract certifications
 */
function extractCertifications(text) {
    const certifications = [];

    for (const pattern of CERT_PATTERNS) {
        const matches = text.match(new RegExp(pattern, 'gi'));
        if (matches) {
            certifications.push(...matches.map(m => m.trim()));
        }
    }

    return [...new Set(certifications)];
}

/**
 * Calculate total years of experience
 */
function calculateTotalExperience(text) {
    // Look for explicit total experience
    const totalPattern = /(\d+)\+?\s*years?\s*(of)?\s*(total|overall|professional|work)?\s*experience/i;
    const totalMatch = text.match(totalPattern);
    if (totalMatch) {
        return parseInt(totalMatch[1]);
    }

    // Calculate from date ranges
    const dateRanges = [];
    const rangePattern = /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,]*(\d{4})\s*[-–to]+\s*(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,]*(\d{4})|present)/gi;

    let match;
    while ((match = rangePattern.exec(text)) !== null) {
        const startYear = parseInt(match[2]);
        const endYear = match[4] ? parseInt(match[4]) : new Date().getFullYear();
        dateRanges.push({ start: startYear, end: endYear });
    }

    if (dateRanges.length > 0) {
        // Get earliest start and latest end
        const earliest = Math.min(...dateRanges.map(r => r.start));
        const latest = Math.max(...dateRanges.map(r => r.end));
        return latest - earliest;
    }

    return null;
}

/**
 * Extract projects
 */
function extractProjects(text) {
    const projects = [];
    const lines = text.split('\n');

    let inProjectSection = false;
    let currentProject = null;

    for (const line of lines) {
        const trimmedLine = line.trim();

        if (/^projects?|portfolio/i.test(trimmedLine)) {
            inProjectSection = true;
            continue;
        }

        if (inProjectSection && /^(experience|education|skills|certifications?)/i.test(trimmedLine)) {
            if (currentProject) projects.push(currentProject);
            break;
        }

        if (inProjectSection && trimmedLine) {
            // New project (usually bold or has specific markers)
            if (/^[A-Z]/.test(trimmedLine) && trimmedLine.length < 100 && !/^[-•●*]/.test(trimmedLine)) {
                if (currentProject) projects.push(currentProject);
                currentProject = {
                    name: trimmedLine,
                    description: '',
                    technologies: []
                };
            } else if (currentProject && /^[-•●*]/.test(trimmedLine)) {
                currentProject.description += ' ' + trimmedLine.replace(/^[-•●*]\s*/, '');
                currentProject.technologies.push(...extractSkillsFromLine(trimmedLine));
            }
        }
    }

    if (currentProject) projects.push(currentProject);

    // Deduplicate technologies
    projects.forEach(p => {
        p.technologies = [...new Set(p.technologies)];
    });

    return projects;
}

/**
 * Determine experience level based on all extracted data
 */
function determineOverallLevel(totalYears, experiences, education) {
    // Default based on years
    let level = 'junior';

    if (totalYears !== null) {
        if (totalYears >= 8) level = 'senior';
        else if (totalYears >= 4) level = 'mid';
        else if (totalYears >= 1) level = 'junior';
        else level = 'entry';
    }

    // Check for senior titles
    const hasSeniorTitle = experiences.some(e => e.level === 'senior');
    if (hasSeniorTitle) level = 'senior';

    // Check for advanced degree
    const hasAdvancedDegree = education.some(e => ['phd', 'masters'].includes(e.degree));
    if (hasAdvancedDegree && level === 'junior') level = 'mid';

    return {
        level,
        yearsOfExperience: totalYears,
        confidence: totalYears !== null ? 'high' : 'medium'
    };
}

/**
 * Main function: Process resume
 * Tries Azure Document Intelligence first (for Microsoft Imagine Cup),
 * falls back to local parsing if Azure fails or is not configured.
 */
async function processResume(fileBuffer) {
    let azureResult = null;
    let parserUsed = 'local';

    // Try Azure Document Intelligence first (Microsoft Imagine Cup requirement)
    if (isAzureConfigured()) {
        try {
            console.log('🔷 Attempting Azure Document Intelligence parsing...');
            azureResult = await parseResumeWithAzure(fileBuffer);
            if (azureResult) {
                parserUsed = 'azure-document-intelligence';
                console.log('✅ Azure Document Intelligence parsing successful');
            }
        } catch (azureError) {
            console.warn('⚠️ Azure parsing failed, falling back to local parser:', azureError.message);
        }
    } else {
        console.log('ℹ️ Azure Document Intelligence not configured, using local parser');
    }

    // Local PDF parsing (either as fallback or primary)
    const pdfResult = await extractTextFromPDF(fileBuffer);

    if (!pdfResult.success) {
        return {
            success: false,
            error: pdfResult.error
        };
    }

    // Use Azure extracted text if available, otherwise use local
    const text = azureResult?.azure?.rawText || pdfResult.text;

    // Extract all components
    const contact = extractContact(text);
    const skills = extractSkillsAdvanced(text);
    const experiences = extractExperience(text);
    const education = extractEducation(text);
    const certifications = extractCertifications(text);
    const projects = extractProjects(text);
    const totalYears = calculateTotalExperience(text);
    const experienceLevel = determineOverallLevel(totalYears, experiences, education);

    // Group skills by category
    const skillsByCategory = {};
    for (const skill of skills) {
        if (!skillsByCategory[skill.category]) {
            skillsByCategory[skill.category] = [];
        }
        skillsByCategory[skill.category].push(skill);
    }

    return {
        success: true,
        parserUsed,
        pdf: {
            numPages: pdfResult.numPages,
            info: pdfResult.info
        },
        azure: azureResult ? {
            confidence: azureResult.azure?.confidence || 0,
            pages: azureResult.azure?.pages || 0,
            paragraphs: azureResult.azure?.paragraphs?.length || 0,
            tables: azureResult.azure?.tables?.length || 0
        } : null,
        parsed: {
            contact,
            experienceLevel,
            skills: {
                all: skills,
                byCategory: skillsByCategory,
                topSkills: skills.slice(0, 10),
                extractedSkills: skills.map(s => s.name)
            },
            experience: {
                total: experiences,
                yearsOfExperience: totalYears,
                level: experienceLevel.level
            },
            education,
            certifications,
            projects,
            rawText: text.substring(0, 8000) // Increased limit for better AI analysis
        },
        analysis: {
            skillCount: skills.length,
            experienceCount: experiences.length,
            hasEducation: education.length > 0,
            hasCertifications: certifications.length > 0,
            hasProjects: projects.length > 0,
            overallLevel: experienceLevel
        }
    };
}

module.exports = {
    extractTextFromPDF,
    processResume,
    extractSkillsAdvanced,
    extractExperience,
    extractEducation,
    extractCertifications,
    extractProjects,
    calculateTotalExperience,
    TECH_SKILLS_DATABASE
};
