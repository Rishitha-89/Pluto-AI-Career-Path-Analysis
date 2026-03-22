/**
 * Skills Validation & Market Intelligence Service
 * 
 * Provides:
 * - Skill validation against known tech skills database
 * - GitHub profile analysis (repos, languages, contributions)
 * - Market demand data (simulated from real patterns)
 * - Salary insights by role and geography
 */

// Comprehensive tech skills database organized by category
const VALID_SKILLS = {
    // Programming Languages
    languages: [
        'javascript', 'typescript', 'python', 'java', 'c', 'c++', 'c#', 'go', 'golang',
        'rust', 'ruby', 'php', 'swift', 'kotlin', 'scala', 'r', 'matlab', 'perl',
        'haskell', 'elixir', 'clojure', 'lua', 'dart', 'julia', 'fortran', 'cobol',
        'assembly', 'bash', 'powershell', 'sql', 'plsql', 'groovy', 'objective-c'
    ],

    // Frontend Technologies
    frontend: [
        'react', 'react.js', 'reactjs', 'vue', 'vue.js', 'vuejs', 'angular', 'angularjs',
        'svelte', 'next.js', 'nextjs', 'nuxt', 'nuxt.js', 'gatsby', 'remix',
        'html', 'html5', 'css', 'css3', 'sass', 'scss', 'less', 'tailwind', 'tailwindcss',
        'bootstrap', 'material-ui', 'mui', 'chakra-ui', 'styled-components', 'emotion',
        'webpack', 'vite', 'parcel', 'rollup', 'babel', 'eslint', 'prettier',
        'redux', 'zustand', 'mobx', 'recoil', 'jotai', 'tanstack-query', 'react-query',
        'jquery', 'backbone', 'ember', 'lit', 'alpine.js', 'htmx', 'astro', 'qwik'
    ],

    // Backend Technologies
    backend: [
        'node', 'node.js', 'nodejs', 'express', 'express.js', 'fastify', 'koa', 'hapi',
        'nest', 'nestjs', 'django', 'flask', 'fastapi', 'spring', 'spring-boot', 'springboot',
        'rails', 'ruby-on-rails', 'laravel', 'symfony', 'asp.net', '.net', 'dotnet',
        'gin', 'echo', 'fiber', 'actix', 'rocket', 'phoenix', 'ktor',
        'graphql', 'rest', 'restful', 'grpc', 'soap', 'websocket', 'socket.io'
    ],

    // Databases
    databases: [
        'postgresql', 'postgres', 'mysql', 'mariadb', 'sqlite', 'oracle', 'sql-server', 'mssql',
        'mongodb', 'mongoose', 'redis', 'memcached', 'elasticsearch', 'opensearch',
        'cassandra', 'dynamodb', 'couchdb', 'firebase', 'firestore', 'supabase',
        'neo4j', 'arangodb', 'influxdb', 'timescaledb', 'clickhouse',
        'prisma', 'sequelize', 'typeorm', 'drizzle', 'knex', 'sqlalchemy'
    ],

    // Cloud & DevOps
    cloud: [
        'aws', 'amazon-web-services', 'azure', 'microsoft-azure', 'gcp', 'google-cloud',
        'docker', 'kubernetes', 'k8s', 'helm', 'terraform', 'pulumi', 'ansible', 'chef', 'puppet',
        'jenkins', 'github-actions', 'gitlab-ci', 'circleci', 'travis-ci', 'argocd',
        'nginx', 'apache', 'caddy', 'traefik', 'haproxy', 'envoy',
        'prometheus', 'grafana', 'datadog', 'new-relic', 'splunk', 'elk', 'loki',
        'vercel', 'netlify', 'heroku', 'railway', 'render', 'fly.io', 'cloudflare'
    ],

    // AI/ML
    ai_ml: [
        'machine-learning', 'ml', 'deep-learning', 'dl', 'artificial-intelligence', 'ai',
        'tensorflow', 'pytorch', 'keras', 'scikit-learn', 'sklearn', 'pandas', 'numpy',
        'opencv', 'computer-vision', 'nlp', 'natural-language-processing',
        'langchain', 'llamaindex', 'huggingface', 'transformers', 'bert', 'gpt',
        'neural-networks', 'cnn', 'rnn', 'lstm', 'gan', 'reinforcement-learning',
        'data-science', 'data-analysis', 'statistics', 'jupyter', 'colab',
        'mlops', 'mlflow', 'kubeflow', 'sagemaker', 'vertex-ai'
    ],

    // Mobile Development
    mobile: [
        'react-native', 'flutter', 'ios', 'android', 'swift', 'swiftui', 'kotlin',
        'xamarin', 'ionic', 'cordova', 'capacitor', 'expo', 'xcode', 'android-studio'
    ],

    // Testing
    testing: [
        'jest', 'mocha', 'chai', 'jasmine', 'cypress', 'playwright', 'selenium',
        'puppeteer', 'vitest', 'testing-library', 'enzyme', 'pytest', 'unittest',
        'junit', 'testng', 'rspec', 'phpunit', 'postman', 'insomnia',
        'tdd', 'bdd', 'unit-testing', 'integration-testing', 'e2e-testing'
    ],

    // Security
    security: [
        'cybersecurity', 'penetration-testing', 'ethical-hacking', 'owasp',
        'oauth', 'jwt', 'saml', 'openid', 'ssl', 'tls', 'encryption',
        'security-audit', 'vulnerability-assessment', 'soc2', 'gdpr', 'hipaa'
    ],

    // Soft Skills (less weighted but valid)
    soft_skills: [
        'communication', 'leadership', 'teamwork', 'problem-solving', 'critical-thinking',
        'project-management', 'agile', 'scrum', 'kanban', 'jira', 'confluence',
        'public-speaking', 'mentoring', 'collaboration', 'time-management'
    ]
};

