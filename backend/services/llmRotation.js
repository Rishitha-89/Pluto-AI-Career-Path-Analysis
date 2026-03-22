/**
 * LLM Rotation System - Cascading Failover for Rate Limits
 * 
 * This system provides resilient AI inference by rotating through multiple LLM providers
 * when rate limits are encountered. Models are prioritized by capability and cost.
 * 
 * Rotation Order:
 * 1. GitHub Models (GPT-4.1) - Primary
 * 2. gpt-oss:120b-cloud (Ollama) - High capability
 * 3. gpt-oss:20b-cloud (Ollama) - Medium capability
 * 4. deepseek-v3.1:671b-cloud (Ollama) - Coding focused
 * 5. qwen3-coder:480b-cloud (Ollama) - Coding focused
 * 6. qwen3-vl:235b-cloud (Ollama) - Vision + Language
 * 7. minimax-m2:cloud (Ollama) - Fast
 * 8. glm-4.6:cloud (Ollama) - Chinese + English
 * 9. gemini-3-flash-preview:cloud (Ollama) - Fast
 * 10. llama3.2:1b (Ollama) - Fallback local
 * 
 * When llama3.2:1b hits rate limit → Cycle back to GitHub Models
 */

// LLM Provider configurations
const LLM_PROVIDERS = [
    {
        id: 'github-gpt4.1',
        name: 'GitHub Models GPT-4.1',
        type: 'github',
        model: 'openai/gpt-4.1',
        endpoint: 'https://models.github.ai/inference/chat/completions',
        priority: 1,
        maxTokens: 4096,
        rateLimit: { requests: 15, windowMs: 60000 }, // 15 req/min
        cooldownMs: 60000, // 1 minute cooldown after rate limit
        rateLimitedUntil: null,
        requestCount: 0,
        windowStart: null
    },
    {
        id: 'ollama-gpt-oss-120b',
        name: 'GPT-OSS 120B Cloud',
        type: 'ollama',
        model: 'gpt-oss:120b-cloud',
        endpoint: 'http://localhost:11434/api/chat',
        priority: 2,
        maxTokens: 4096,
        rateLimit: { requests: 50, windowMs: 60000 },
        cooldownMs: 30000,
        rateLimitedUntil: null,
        requestCount: 0,
        windowStart: null
    },
    {
        id: 'ollama-gpt-oss-20b',
        name: 'GPT-OSS 20B Cloud',
        type: 'ollama',
        model: 'gpt-oss:20b-cloud',
        endpoint: 'http://localhost:11434/api/chat',
        priority: 3,
        maxTokens: 4096,
        rateLimit: { requests: 100, windowMs: 60000 },
        cooldownMs: 30000,
        rateLimitedUntil: null,
        requestCount: 0,
        windowStart: null
    },
    {
        id: 'ollama-deepseek',
        name: 'DeepSeek V3.1 671B Cloud',
        type: 'ollama',
        model: 'deepseek-v3.1:671b-cloud',
        endpoint: 'http://localhost:11434/api/chat',
        priority: 4,
        maxTokens: 4096,
        rateLimit: { requests: 50, windowMs: 60000 },
        cooldownMs: 30000,
        rateLimitedUntil: null,
        requestCount: 0,
        windowStart: null
    },
    {
        id: 'ollama-qwen-coder',
        name: 'Qwen3 Coder 480B Cloud',
        type: 'ollama',
        model: 'qwen3-coder:480b-cloud',
        endpoint: 'http://localhost:11434/api/chat',
        priority: 5,
        maxTokens: 4096,
        rateLimit: { requests: 50, windowMs: 60000 },
        cooldownMs: 30000,
        rateLimitedUntil: null,
        requestCount: 0,
        windowStart: null
    },
    {
        id: 'ollama-qwen-vl',
        name: 'Qwen3 VL 235B Cloud',
        type: 'ollama',
        model: 'qwen3-vl:235b-cloud',
        endpoint: 'http://localhost:11434/api/chat',
        priority: 6,
        maxTokens: 4096,
        rateLimit: { requests: 50, windowMs: 60000 },
        cooldownMs: 30000,
        rateLimitedUntil: null,
        requestCount: 0,
        windowStart: null
    },
    {
        id: 'ollama-minimax',
        name: 'MiniMax M2 Cloud',
        type: 'ollama',
        model: 'minimax-m2:cloud',
        endpoint: 'http://localhost:11434/api/chat',
        priority: 7,
        maxTokens: 4096,
        rateLimit: { requests: 100, windowMs: 60000 },
        cooldownMs: 30000,
        rateLimitedUntil: null,
        requestCount: 0,
        windowStart: null
    },
    {
        id: 'ollama-glm',
        name: 'GLM 4.6 Cloud',
        type: 'ollama',
        model: 'glm-4.6:cloud',
        endpoint: 'http://localhost:11434/api/chat',
        priority: 8,
        maxTokens: 4096,
        rateLimit: { requests: 100, windowMs: 60000 },
        cooldownMs: 30000,
        rateLimitedUntil: null,
        requestCount: 0,
        windowStart: null
    },
    {
        id: 'ollama-gemini',
        name: 'Gemini 3 Flash Preview Cloud',
        type: 'ollama',
        model: 'gemini-3-flash-preview:cloud',
        endpoint: 'http://localhost:11434/api/chat',
        priority: 9,
        maxTokens: 4096,
        rateLimit: { requests: 100, windowMs: 60000 },
        cooldownMs: 30000,
        rateLimitedUntil: null,
        requestCount: null,
        windowStart: null
    },
    {
        id: 'ollama-llama',
        name: 'Llama 3.2 1B (Local Fallback)',
        type: 'ollama',
        model: 'llama3.2:1b',
        endpoint: 'http://localhost:11434/api/chat',
        priority: 10,
        maxTokens: 2048,
        rateLimit: { requests: 1000, windowMs: 60000 }, // Local model - high limit
        cooldownMs: 10000,
        rateLimitedUntil: null,
        requestCount: 0,
        windowStart: null
    }
];

