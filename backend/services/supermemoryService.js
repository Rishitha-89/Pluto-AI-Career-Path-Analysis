/**
 * Supermemory Service - Long-term Memory API Integration
 * 
 * Provides persistent memory for AI Career Advisor:
 * - User career profiles (auto-updated)
 * - Conversation memory across sessions
 * - Resume evolution tracking
 * - Learning progress memory
 * - Skill gap analysis history
 * 
 * API Documentation: https://supermemory.ai/docs
 * 
 * Endpoints used:
 * - POST /v3/documents - Add content
 * - POST /v3/search - Document search (RAG)
 * - POST /v4/search - Memory search (for user context/chatbots)
 */

const SUPERMEMORY_API_KEY = process.env.SUPERMEMORY_API_KEY || 'sm_vJRpCmiYP73R6KtcuNQN7a_dKfHMQDGbpXboLsomknvBbiAmzqzMofPIyaUcMIcLbrBFQNLafMnSKrCIcBYFcxX';
const SUPERMEMORY_API_BASE = 'https://api.supermemory.ai';

// Memory types for organization
const MEMORY_TYPES = {
    CONVERSATION: 'conversation',
    RESUME: 'resume',
    ROADMAP: 'roadmap',
    SKILL_ASSESSMENT: 'skill-assessment',
    JOB_APPLICATION: 'job-application',
    LEARNING_PROGRESS: 'learning-progress',
    CAREER_GOAL: 'career-goal',
    INTERVIEW_PREP: 'interview-prep'
};

/**
 * Make API request to Supermemory
 */
async function supermemoryRequest(endpoint, method = 'GET', body = null) {
    try {
        const options = {
            method,
            headers: {
                'Authorization': `Bearer ${SUPERMEMORY_API_KEY}`,
                'Content-Type': 'application/json',
                'x-api-key': SUPERMEMORY_API_KEY
            }
        };

        if (body) {
            options.body = JSON.stringify(body);
        }

        const response = await fetch(`${SUPERMEMORY_API_BASE}${endpoint}`, options);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error(`Supermemory API error [${endpoint}]:`, response.status, errorData);
            return { success: false, error: errorData.message || `HTTP ${response.status}` };
        }

        const data = await response.json();
        return { success: true, data };
    } catch (error) {
        console.error(`Supermemory request failed [${endpoint}]:`, error.message);
        return { success: false, error: error.message };
    }
}

/**
 * Add a memory/document to Supermemory
 * @param {string} content - The content to store
 * @param {string} userId - User identifier for containerization
 * @param {object} metadata - Additional metadata
 */
async function addMemory(content, userId, metadata = {}) {
    if (!content || !userId) {
        return { success: false, error: 'Content and userId are required' };
    }

    // Use POST /v3/documents to add content
    const result = await supermemoryRequest('/v3/documents', 'POST', {
        content,
        containerTag: `user-${userId}`,
        metadata: {
            ...metadata,
            platform: 'pluto-career-advisor',
            timestamp: new Date().toISOString()
        }
    });

    if (result.success) {
        console.log(`📝 Memory added for user ${userId}: ${result.data?.id || 'queued'}`);
    }

    return result;
}

/**
 * Store a conversation in memory
 */
async function storeConversation(userId, messages, context = {}) {
    const formattedContent = messages.map(m => 
        `${m.role === 'user' ? 'User' : 'Pluto'}: ${m.content}`
    ).join('\n');

    return addMemory(formattedContent, userId, {
        type: MEMORY_TYPES.CONVERSATION,
        messageCount: messages.length,
        ...context
    });
}

/**
 * Store resume data in memory for evolution tracking
 */
async function storeResumeData(userId, resumeData, improvements = []) {
    const content = `
Resume Analysis:
Name: ${resumeData.name || 'Unknown'}
Skills: ${(resumeData.skills || []).join(', ')}
Experience: ${resumeData.yearsOfExperience || 'Not specified'} years
Education: ${resumeData.education || 'Not specified'}
Target Role: ${resumeData.targetRole || 'Not specified'}

${improvements.length > 0 ? `\nSuggested Improvements:\n${improvements.map((i, idx) => `${idx + 1}. ${i}`).join('\n')}` : ''}
    `.trim();

    return addMemory(content, userId, {
        type: MEMORY_TYPES.RESUME,
        hasImprovements: improvements.length > 0,
        skills: resumeData.skills || [],
        targetRole: resumeData.targetRole
    });
}