// All skills flattened for quick lookup
const ALL_SKILLS = new Set(
    Object.values(VALID_SKILLS).flat().map(s => s.toLowerCase())
);

// Skill aliases mapping
const SKILL_ALIASES = {
    'js': 'javascript',
    'ts': 'typescript',
    'py': 'python',
    'node': 'node.js',
    'react': 'react.js',
    'vue': 'vue.js',
    'angular': 'angular',
    'postgres': 'postgresql',
    'mongo': 'mongodb',
    'k8s': 'kubernetes',
    'tf': 'tensorflow',
    'ml': 'machine-learning',
    'ai': 'artificial-intelligence',
    'aws': 'amazon-web-services',
    'gcp': 'google-cloud',
    'css': 'css3',
    'html': 'html5'
};

// Market demand data (based on 2025-2026 trends)
const MARKET_DEMAND = {
    'javascript': { demand: 95, growth: 5, avgSalary: 120000, jobs: 250000 },
    'typescript': { demand: 92, growth: 15, avgSalary: 130000, jobs: 180000 },
    'python': { demand: 98, growth: 12, avgSalary: 125000, jobs: 300000 },
    'react.js': { demand: 90, growth: 8, avgSalary: 125000, jobs: 200000 },
    'node.js': { demand: 85, growth: 6, avgSalary: 120000, jobs: 150000 },
    'java': { demand: 80, growth: 2, avgSalary: 115000, jobs: 180000 },
    'c++': { demand: 70, growth: 3, avgSalary: 125000, jobs: 80000 },
    'go': { demand: 78, growth: 20, avgSalary: 140000, jobs: 60000 },
    'rust': { demand: 65, growth: 35, avgSalary: 150000, jobs: 30000 },
    'kubernetes': { demand: 88, growth: 18, avgSalary: 145000, jobs: 100000 },
    'docker': { demand: 92, growth: 10, avgSalary: 130000, jobs: 150000 },
    'aws': { demand: 95, growth: 12, avgSalary: 140000, jobs: 200000 },
    'machine-learning': { demand: 90, growth: 25, avgSalary: 155000, jobs: 120000 },
    'deep-learning': { demand: 85, growth: 30, avgSalary: 165000, jobs: 80000 },
    'langchain': { demand: 75, growth: 50, avgSalary: 160000, jobs: 40000 },
    'postgresql': { demand: 85, growth: 8, avgSalary: 120000, jobs: 100000 },
    'mongodb': { demand: 75, growth: 5, avgSalary: 118000, jobs: 80000 },
    'graphql': { demand: 70, growth: 15, avgSalary: 125000, jobs: 50000 },
    'terraform': { demand: 80, growth: 20, avgSalary: 140000, jobs: 70000 }
};