// Current active provider index
let currentProviderIndex = 0;

// Statistics tracking
const stats = {
    totalRequests: 0,
    successfulRequests: 0,
    rateLimitHits: 0,
    rotations: 0,
    fullCycles: 0,
    providerStats: {}
};

// Initialize provider stats
LLM_PROVIDERS.forEach(p => {
    stats.providerStats[p.id] = { requests: 0, successes: 0, failures: 0, rateLimits: 0 };
});

/**
 * Check if a provider is currently rate limited
 */
function isRateLimited(provider) {
    const now = Date.now();

    // Check if in cooldown period
    if (provider.rateLimitedUntil && now < provider.rateLimitedUntil) {
        return true;
    }

    // Reset cooldown if expired
    if (provider.rateLimitedUntil && now >= provider.rateLimitedUntil) {
        provider.rateLimitedUntil = null;
        provider.requestCount = 0;
        provider.windowStart = null;
    }

    return false;
}

/**
 * Check and update rate limit window
 */
function checkRateWindow(provider) {
    const now = Date.now();

    // Start new window if needed
    if (!provider.windowStart || (now - provider.windowStart) > provider.rateLimit.windowMs) {
        provider.windowStart = now;
        provider.requestCount = 0;
    }

    // Check if approaching rate limit (80% threshold for preemptive rotation)
    if (provider.requestCount >= provider.rateLimit.requests * 0.8) {
        return 'warning';
    }

    // Check if at rate limit
    if (provider.requestCount >= provider.rateLimit.requests) {
        return 'limited';
    }

    return 'ok';
}

/**
 * Get the next available provider (rotation logic)
 */