/**
 * Store roadmap/career path in memory
 */
async function storeRoadmap(userId, roadmapData) {
    const content = `
Career Roadmap Generated:
Target Role: ${roadmapData.targetRole || roadmapData.careerPath}
Current Level: ${roadmapData.currentLevel || 'Beginner'}
Timeline: ${roadmapData.timeline || '6 months'}

Key Skills to Learn:
${(roadmapData.skills || roadmapData.phases?.flatMap(p => p.skills) || []).map(s => `- ${s}`).join('\n')}

Milestones:
${(roadmapData.milestones || roadmapData.phases?.map(p => p.title) || []).map((m, i) => `${i + 1}. ${m}`).join('\n')}
    `.trim();

    return addMemory(content, userId, {
        type: MEMORY_TYPES.ROADMAP,
        targetRole: roadmapData.targetRole || roadmapData.careerPath,
        timeline: roadmapData.timeline
    });
}

/**
 * Store skill assessment results
 */
async function storeSkillAssessment(userId, assessment) {
    const content = `
Skill Assessment Results:
Overall Score: ${assessment.score || 'N/A'}%
Date: ${new Date().toLocaleDateString()}

Strong Skills:
${(assessment.strengths || []).map(s => `✓ ${s}`).join('\n')}

Skills to Improve:
${(assessment.gaps || assessment.weaknesses || []).map(s => `○ ${s}`).join('\n')}

Recommendations:
${(assessment.recommendations || []).map((r, i) => `${i + 1}. ${r}`).join('\n')}
    `.trim();

    return addMemory(content, userId, {
        type: MEMORY_TYPES.SKILL_ASSESSMENT,
        score: assessment.score,
        strengths: assessment.strengths,
        gaps: assessment.gaps || assessment.weaknesses
    });
}

/**
 * Store learning progress
 */
async function storeLearningProgress(userId, progressData) {
    const content = `
Learning Progress Update:
Course/Topic: ${progressData.topic || progressData.course}
Status: ${progressData.status || 'In Progress'}
Completion: ${progressData.completion || 0}%
Time Spent: ${progressData.timeSpent || 'Not tracked'}

${progressData.notes ? `Notes: ${progressData.notes}` : ''}
    `.trim();

    return addMemory(content, userId, {
        type: MEMORY_TYPES.LEARNING_PROGRESS,
        topic: progressData.topic || progressData.course,
        completion: progressData.completion
    });
}

/**
 * Store career goal
 */
async function storeCareerGoal(userId, goalData) {
    const content = `
Career Goal Set:
Goal: ${goalData.title || goalData.goal}
Target Date: ${goalData.targetDate || 'Not specified'}
Priority: ${goalData.priority || 'Medium'}

Description: ${goalData.description || goalData.title || goalData.goal}

Action Items:
${(goalData.actionItems || []).map((a, i) => `${i + 1}. ${a}`).join('\n')}
    `.trim();

    return addMemory(content, userId, {
        type: MEMORY_TYPES.CAREER_GOAL,
        goal: goalData.title || goalData.goal,
        targetDate: goalData.targetDate
    });
}

/**
 * Get user profile from Supermemory
 * Uses /v4/search (memories search) for user context
 * Returns static facts + dynamic context about the user
 */
async function getUserProfile(userId, query = '') {
    // Use /v4/search for memory-based user context (best for chatbots/personalization)
    const result = await supermemoryRequest('/v4/search', 'POST', {
        q: query || 'career skills goals interests experience',
        containerTag: `user-${userId}`,
        limit: 10,
        threshold: 0.3,
        searchMode: 'memories' // Use memories for user context
    });

    if (result.success && result.data?.results) {
        // Extract facts from memories
        const memories = result.data.results || [];
        const staticFacts = [];
        const dynamicFacts = [];
        
        memories.forEach((mem, idx) => {
            const content = mem.memory || mem.content || '';
            if (content) {
                // First 3 are considered more established/static facts
                if (idx < 3) {
                    staticFacts.push(content.substring(0, 200));
                } else {
                    dynamicFacts.push(content.substring(0, 150));
                }
            }
        });

        return {
            success: true,
            profile: {
                static: staticFacts,
                dynamic: dynamicFacts
            },
            memories: memories
        };
    }

    return { success: false, error: result.error, profile: { static: [], dynamic: [] }, memories: [] };
}

