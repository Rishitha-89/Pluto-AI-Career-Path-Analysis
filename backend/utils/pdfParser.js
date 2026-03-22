const pdfParse = require('pdf-parse');
const { isGeminiAvailable, parseResumeWithGemini } = require('../services/geminiService');

/**
 * Extract text content from a PDF buffer
 * @param {Buffer} pdfBuffer - The PDF file buffer
 * @returns {Promise<Object>} - Extracted text and metadata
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
 * Parse resume using AI (Gemini) for intelligent extraction
 * @param {string} resumeText - Raw text from resume
 * @returns {Promise<Object>} - AI-parsed structured data
 */
async function parseResumeWithAI(resumeText) {
    if (!resumeText || resumeText.trim().length < 50) {
        return {
            success: false,
            error: 'Resume text too short for AI parsing',
            fallback: true
        };
    }
    
    // Try Gemini AI parsing if available
    if (isGeminiAvailable()) {
        try {
            const result = await parseResumeWithGemini(resumeText);
            if (result.success) {
                return {
                    success: true,
                    data: result.data,
                    parser: 'gemini-ai',
                    confidence: result.data.parsing_confidence || 0.85
                };
            }
        } catch (error) {
            console.warn('Gemini parsing failed, falling back to regex:', error.message);
        }
    }
    
    // Fallback to regex-based parsing
    const regexParsed = parseResumeText(resumeText);
    return {
        success: true,
        data: regexParsed,
        parser: 'regex-fallback',
        confidence: 0.6
    };
}

/**
 * Extract structured resume information from text
 * @param {string} resumeText - The raw text extracted from resume
 * @returns {Object} - Structured resume data
 */
function parseResumeText(resumeText) {
    const lines = resumeText.split('\n').map(line => line.trim()).filter(Boolean);

    // Common section headers in resumes
    const sectionPatterns = {
        education: /^(education|academic|qualification|degree)/i,
        experience: /^(experience|work|employment|professional|career)/i,
        skills: /^(skills|technical|technologies|expertise|competencies)/i,
        projects: /^(projects|portfolio|works)/i,
        certifications: /^(certifications|certificates|credentials)/i,
        summary: /^(summary|objective|profile|about)/i
    };

    const sections = {
        contact: [],
        education: [],
        experience: [],
        skills: [],
        projects: [],
        certifications: [],
        summary: [],
        other: []
    };

    let currentSection = 'contact';

    for (const line of lines) {
        // Check if this line is a section header
        let foundSection = false;
        for (const [section, pattern] of Object.entries(sectionPatterns)) {
            if (pattern.test(line)) {
                currentSection = section;
                foundSection = true;
                break;
            }
        }

        if (!foundSection) {
            sections[currentSection].push(line);
        }
    }

    // Extract email
    const emailPattern = /[\w.-]+@[\w.-]+\.\w+/g;
    const emails = resumeText.match(emailPattern) || [];

    // Extract phone numbers
    const phonePattern = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
    const phones = resumeText.match(phonePattern) || [];

    // Extract LinkedIn
    const linkedinPattern = /linkedin\.com\/in\/[\w-]+/gi;
    const linkedin = resumeText.match(linkedinPattern) || [];

    // Extract GitHub
    const githubPattern = /github\.com\/[\w-]+/gi;
    const github = resumeText.match(githubPattern) || [];

    // Extract skills (common tech skills)
    const techSkillsPattern = /\b(JavaScript|Python|Java|C\+\+|React|Angular|Vue|Node\.js|Express|MongoDB|SQL|PostgreSQL|Azure|AWS|Docker|Kubernetes|Git|REST|GraphQL|TypeScript|HTML|CSS|Machine Learning|AI|Data Science|TensorFlow|PyTorch)\b/gi;
    const extractedSkills = [...new Set(resumeText.match(techSkillsPattern) || [])];

    return {
        contact: {
            emails,
            phones,
            linkedin: linkedin[0] || null,
            github: github[0] || null
        },
        sections,
        extractedSkills,
        rawText: resumeText.substring(0, 5000) // Limit for API calls
    };
}

/**
 * Process uploaded resume file with AI-powered parsing
 * @param {Buffer} fileBuffer - The uploaded file buffer
 * @param {boolean} useAI - Whether to use AI for intelligent parsing (default: true)
 * @returns {Promise<Object>} - Processed resume data
 */
async function processResume(fileBuffer, useAI = true) {
    const pdfResult = await extractTextFromPDF(fileBuffer);

    if (!pdfResult.success) {
        return {
            success: false,
            error: pdfResult.error
        };
    }

    // Try AI-powered parsing first (Gemini)
    if (useAI) {
        const aiResult = await parseResumeWithAI(pdfResult.text);
        if (aiResult.success) {
            return {
                success: true,
                pdf: {
                    numPages: pdfResult.numPages,
                    info: pdfResult.info
                },
                parsed: aiResult.data,
                parser: aiResult.parser,
                confidence: aiResult.confidence,
                rawText: pdfResult.text.substring(0, 5000)
            };
        }
    }

    // Fallback to regex parsing
    const parsedData = parseResumeText(pdfResult.text);

    return {
        success: true,
        pdf: {
            numPages: pdfResult.numPages,
            info: pdfResult.info
        },
        parsed: parsedData,
        parser: 'regex',
        confidence: 0.5
    };
}

module.exports = {
    extractTextFromPDF,
    parseResumeText,
    parseResumeWithAI,
    processResume
};
