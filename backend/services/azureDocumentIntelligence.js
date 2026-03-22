/**
 * Azure AI Document Intelligence Service
 * 
 * Uses Microsoft Azure's Document Intelligence (Form Recognizer) 
 * to parse resumes with high accuracy.
 * 
 * This fulfills Microsoft Imagine Cup requirement for using Azure AI services.
 */

const { DocumentAnalysisClient, AzureKeyCredential } = require('@azure/ai-form-recognizer');

// Initialize Azure Document Intelligence client
const endpoint = process.env.AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT;
const apiKey = process.env.AZURE_DOCUMENT_INTELLIGENCE_KEY;

let client = null;

function getClient() {
    if (!client && endpoint && apiKey) {
        client = new DocumentAnalysisClient(endpoint, new AzureKeyCredential(apiKey));
        console.log('✅ Azure Document Intelligence initialized');
    }
    return client;
}

/**
 * Parse a resume using Azure Document Intelligence
 * Uses the prebuilt-read model for general document extraction
 * 
 * @param {Buffer} fileBuffer - The resume file buffer (PDF or image)
 * @param {string} mimeType - The file MIME type
 * @returns {Promise<Object>} Parsed resume data
 */
async function parseResumeWithAzure(fileBuffer, mimeType = 'application/pdf') {
    const azureClient = getClient();
    
    if (!azureClient) {
        console.warn('⚠️ Azure Document Intelligence not configured, falling back to local parser');
        return null;
    }

    try {
        console.log('📄 Analyzing resume with Azure Document Intelligence...');
        
        // Use prebuilt-read for general document text extraction
        // Note: Azure doesn't have a dedicated resume model, but prebuilt-read works well
        const poller = await azureClient.beginAnalyzeDocument('prebuilt-read', fileBuffer);
        const result = await poller.pollUntilDone();

        if (!result || !result.content) {
            console.warn('⚠️ Azure returned empty result');
            return null;
        }

        console.log('✅ Azure Document Intelligence analysis complete');

        // Extract structured data from the result
        const extractedData = {
            rawText: result.content,
            pages: result.pages?.length || 0,
            paragraphs: [],
            tables: [],
            keyValuePairs: [],
            confidence: 0
        };

        // Extract paragraphs
        if (result.paragraphs) {
            extractedData.paragraphs = result.paragraphs.map(p => ({
                content: p.content,
                role: p.role || 'body',
                boundingRegions: p.boundingRegions
            }));
        }

        // Extract tables (useful for skills matrices, education tables)
        if (result.tables) {
            extractedData.tables = result.tables.map(table => ({
                rowCount: table.rowCount,
                columnCount: table.columnCount,
                cells: table.cells.map(cell => ({
                    content: cell.content,
                    rowIndex: cell.rowIndex,
                    columnIndex: cell.columnIndex
                }))
            }));
        }

        // Calculate average confidence
        if (result.pages) {
            const confidences = result.pages
                .flatMap(p => p.words || [])
                .map(w => w.confidence || 0);
            
            if (confidences.length > 0) {
                extractedData.confidence = confidences.reduce((a, b) => a + b, 0) / confidences.length;
            }
        }

        // Parse the raw text into structured resume sections
        const structuredResume = parseResumeText(result.content);
        
        return {
            azure: extractedData,
            structured: structuredResume,
            source: 'azure-document-intelligence'
        };

    } catch (error) {
        console.error('❌ Azure Document Intelligence error:', error.message);
        
        // Return null to trigger fallback to local parser
        return null;
    }
}

/**
 * Parse extracted text into structured resume sections
 * @param {string} text - Raw text from document
 * @returns {Object} Structured resume data
 */
function parseResumeText(text) {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l);
    
    const resume = {
        contactInfo: extractContactInfo(text),
        summary: '',
        experience: [],
        education: [],
        skills: [],
        certifications: [],
        projects: []
    };

    // Section headers patterns
    const sectionPatterns = {
        summary: /^(summary|objective|profile|about\s*me)/i,
        experience: /^(experience|work\s*experience|employment|work\s*history|professional\s*experience)/i,
        education: /^(education|academic|qualifications|educational\s*background)/i,
        skills: /^(skills|technical\s*skills|core\s*competencies|expertise|technologies)/i,
        certifications: /^(certifications?|certificates?|licenses?|credentials)/i,
        projects: /^(projects?|personal\s*projects?|portfolio)/i
    };

    let currentSection = null;
    let sectionContent = [];

    for (const line of lines) {
        // Check if this line is a section header
        let foundSection = null;
        for (const [section, pattern] of Object.entries(sectionPatterns)) {
            if (pattern.test(line)) {
                foundSection = section;
                break;
            }
        }

        if (foundSection) {
            // Save previous section content
            if (currentSection && sectionContent.length > 0) {
                processSectionContent(resume, currentSection, sectionContent);
            }
            currentSection = foundSection;
            sectionContent = [];
        } else if (currentSection) {
            sectionContent.push(line);
        }
    }

    // Process last section
    if (currentSection && sectionContent.length > 0) {
        processSectionContent(resume, currentSection, sectionContent);
    }

    // Extract skills from the entire text if not found in a dedicated section
    if (resume.skills.length === 0) {
        resume.skills = extractSkillsFromText(text);
    }

    return resume;
}

/**
 * Extract contact information from text
 */