/**
 * Search memories with semantic search
 * Uses /v4/search for memory search (optimized for chatbots)
 * Or /v3/search for document search (RAG with more control)
 */
async function searchMemories(userId, query, options = {}) {
    const { limit = 5, useDocumentSearch = false, threshold = 0.3 } = options;
    
    // For metadata filtering, we need to use document search
    // Memory search is simpler but faster
    if (useDocumentSearch) {
        // Use /v3/search for document-level search with filtering
        const result = await supermemoryRequest('/v3/search', 'POST', {
            q: query,
            containerTags: [`user-${userId}`],
            limit,
            documentThreshold: threshold,
            chunkThreshold: threshold,
            rerank: true
        });

        if (result.success) {
            return {
                success: true,
                results: (result.data?.results || []).map(doc => ({
                    id: doc.documentId || doc.id,
                    content: doc.chunks?.[0]?.content || doc.content || '',
                    score: doc.score || 0,
                    metadata: doc.metadata || {}
                }))
            };
        }
    } else {
        // Use /v4/search for memory search (better for conversational AI)
        const result = await supermemoryRequest('/v4/search', 'POST', {
            q: query,
            containerTag: `user-${userId}`,
            limit,
            threshold,
            searchMode: 'hybrid' // Search memories + fallback to chunks
        });

        if (result.success) {
            return {
                success: true,
                results: (result.data?.results || []).map(mem => ({
                    id: mem.id,
                    content: mem.memory || mem.chunk || '',
                    score: mem.similarity || 0,
                    metadata: mem.metadata || {}
                }))
            };
        }
    }

    return { success: false, error: 'Search failed', results: [] };
}

/**
 * Build context string for LLM from user memory
 */
async function buildMemoryContext(userId, currentQuery) {
    try {
        // Get user profile and relevant memories in parallel
        const [profileResult, searchResult] = await Promise.all([
            getUserProfile(userId, currentQuery),
            searchMemories(userId, currentQuery, { limit: 3 })
        ]);

        const contextParts = [];

        // Add static profile facts
        if (profileResult.profile?.static?.length > 0) {
            contextParts.push('**User Background:**');
            profileResult.profile.static.forEach(fact => {
                contextParts.push(`- ${fact}`);
            });
        }

        // Add dynamic/recent context
        if (profileResult.profile?.dynamic?.length > 0) {
            contextParts.push('\n**Current Focus:**');
            profileResult.profile.dynamic.forEach(fact => {
                contextParts.push(`- ${fact}`);
            });
        }

        // Add relevant past conversations/memories
        if (searchResult.results?.length > 0) {
            contextParts.push('\n**Relevant Past Interactions:**');
            searchResult.results.slice(0, 3).forEach((memory, idx) => {
                const snippet = memory.content?.substring(0, 200) || '';
                if (snippet) {
                    contextParts.push(`${idx + 1}. ${snippet}...`);
                }
            });
        }

        return contextParts.length > 0 ? contextParts.join('\n') : null;
    } catch (error) {
        console.error('Failed to build memory context:', error);
        return null;
    }
}

/**
 * Get conversation history for a user
 */
async function getConversationHistory(userId, limit = 5) {
    return searchMemories(userId, 'conversation chat discussion career advice', { limit });
}

/**
 * Get user's resume history (for tracking improvements)
 */
async function getResumeHistory(userId) {
    return searchMemories(userId, 'resume skills experience education work history', { limit: 5 });
}

/**
 * Get user's learning progress
 */
async function getLearningHistory(userId) {
    return searchMemories(userId, 'learning course progress completion tutorial', { limit: 10 });
}

