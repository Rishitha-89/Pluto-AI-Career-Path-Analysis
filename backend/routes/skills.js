/**
 * Skills API Routes
 * 
 * Handles skill verification, assessment, and career path discovery.
 */

const express = require('express');
const router = express.Router();
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { rateLimit } = require('../middleware/routeSecurity');
const { 
    getAvailableSkillsForAssessment, 
    getSkillAssessment, 
    evaluateAssessment,
    generateQuickQuiz 
} = require('../services/skillVerification');
const { 
    getAvailableCareerPaths, 
    getCareerDetails,
    SKILL_CATEGORIES 
} = require('../services/offlineFallback');

/**
 * GET /api/skills/assessment/available
 * Get list of skills available for assessment
 */
router.get('/assessment/available', (req, res) => {
    try {
        const skills = getAvailableSkillsForAssessment();
        res.json({
            success: true,
            count: skills.length,
            skills
        });
    } catch (error) {
        console.error('Error getting available skills:', error);
        res.status(500).json({ error: 'Failed to get available skills' });
    }
});

/**
 * GET /api/skills/assessment/:skill
 * Get assessment questions for a specific skill
 */
router.get('/assessment/:skill', (req, res) => {
    try {
        const { skill } = req.params;
        const { level = 'beginner' } = req.query;

        const assessment = getSkillAssessment(skill, level);

        if (!assessment.success) {
            return res.status(404).json(assessment);
        }

        res.json(assessment);
    } catch (error) {
        console.error('Error getting skill assessment:', error);
        res.status(500).json({ error: 'Failed to get skill assessment' });
    }
});

/**
 * POST /api/skills/assessment/:skill/evaluate
 * Submit and evaluate skill assessment answers
 */
router.post('/assessment/:skill/evaluate', 
    optionalAuth, 
    rateLimit('learning'),
    (req, res) => {
    try {
        const { skill } = req.params;
        const { level = 'beginner', answers } = req.body;

        if (!answers || !Array.isArray(answers)) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Answers array is required'
            });
        }

        const result = evaluateAssessment(skill, level, answers);

        if (!result.success) {
            return res.status(400).json(result);
        }

        // If user is authenticated, we could save their assessment result
        if (req.user) {
            // TODO: Save to database
            console.log(`User ${req.user.id} completed ${skill} assessment: ${result.score}%`);
        }

        res.json(result);
    } catch (error) {
        console.error('Error evaluating assessment:', error);
        res.status(500).json({ error: 'Failed to evaluate assessment' });
    }
});

/**
 * GET /api/skills/quick-quiz/:skill
 * Get a quick 3-question quiz for a skill
 */
router.get('/quick-quiz/:skill', (req, res) => {
    try {
        const { skill } = req.params;
        const quiz = generateQuickQuiz(skill);

        if (!quiz.success) {
            return res.status(404).json(quiz);
        }

        res.json(quiz);
    } catch (error) {
        console.error('Error generating quick quiz:', error);
        res.status(500).json({ error: 'Failed to generate quick quiz' });
    }
});

/**
 * GET /api/skills/categories
 * Get all skill categories
 */
router.get('/categories', (req, res) => {
    try {
        const categories = Object.entries(SKILL_CATEGORIES).map(([name, skills]) => ({
            name,
            displayName: name.charAt(0).toUpperCase() + name.slice(1),
            skillCount: skills.length,
            examples: skills.slice(0, 5)
        }));

        res.json({
            success: true,
            categories
        });
    } catch (error) {
        console.error('Error getting skill categories:', error);
        res.status(500).json({ error: 'Failed to get skill categories' });
    }
});

/**
 * GET /api/skills/careers
 * Get all available career paths (for dynamic dropdown)
 */
router.get('/careers', (req, res) => {
    try {
        const careers = getAvailableCareerPaths();
        res.json({
            success: true,
            count: careers.length,
            careers
        });
    } catch (error) {
        console.error('Error getting career paths:', error);
        res.status(500).json({ error: 'Failed to get career paths' });
    }
});

/**
 * GET /api/skills/careers/:id
 * Get detailed information about a specific career path
 */
router.get('/careers/:id', (req, res) => {
    try {
        const { id } = req.params;
        const career = getCareerDetails(id);

        if (!career) {
            return res.status(404).json({
                error: 'Not found',
                message: 'Career path not found'
            });
        }

        res.json({
            success: true,
            career
        });
    } catch (error) {
        console.error('Error getting career details:', error);
        res.status(500).json({ error: 'Failed to get career details' });
    }
});

/**
 * POST /api/skills/validate
 * Validate a list of skills and return details
 */
router.post('/validate', 
    rateLimit('marketData'),
    (req, res) => {
    try {
        const { skills } = req.body;

        if (!skills || !Array.isArray(skills)) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Skills array is required'
            });
        }

        const validatedSkills = [];
        const unknownSkills = [];

        // Flatten all known skills
        const allKnownSkills = Object.values(SKILL_CATEGORIES).flat();

        for (const skill of skills) {
            const normalizedSkill = skill.toLowerCase().trim();
            const category = Object.entries(SKILL_CATEGORIES).find(([_, categorySkills]) =>
                categorySkills.includes(normalizedSkill)
            );

            if (category) {
                validatedSkills.push({
                    name: skill,
                    normalized: normalizedSkill,
                    category: category[0],
                    verified: true
                });
            } else {
                unknownSkills.push({
                    name: skill,
                    verified: false,
                    suggestion: findSimilarSkill(normalizedSkill, allKnownSkills)
                });
            }
        }

        res.json({
            success: true,
            validated: validatedSkills,
            unknown: unknownSkills,
            verificationRate: Math.round((validatedSkills.length / skills.length) * 100)
        });
    } catch (error) {
        console.error('Error validating skills:', error);
        res.status(500).json({ error: 'Failed to validate skills' });
    }
});

/**
 * Find similar skill using simple string matching
 */
function findSimilarSkill(input, knownSkills) {
    let bestMatch = null;
    let bestScore = 0;

    for (const skill of knownSkills) {
        const score = calculateSimilarity(input, skill);
        if (score > bestScore && score > 0.5) {
            bestScore = score;
            bestMatch = skill;
        }
    }

    return bestMatch;
}

/**
 * Simple string similarity calculation
 */
function calculateSimilarity(str1, str2) {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;

    if (longer.length === 0) return 1.0;

    // Check if one contains the other
    if (longer.includes(shorter) || shorter.includes(longer)) {
        return 0.8;
    }

    // Simple character matching
    let matches = 0;
    for (const char of shorter) {
        if (longer.includes(char)) matches++;
    }

    return matches / longer.length;
}

module.exports = router;