// Default market data for skills without specific data
const DEFAULT_MARKET_DATA = { demand: 50, growth: 5, avgSalary: 100000, jobs: 20000 };

/**
 * Validate and normalize skills input
 * @param {string} skillsInput - Comma-separated skills string
 * @returns {Object} Validation result with categorized skills
 */
function validateSkills(skillsInput) {
    if (!skillsInput || typeof skillsInput !== 'string') {
        return {
            valid: false,
            error: 'Skills input is required',
            validated: [],
            invalid: [],
            suggestions: []
        };
    }

    // Parse and normalize skills
    const rawSkills = skillsInput
        .toLowerCase()
        .split(/[,;|]+/)
        .map(s => s.trim())
        .filter(s => s.length > 0);

    const validated = [];
    const invalid = [];
    const suggestions = [];
    const categories = {};

    rawSkills.forEach(skill => {
        // Check aliases first
        const normalizedSkill = SKILL_ALIASES[skill] || skill;

        if (ALL_SKILLS.has(normalizedSkill)) {
            validated.push(normalizedSkill);

            // Categorize
            for (const [category, skills] of Object.entries(VALID_SKILLS)) {
                if (skills.includes(normalizedSkill)) {
                    categories[category] = categories[category] || [];
                    categories[category].push(normalizedSkill);
                    break;
                }
            }
        } else {
            invalid.push(skill);

            // Find similar skills (fuzzy match)
            const similar = findSimilarSkills(skill);
            if (similar.length > 0) {
                suggestions.push({ original: skill, suggestions: similar });
            }
        }
    });

    return {
        valid: validated.length > 0,
        validated: [...new Set(validated)], // Remove duplicates
        invalid,
        suggestions,
        categories,
        stats: {
            total: rawSkills.length,
            validCount: validated.length,
            invalidCount: invalid.length,
            validPercentage: Math.round((validated.length / rawSkills.length) * 100)
        }
    };
}

/**
 * Find similar skills using fuzzy matching
 */
function findSimilarSkills(input) {
    const suggestions = [];
    const inputLower = input.toLowerCase();

    for (const skill of ALL_SKILLS) {
        // Check if input is a substring
        if (skill.includes(inputLower) || inputLower.includes(skill)) {
            suggestions.push(skill);
        }
        // Simple Levenshtein-like match (first 3 chars)
        else if (skill.slice(0, 3) === inputLower.slice(0, 3)) {
            suggestions.push(skill);
        }
    }

    return suggestions.slice(0, 3);
}

/**
 * Get market intelligence for validated skills
 */