/**
 * Get user's career goals
 */
async function getCareerGoals(userId) {
    return searchMemories(userId, 'career goal target objective aspiration', { limit: 5 });
}

/**
 * Get user's roadmaps
 */
async function getRoadmapHistory(userId) {
    return searchMemories(userId, 'roadmap path skills timeline milestone', { limit: 5 });
}

/**
 * Generate personalized greeting based on user memory
 */
async function getPersonalizedGreeting(userId, userName) {
    try {
        const profile = await getUserProfile(userId);
        
        if (profile.success && (profile.profile.static.length > 0 || profile.profile.dynamic.length > 0)) {
            const facts = [...profile.profile.static, ...profile.profile.dynamic];
            const relevantFact = facts[0]; // Most relevant fact
            
            return {
                hasMemory: true,
                greeting: `Welcome back${userName ? `, ${userName}` : ''}! I remember you. ${relevantFact ? `Last time we discussed: "${relevantFact.substring(0, 100)}..."` : 'How can I help with your career journey today?'}`,
                facts: facts.slice(0, 3)
            };
        }

        return {
            hasMemory: false,
            greeting: `Hi${userName ? ` ${userName}` : ''}! I'm Pluto, your AI career advisor. I can help you with roadmaps, skill planning, salary insights, and more. What would you like to explore?`,
            facts: []
        };
    } catch (error) {
        console.error('Failed to get personalized greeting:', error);
        return {
            hasMemory: false,
            greeting: `Hi${userName ? ` ${userName}` : ''}! I'm Pluto, your AI career advisor. How can I help you today?`,
            facts: []
        };
    }
}

/**
 * Get memory insights for a user (summary of stored data)
 */
async function getMemoryInsights(userId) {
    try {
        const [profile, conversations, resumes, roadmaps, learning, goals] = await Promise.all([
            getUserProfile(userId),
            getConversationHistory(userId, 3),
            getResumeHistory(userId),
            getRoadmapHistory(userId),
            getLearningHistory(userId),
            getCareerGoals(userId)
        ]);

        return {
            success: true,
            insights: {
                profile: {
                    facts: profile.profile?.static?.length || 0,
                    recentContext: profile.profile?.dynamic?.length || 0
                },
                conversations: conversations.results?.length || 0,
                resumes: resumes.results?.length || 0,
                roadmaps: roadmaps.results?.length || 0,
                learningItems: learning.results?.length || 0,
                goals: goals.results?.length || 0,
                hasMemory: (profile.profile?.static?.length || 0) > 0 || (conversations.results?.length || 0) > 0
            },
            profileFacts: profile.profile?.static || [],
            recentActivity: profile.profile?.dynamic || []
        };
    } catch (error) {
        console.error('Failed to get memory insights:', error);
        return {
            success: false,
            error: error.message,
            insights: {
                profile: { facts: 0, recentContext: 0 },
                conversations: 0,
                resumes: 0,
                roadmaps: 0,
                learningItems: 0,
                goals: 0,
                hasMemory: false
            }
        };
    }
}

/**
 * Check if Supermemory API is available
 */
async function checkHealth() {
    try {
        // Simple test - try to search with v4/search (memories endpoint)
        const result = await supermemoryRequest('/v4/search', 'POST', {
            q: 'test health check',
            limit: 1,
            containerTag: 'health-check',
            threshold: 0.1
        });
        return { available: result.success || result.error !== 'Network error', error: result.error };
    } catch (error) {
        return { available: false, error: error.message };
    }
}

module.exports = {
    // Core memory operations
    addMemory,
    searchMemories,
    getUserProfile,
    buildMemoryContext,
    
    // Specialized storage functions
    storeConversation,
    storeResumeData,
    storeRoadmap,
    storeSkillAssessment,
    storeLearningProgress,
    storeCareerGoal,
    
    // Retrieval functions
    getConversationHistory,
    getResumeHistory,
    getLearningHistory,
    getCareerGoals,
    getRoadmapHistory,
    
    // Utilities
    getPersonalizedGreeting,
    getMemoryInsights,
    checkHealth,
    
    // Constants
    MEMORY_TYPES
};