function extractContactInfo(text) {
    const contact = {
        name: '',
        email: '',
        phone: '',
        linkedin: '',
        github: '',
        location: ''
    };

    // Email
    const emailMatch = text.match(/[\w.-]+@[\w.-]+\.\w+/);
    if (emailMatch) contact.email = emailMatch[0];

    // Phone (various formats)
    const phoneMatch = text.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
    if (phoneMatch) contact.phone = phoneMatch[0];

    // LinkedIn
    const linkedinMatch = text.match(/linkedin\.com\/in\/[\w-]+/i);
    if (linkedinMatch) contact.linkedin = 'https://' + linkedinMatch[0];

    // GitHub
    const githubMatch = text.match(/github\.com\/[\w-]+/i);
    if (githubMatch) contact.github = 'https://' + githubMatch[0];

    // Name (usually first line or before email)
    const lines = text.split('\n').map(l => l.trim()).filter(l => l);
    if (lines.length > 0) {
        // First non-empty line that looks like a name
        for (const line of lines.slice(0, 5)) {
            if (line.length < 50 && /^[A-Za-z\s.'-]+$/.test(line) && !line.includes('@')) {
                contact.name = line;
                break;
            }
        }
    }

    return contact;
}

/**
 * Process content for a specific section
 */
function processSectionContent(resume, section, content) {
    const text = content.join('\n');

    switch (section) {
        case 'summary':
            resume.summary = text;
            break;
        case 'experience':
            resume.experience = parseExperience(content);
            break;
        case 'education':
            resume.education = parseEducation(content);
            break;
        case 'skills':
            resume.skills = extractSkillsFromText(text);
            break;
        case 'certifications':
            resume.certifications = content.filter(l => l.length > 3);
            break;
        case 'projects':
            resume.projects = parseProjects(content);
            break;
    }
}

/**
 * Parse experience section
 */
function parseExperience(lines) {
    const experiences = [];
    let currentExp = null;

    for (const line of lines) {
        // Check for date patterns (indicates new experience entry)
        const datePattern = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|january|february|march|april|may|june|july|august|september|october|november|december)\s*\d{0,2},?\s*\d{2,4}\s*[-–—to]+\s*(present|\d{2,4}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|january|february|march|april|may|june|july|august|september|october|november|december)/i;
        const yearPattern = /\b(20\d{2}|19\d{2})\s*[-–—to]+\s*(present|20\d{2}|19\d{2})\b/i;

        if (datePattern.test(line) || yearPattern.test(line)) {
            if (currentExp) {
                experiences.push(currentExp);
            }
            currentExp = {
                title: '',
                company: '',
                duration: line,
                description: []
            };
        } else if (currentExp) {
            if (!currentExp.title && line.length < 100) {
                currentExp.title = line;
            } else if (!currentExp.company && line.length < 100) {
                currentExp.company = line;
            } else {
                currentExp.description.push(line);
            }
        }
    }

    if (currentExp) {
        experiences.push(currentExp);
    }

    return experiences;
}

/**
 * Parse education section
 */
function parseEducation(lines) {
    const education = [];
    let currentEdu = null;

    const degreePatterns = /\b(bachelor|master|phd|doctorate|associate|diploma|b\.?s\.?|b\.?a\.?|m\.?s\.?|m\.?a\.?|m\.?b\.?a\.?|b\.?tech|m\.?tech|b\.?e\.?|m\.?e\.?)\b/i;

    for (const line of lines) {
        if (degreePatterns.test(line)) {
            if (currentEdu) {
                education.push(currentEdu);
            }
            currentEdu = {
                degree: line,
                institution: '',
                year: ''
            };
        } else if (currentEdu) {
            // Look for year
            const yearMatch = line.match(/\b(20\d{2}|19\d{2})\b/);
            if (yearMatch) {
                currentEdu.year = yearMatch[0];
            }
            if (!currentEdu.institution && line.length > 3) {
                currentEdu.institution = line;
            }
        }
    }

    if (currentEdu) {
        education.push(currentEdu);
    }

    return education;
}

/**
 * Parse projects section
 */
function parseProjects(lines) {
    const projects = [];
    let currentProject = null;

    for (const line of lines) {
        // New project usually has a title-like format
        if (line.length < 80 && !line.startsWith('•') && !line.startsWith('-')) {
            if (currentProject) {
                projects.push(currentProject);
            }
            currentProject = {
                name: line,
                description: []
            };
        } else if (currentProject) {
            currentProject.description.push(line.replace(/^[•-]\s*/, ''));
        }
    }

    if (currentProject) {
        projects.push(currentProject);
    }

    return projects;
}

/**
 * Extract skills from text using pattern matching
 */
function extractSkillsFromText(text) {
    const skillPatterns = [
        // Programming languages
        /\b(javascript|typescript|python|java|c\+\+|c#|go|rust|ruby|php|swift|kotlin|scala|r)\b/gi,
        // Frameworks
        /\b(react|angular|vue|node\.?js|express|django|flask|spring|rails|laravel|next\.?js)\b/gi,
        // Databases
        /\b(sql|mysql|postgresql|mongodb|redis|elasticsearch|firebase|dynamodb)\b/gi,
        // Cloud
        /\b(aws|azure|gcp|docker|kubernetes|terraform|jenkins|github\s*actions)\b/gi,
        // Tools
        /\b(git|jira|figma|postman|vs\s*code|intellij)\b/gi,
        // Data/ML
        /\b(pandas|numpy|tensorflow|pytorch|scikit-learn|machine\s*learning|deep\s*learning)\b/gi
    ];

    const skills = new Set();
    
    for (const pattern of skillPatterns) {
        const matches = text.match(pattern);
        if (matches) {
            matches.forEach(m => skills.add(m.toLowerCase()));
        }
    }

    return Array.from(skills);
}

/**
 * Check if Azure Document Intelligence is configured
 */
function isAzureConfigured() {
    return !!(endpoint && apiKey);
}

module.exports = {
    parseResumeWithAzure,
    isAzureConfigured,
    getClient
};