function getNextAvailableProvider() {
    const startIndex = currentProviderIndex;
    let attempts = 0;

    while (attempts < LLM_PROVIDERS.length) {
        const provider = LLM_PROVIDERS[currentProviderIndex];

        // Check if this provider is available
        if (!isRateLimited(provider)) {
            const status = checkRateWindow(provider);
            if (status !== 'limited') {
                return { provider, index: currentProviderIndex };
            }
        }

        // Move to next provider
        currentProviderIndex = (currentProviderIndex + 1) % LLM_PROVIDERS.length;
        attempts++;

        // Check if we completed a full cycle
        if (currentProviderIndex === 0 && attempts > 0) {
            stats.fullCycles++;
            console.log(`🔄 LLM Rotation: Full cycle completed (${stats.fullCycles} total)`);
        }
    }

    // All providers are rate limited - wait for the one with shortest cooldown
    const now = Date.now();
    let shortestWait = Infinity;
    let bestProvider = LLM_PROVIDERS[0];

    LLM_PROVIDERS.forEach(provider => {
        if (provider.rateLimitedUntil) {
            const waitTime = provider.rateLimitedUntil - now;
            if (waitTime < shortestWait) {
                shortestWait = waitTime;
                bestProvider = provider;
            }
        }
    });

    console.log(`⏳ All providers rate limited. Waiting ${shortestWait}ms for ${bestProvider.name}`);
    return { provider: bestProvider, waitMs: shortestWait };
}

/**
 * Mark a provider as rate limited
 */
function markRateLimited(providerId) {
    const provider = LLM_PROVIDERS.find(p => p.id === providerId);
    if (provider) {
        provider.rateLimitedUntil = Date.now() + provider.cooldownMs;
        stats.rateLimitHits++;
        stats.providerStats[providerId].rateLimits++;

        console.log(`🚫 Rate limit hit: ${provider.name}. Cooldown: ${provider.cooldownMs}ms`);

        // Rotate to next provider
        currentProviderIndex = (currentProviderIndex + 1) % LLM_PROVIDERS.length;
        stats.rotations++;

        const nextProvider = LLM_PROVIDERS[currentProviderIndex];
        console.log(`➡️ Rotating to: ${nextProvider.name}`);
    }
}

/**
 * Record a successful request
 */
function recordSuccess(providerId) {
    const provider = LLM_PROVIDERS.find(p => p.id === providerId);
    if (provider) {
        provider.requestCount++;
        stats.totalRequests++;
        stats.successfulRequests++;
        stats.providerStats[providerId].requests++;
        stats.providerStats[providerId].successes++;
    }
}

/**
 * Record a failed request (non-rate-limit failure)
 */
function recordFailure(providerId) {
    stats.totalRequests++;
    stats.providerStats[providerId].requests++;
    stats.providerStats[providerId].failures++;
}

/**
 * Make a request to GitHub Models
 */