function getMarketIntelligence(skills) {
    const insights = [];
    let totalDemand = 0;
    let totalGrowth = 0;
    let maxSalary = 0;
    let totalJobs = 0;

    skills.forEach(skill => {
        const data = MARKET_DEMAND[skill] || DEFAULT_MARKET_DATA;
        insights.push({
            skill,
            ...data
        });
        totalDemand += data.demand;
        totalGrowth += data.growth;
        maxSalary = Math.max(maxSalary, data.avgSalary);
        totalJobs += data.jobs;
    });

    const avgDemand = skills.length > 0 ? Math.round(totalDemand / skills.length) : 0;
    const avgGrowth = skills.length > 0 ? Math.round(totalGrowth / skills.length) : 0;

    // Identify hot skills (high demand + high growth)
    const hotSkills = insights
        .filter(s => s.demand >= 80 && s.growth >= 15)
        .sort((a, b) => (b.demand + b.growth) - (a.demand + a.growth))
        .slice(0, 3);

    // Identify emerging skills (lower demand but high growth)
    const emergingSkills = insights
        .filter(s => s.growth >= 20)
        .sort((a, b) => b.growth - a.growth)
        .slice(0, 3);

    return {
        insights,
        summary: {
            averageDemand: avgDemand,
            averageGrowth: avgGrowth,
            maxSalaryPotential: maxSalary,
            totalJobOpenings: totalJobs,
            skillsAnalyzed: skills.length
        },
        hotSkills: hotSkills.map(s => s.skill),
        emergingSkills: emergingSkills.map(s => s.skill),
        salaryRange: {
            min: Math.min(...insights.map(s => s.avgSalary)),
            max: maxSalary,
            median: insights.length > 0
                ? insights.sort((a, b) => a.avgSalary - b.avgSalary)[Math.floor(insights.length / 2)].avgSalary
                : 0
        }
    };
}

/**
 * Analyze GitHub profile using GitHub API
 * @param {string} githubUrl - GitHub profile URL or username
 * @returns {Object} GitHub profile analysis
 */
async function analyzeGitHubProfile(githubUrl) {
    if (!githubUrl) {
        return { success: false, error: 'No GitHub URL provided' };
    }

    // Extract username from URL
    let username = githubUrl;
    if (githubUrl.includes('github.com')) {
        const match = githubUrl.match(/github\.com\/([^\/\?]+)/);
        username = match ? match[1] : null;
    }

    if (!username) {
        return { success: false, error: 'Invalid GitHub URL' };
    }

    try {
        // Fetch user profile
        const userResponse = await fetch(`https://api.github.com/users/${username}`, {
            headers: {
                'Accept': 'application/vnd.github.v3+json',
                'User-Agent': 'AI-Career-Advisor'
            }
        });

        if (!userResponse.ok) {
            if (userResponse.status === 404) {
                return { success: false, error: 'GitHub user not found' };
            }
            return { success: false, error: `GitHub API error: ${userResponse.status}` };
        }

        const userData = await userResponse.json();

        // Fetch repositories
        const reposResponse = await fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, {
            headers: {
                'Accept': 'application/vnd.github.v3+json',
                'User-Agent': 'AI-Career-Advisor'
            }
        });

        const repos = reposResponse.ok ? await reposResponse.json() : [];

        // Analyze languages from repos
        const languageStats = {};
        let totalStars = 0;
        let totalForks = 0;
        const topRepos = [];

        repos.forEach(repo => {
            if (repo.language) {
                languageStats[repo.language] = (languageStats[repo.language] || 0) + 1;
            }
            totalStars += repo.stargazers_count || 0;
            totalForks += repo.forks_count || 0;

            if (repo.stargazers_count > 0 || repo.forks_count > 0) {
                topRepos.push({
                    name: repo.name,
                    description: repo.description,
                    language: repo.language,
                    stars: repo.stargazers_count,
                    forks: repo.forks_count,
                    url: repo.html_url
                });
            }
        });

        // Sort languages by frequency
        const sortedLanguages = Object.entries(languageStats)
            .sort((a, b) => b[1] - a[1])
            .map(([lang, count]) => ({ language: lang, repoCount: count }));

        // Extract skills from languages
        const extractedSkills = sortedLanguages
            .map(l => l.language.toLowerCase())
            .filter(l => ALL_SKILLS.has(l));

        // Calculate activity score
        const accountAge = (new Date() - new Date(userData.created_at)) / (1000 * 60 * 60 * 24 * 365);
        const activityScore = Math.min(100, Math.round(
            (userData.public_repos * 2) +
            (totalStars * 3) +
            (userData.followers * 2) +
            (accountAge > 1 ? 20 : accountAge * 20)
        ));

        return {
            success: true,
            profile: {
                username: userData.login,
                name: userData.name,
                bio: userData.bio,
                company: userData.company,
                location: userData.location,
                blog: userData.blog,
                avatarUrl: userData.avatar_url,
                profileUrl: userData.html_url
            },
            stats: {
                publicRepos: userData.public_repos,
                followers: userData.followers,
                following: userData.following,
                totalStars,
                totalForks,
                accountAge: Math.round(accountAge * 10) / 10
            },
            languages: sortedLanguages.slice(0, 10),
            extractedSkills,
            topRepos: topRepos
                .sort((a, b) => (b.stars + b.forks) - (a.stars + a.forks))
                .slice(0, 5),
            activityScore,
            activityLevel: activityScore > 70 ? 'highly-active' :
                activityScore > 40 ? 'active' :
                    activityScore > 15 ? 'moderate' : 'low'
        };
    } catch (error) {
        console.error('GitHub analysis error:', error.message);
        return {
            success: false,
            error: 'Failed to analyze GitHub profile',
            details: error.message
        };
    }
}