async function callGitHubModels(messages, options = {}) {
    const token = process.env.GITHUB_PAT;
    if (!token) throw new Error('GITHUB_PAT not configured');

    const response = await fetch('https://models.github.ai/inference/chat/completions', {
        method: 'POST',
        headers: {
            'Accept': 'application/vnd.github+json',
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'X-GitHub-Api-Version': '2022-11-28'
        },
        body: JSON.stringify({
            model: 'openai/gpt-4.1',
            messages,
            temperature: options.temperature || 0.7,
            max_tokens: options.max_tokens || 2000
        })
    });

    if (response.status === 429) {
        throw { type: 'rate_limit', status: 429 };
    }

    if (!response.ok) {
        throw new Error(`GitHub Models API error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0]?.message?.content || '';
}

/**
 * Make a request to Ollama
 */
async function callOllama(model, messages, options = {}) {
    const response = await fetch('http://localhost:11434/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model,
            messages: messages.map(m => ({
                role: m.role,
                content: m.content
            })),
            stream: false,
            options: {
                temperature: options.temperature || 0.7,
                num_predict: options.max_tokens || 2000
            }
        })
    });

    if (response.status === 429) {
        throw { type: 'rate_limit', status: 429 };
    }

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Ollama API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.message?.content || '';
}

/**
 * Main function: Send a request with automatic LLM rotation
 */
async function sendWithRotation(messages, options = {}) {
    const maxRetries = LLM_PROVIDERS.length + 1;
    let lastError = null;

    // If a specific model is requested, use it first
    if (options.preferredModel && options.preferredModel !== 'auto') {
        const preferredProvider = LLM_PROVIDERS.find(p => p.id === options.preferredModel);
        if (preferredProvider) {
            const waitMs = getProviderWaitTime(preferredProvider);
            if (waitMs) {
                await new Promise(resolve => setTimeout(resolve, Math.min(waitMs, 5000)));
            }

            try {
                console.log(`🤖 Using requested: ${preferredProvider.name}`);
                let response;
                if (preferredProvider.type === 'github') {
                    response = await callGitHubModels(messages, options);
                } else {
                    response = await callOllama(preferredProvider.model, messages, options);
                }

                recordSuccess(preferredProvider.id);

                return {
                    success: true,
                    content: response,
                    provider: preferredProvider.name,
                    providerId: preferredProvider.id
                };
            } catch (error) {
                if (error.type !== 'rate_limit' && error.status !== 429) {
                    // If non-rate-limit error with preferred model, still try rotation
                    console.warn(`⚠️ Preferred model failed, falling back to rotation: ${error.message}`);
                } else {
                    markRateLimited(preferredProvider.id);
                    console.warn(`⚠️ Preferred model rate limited, falling back to rotation`);
                }
            }
        }
    }

    // Fallback to auto-rotation
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        const { provider, waitMs } = getNextAvailableProvider();

        // If we need to wait, do so
        if (waitMs) {
            await new Promise(resolve => setTimeout(resolve, Math.min(waitMs, 5000)));
        }

        try {
            console.log(`🤖 Using: ${provider.name} (Priority: ${provider.priority})`);

            let response;
            if (provider.type === 'github') {
                response = await callGitHubModels(messages, options);
            } else {
                response = await callOllama(provider.model, messages, options);
            }

            recordSuccess(provider.id);

            return {
                success: true,
                content: response,
                provider: provider.name,
                providerId: provider.id
            };

        } catch (error) {
            if (error.type === 'rate_limit' || error.status === 429) {
                markRateLimited(provider.id);
                lastError = error;
                continue; // Try next provider
            }

            // Non-rate-limit error
            recordFailure(provider.id);
            console.error(`❌ Error with ${provider.name}:`, error.message);

            // Try next provider for transient errors
            currentProviderIndex = (currentProviderIndex + 1) % LLM_PROVIDERS.length;
            lastError = error;
        }
    }

    // All providers failed
    throw new Error(`All LLM providers failed. Last error: ${lastError?.message}`);
}

/**
 * Get wait time for a specific provider
 */
function getProviderWaitTime(provider) {
    const now = Date.now();
    if (provider.rateLimitedUntil && provider.rateLimitedUntil > now) {
        return provider.rateLimitedUntil - now;
    }
    return 0;
}

/**
 * Get current rotation status
 */
function getRotationStatus() {
    const now = Date.now();
    return {
        currentProvider: LLM_PROVIDERS[currentProviderIndex].name,
        currentProviderId: LLM_PROVIDERS[currentProviderIndex].id,
        stats: { ...stats },
        providers: LLM_PROVIDERS.map(p => ({
            id: p.id,
            name: p.name,
            priority: p.priority,
            isRateLimited: isRateLimited(p),
            requestCount: p.requestCount,
            rateLimit: p.rateLimit.requests,
            cooldownRemaining: p.rateLimitedUntil ? Math.max(0, p.rateLimitedUntil - now) : 0
        }))
    };
}

/**
 * Reset all rate limits (for testing/admin)
 */
function resetAllLimits() {
    LLM_PROVIDERS.forEach(p => {
        p.rateLimitedUntil = null;
        p.requestCount = 0;
        p.windowStart = null;
    });
    currentProviderIndex = 0;
    console.log('🔄 All LLM rate limits reset');
}

module.exports = {
    sendWithRotation,
    getRotationStatus,
    resetAllLimits,
    markRateLimited,
    LLM_PROVIDERS,
    stats
};