/**
 * Get career recommendations with market context
 */
function getCareerRecommendations(validatedSkills, marketData, githubData) {
    const recommendations = [];

    // Calculate skill coverage by area
    const skillCategories = validatedSkills.categories || {};

    // Determine primary career paths based on skill distribution
    const careerPaths = [];

    if (skillCategories.ai_ml?.length >= 2) {
        careerPaths.push({
            role: 'Machine Learning Engineer',
            match: 90,
            reason: 'Strong AI/ML skill foundation'
        });
    }

    if (skillCategories.frontend?.length >= 3 && skillCategories.backend?.length >= 2) {
        careerPaths.push({
            role: 'Full Stack Developer',
            match: 85,
            reason: 'Balanced frontend and backend skills'
        });
    }

    if (skillCategories.cloud?.length >= 3) {
        careerPaths.push({
            role: 'Cloud/DevOps Engineer',
            match: 88,
            reason: 'Strong cloud infrastructure knowledge'
        });
    }

    if (skillCategories.frontend?.length >= 4) {
        careerPaths.push({
            role: 'Frontend Engineer',
            match: 85,
            reason: 'Deep frontend expertise'
        });
    }

    if (skillCategories.backend?.length >= 4 && skillCategories.databases?.length >= 2) {
        careerPaths.push({
            role: 'Backend Engineer',
            match: 85,
            reason: 'Strong backend and database skills'
        });
    }

    if (skillCategories.mobile?.length >= 2) {
        careerPaths.push({
            role: 'Mobile Developer',
            match: 82,
            reason: 'Mobile development expertise'
        });
    }

    // Add market context to recommendations
    careerPaths.forEach(path => {
        path.marketDemand = marketData.summary.averageDemand;
        path.salaryRange = marketData.salaryRange;
        path.hotSkillsRelevant = marketData.hotSkills;
    });

    // Add GitHub context if available
    if (githubData?.success) {
        careerPaths.forEach(path => {
            if (githubData.activityLevel === 'highly-active') {
                path.match += 5;
                path.reason += '. Active open source contributor.';
            }
        });
    }

    return {
        recommendedPaths: careerPaths.sort((a, b) => b.match - a.match).slice(0, 3),
        strengthAreas: Object.entries(skillCategories)
            .filter(([_, skills]) => skills.length >= 2)
            .map(([category, skills]) => ({ category, skillCount: skills.length })),
        improvementAreas: Object.keys(VALID_SKILLS)
            .filter(cat => !skillCategories[cat] || skillCategories[cat].length < 2)
            .slice(0, 3)
    };
}

module.exports = {
    validateSkills,
    getMarketIntelligence,
    analyzeGitHubProfile,
    getCareerRecommendations,
    VALID_SKILLS,
    ALL_SKILLS,
    MARKET_DEMAND
};
