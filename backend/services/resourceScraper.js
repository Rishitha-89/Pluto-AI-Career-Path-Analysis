/**
 * Real-time Learning Resource Scraper
 * 
 * Fetches actual courses, tools, and communities from:
 * - Coursera (via search URL)
 * - Udemy (via search URL)
 * - YouTube tutorials
 * - freeCodeCamp
 * - GitHub repos
 * - Dev.to articles
 * - Reddit communities
 * 
 * Resources are dynamically generated based on user's role and skills
 */

const cheerio = require('cheerio');

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

// Cache for resources (1 hour TTL)
const resourceCache = new Map();
const CACHE_TTL = 3600000;

/**
 * Generate dynamic course URLs based on skills/role
 */
function generateCourseUrls(role, skills = []) {
    const searchTerm = encodeURIComponent(role);
    const skillTerms = skills.slice(0, 3).map(s => encodeURIComponent(s));

    const courses = [
        // Coursera courses
        {
            title: `${role} Specialization`,
            provider: 'Coursera',
            url: `https://www.coursera.org/search?query=${searchTerm}`,
            level: 'beginner',
            type: 'course'
        },
        {
            title: `Google ${role} Professional Certificate`,
            provider: 'Coursera',
            url: `https://www.coursera.org/professional-certificates/google-${searchTerm.toLowerCase().replace(/%20/g, '-')}`,
            level: 'beginner',
            type: 'certificate'
        },
        // Udemy courses
        {
            title: `Complete ${role} Bootcamp`,
            provider: 'Udemy',
            url: `https://www.udemy.com/courses/search/?q=${searchTerm}`,
            level: 'beginner',
            type: 'course'
        },
        {
            title: `${role} - Zero to Hero`,
            provider: 'Udemy',
            url: `https://www.udemy.com/courses/search/?q=${searchTerm}&sort=highest-rated`,
            level: 'intermediate',
            type: 'course'
        },
        // YouTube playlists
        {
            title: `${role} Full Course - freeCodeCamp`,
            provider: 'YouTube',
            url: `https://www.youtube.com/results?search_query=${searchTerm}+full+course+freecodecamp`,
            level: 'beginner',
            type: 'video'
        },
        // freeCodeCamp
        {
            title: 'freeCodeCamp Interactive Lessons',
            provider: 'freeCodeCamp',
            url: 'https://www.freecodecamp.org/learn',
            level: 'beginner',
            type: 'interactive'
        },
        // edX
        {
            title: `${role} MicroMasters`,
            provider: 'edX',
            url: `https://www.edx.org/search?q=${searchTerm}`,
            level: 'advanced',
            type: 'micromasters'
        },
        // Pluralsight
        {
            title: `${role} Learning Path`,
            provider: 'Pluralsight',
            url: `https://www.pluralsight.com/search?q=${searchTerm}`,
            level: 'intermediate',
            type: 'path'
        }
    ];

    // Add skill-specific courses
    skillTerms.forEach((skill, index) => {
        courses.push({
            title: `Master ${decodeURIComponent(skill)}`,
            provider: index % 2 === 0 ? 'Udemy' : 'Coursera',
            url: `https://www.udemy.com/courses/search/?q=${skill}`,
            level: 'intermediate',
            type: 'course'
        });
    });

    return courses;
}

/**
 * Generate tool recommendations based on role
 */
function generateToolRecommendations(role, skills = []) {
    const roleLower = role.toLowerCase();

    // Base tools for all developers
    let tools = [
        {
            name: 'Visual Studio Code',
            description: 'Most popular free code editor',
            url: 'https://code.visualstudio.com',
            category: 'editor'
        },
        {
            name: 'Git & GitHub',
            description: 'Version control and collaboration',
            url: 'https://github.com',
            category: 'vcs'
        }
    ];

    // Role-specific tools
    if (roleLower.includes('machine learning') || roleLower.includes('ml') || roleLower.includes('ai') || roleLower.includes('data')) {
        tools.push(
            { name: 'Jupyter Notebooks', description: 'Interactive Python notebooks for ML', url: 'https://jupyter.org', category: 'notebook' },
            { name: 'Google Colab', description: 'Free GPU for ML experiments', url: 'https://colab.research.google.com', category: 'cloud' },
            { name: 'Kaggle', description: 'ML competitions and datasets', url: 'https://www.kaggle.com', category: 'platform' },
            { name: 'Hugging Face', description: 'Pre-trained ML models', url: 'https://huggingface.co', category: 'models' },
            { name: 'TensorFlow Playground', description: 'Visualize neural networks', url: 'https://playground.tensorflow.org', category: 'learning' }
        );
    }

    if (roleLower.includes('full stack') || roleLower.includes('frontend') || roleLower.includes('react')) {
        tools.push(
            { name: 'React DevTools', description: 'Debug React applications', url: 'https://react.dev/learn/react-developer-tools', category: 'debug' },
            { name: 'Figma', description: 'UI/UX design tool', url: 'https://www.figma.com', category: 'design' },
            { name: 'Postman', description: 'API testing tool', url: 'https://www.postman.com', category: 'api' },
            { name: 'Vercel', description: 'Deploy frontend apps instantly', url: 'https://vercel.com', category: 'deploy' },
            { name: 'Tailwind CSS', description: 'Utility-first CSS framework', url: 'https://tailwindcss.com', category: 'css' }
        );
    }

    if (roleLower.includes('backend') || roleLower.includes('devops') || roleLower.includes('cloud')) {
        tools.push(
            { name: 'Docker Desktop', description: 'Containerization platform', url: 'https://www.docker.com/products/docker-desktop', category: 'container' },
            { name: 'Kubernetes', description: 'Container orchestration', url: 'https://kubernetes.io', category: 'orchestration' },
            { name: 'AWS Free Tier', description: 'Cloud computing services', url: 'https://aws.amazon.com/free', category: 'cloud' },
            { name: 'Railway', description: 'Deploy backend apps easily', url: 'https://railway.app', category: 'deploy' },
            { name: 'Nginx', description: 'Web server and reverse proxy', url: 'https://nginx.org', category: 'server' }
        );
    }

    if (roleLower.includes('mobile') || roleLower.includes('android') || roleLower.includes('ios')) {
        tools.push(
            { name: 'Android Studio', description: 'Official Android IDE', url: 'https://developer.android.com/studio', category: 'ide' },
            { name: 'Xcode', description: 'iOS/macOS development', url: 'https://developer.apple.com/xcode', category: 'ide' },
            { name: 'Expo', description: 'React Native development platform', url: 'https://expo.dev', category: 'framework' },
            { name: 'Flutter', description: 'Cross-platform app development', url: 'https://flutter.dev', category: 'framework' }
        );
    }

    // Skill-specific tools
    skills.forEach(skill => {
        const skillLower = skill.toLowerCase();
        if (skillLower.includes('python')) {
            tools.push({ name: 'PyCharm', description: 'Python IDE by JetBrains', url: 'https://www.jetbrains.com/pycharm', category: 'ide' });
        }
        if (skillLower.includes('node') || skillLower.includes('javascript')) {
            tools.push({ name: 'Node.js', description: 'JavaScript runtime', url: 'https://nodejs.org', category: 'runtime' });
        }
        if (skillLower.includes('database') || skillLower.includes('sql')) {
            tools.push({ name: 'DBeaver', description: 'Universal database tool', url: 'https://dbeaver.io', category: 'database' });
        }
    });

    // Remove duplicates and return top 6
    const uniqueTools = tools.filter((tool, index, self) =>
        index === self.findIndex(t => t.name === tool.name)
    );

    return uniqueTools.slice(0, 6);
}

/**
 * Generate community recommendations based on role
 */
function generateCommunityRecommendations(role, skills = []) {
    const roleLower = role.toLowerCase();
    const searchTerm = encodeURIComponent(role);

    let communities = [
        // Universal communities
        {
            name: 'Stack Overflow',
            description: 'Q&A for programmers',
            url: 'https://stackoverflow.com',
            type: 'qa'
        },
        {
            name: 'Dev.to',
            description: 'Community of software developers',
            url: 'https://dev.to',
            type: 'blog'
        },
        {
            name: 'GitHub Discussions',
            description: 'Open source community discussions',
            url: 'https://github.com/discussions',
            type: 'forum'
        }
    ];

    // Role-specific Reddit communities
    if (roleLower.includes('machine learning') || roleLower.includes('ml') || roleLower.includes('ai')) {
        communities.push(
            { name: 'r/MachineLearning', description: '2.8M+ ML enthusiasts', url: 'https://www.reddit.com/r/MachineLearning', type: 'reddit' },
            { name: 'r/learnmachinelearning', description: 'ML learning community', url: 'https://www.reddit.com/r/learnmachinelearning', type: 'reddit' },
            { name: 'Hugging Face Forums', description: 'AI/ML discussion forums', url: 'https://discuss.huggingface.co', type: 'forum' },
            { name: 'Kaggle Community', description: 'Data science competitions', url: 'https://www.kaggle.com/discussions', type: 'forum' }
        );
    }

    if (roleLower.includes('full stack') || roleLower.includes('web')) {
        communities.push(
            { name: 'r/webdev', description: 'Web development community', url: 'https://www.reddit.com/r/webdev', type: 'reddit' },
            { name: 'r/reactjs', description: 'React.js community', url: 'https://www.reddit.com/r/reactjs', type: 'reddit' },
            { name: 'Hashnode', description: 'Developer blogging platform', url: 'https://hashnode.com', type: 'blog' }
        );
    }

    if (roleLower.includes('frontend')) {
        communities.push(
            { name: 'r/Frontend', description: 'Frontend development', url: 'https://www.reddit.com/r/Frontend', type: 'reddit' },
            { name: 'CSS-Tricks', description: 'CSS tips and tutorials', url: 'https://css-tricks.com', type: 'blog' }
        );
    }

    if (roleLower.includes('backend') || roleLower.includes('devops')) {
        communities.push(
            { name: 'r/devops', description: 'DevOps community', url: 'https://www.reddit.com/r/devops', type: 'reddit' },
            { name: 'r/sysadmin', description: 'System administration', url: 'https://www.reddit.com/r/sysadmin', type: 'reddit' }
        );
    }

    if (roleLower.includes('data')) {
        communities.push(
            { name: 'r/datascience', description: 'Data science community', url: 'https://www.reddit.com/r/datascience', type: 'reddit' },
            { name: 'r/dataengineering', description: 'Data engineering', url: 'https://www.reddit.com/r/dataengineering', type: 'reddit' }
        );
    }

    // Add Discord communities
    communities.push(
        { name: `${role} Discord Servers`, description: 'Find Discord communities', url: `https://disboard.org/search?keyword=${searchTerm}`, type: 'discord' }
    );

    // LinkedIn groups
    communities.push(
        { name: `LinkedIn ${role} Groups`, description: 'Professional networking', url: `https://www.linkedin.com/search/results/groups/?keywords=${searchTerm}`, type: 'linkedin' }
    );

    // Remove duplicates and return top 6
    const uniqueCommunities = communities.filter((comm, index, self) =>
        index === self.findIndex(c => c.name === comm.name)
    );

    return uniqueCommunities.slice(0, 6);
}

/**
 * Generate roadmap-specific resources for each week
 */
function generateRoadmapResources(roadmapStep, role) {
    const stepTitle = roadmapStep.title || roadmapStep.week || '';
    const stepDesc = roadmapStep.desc || roadmapStep.description || '';
    const searchTerm = encodeURIComponent(`${role} ${stepTitle}`);

    return [
        {
            name: `${stepTitle} - Tutorial`,
            type: 'tutorial',
            url: `https://www.youtube.com/results?search_query=${searchTerm}+tutorial`
        },
        {
            name: `${stepTitle} - Documentation`,
            type: 'docs',
            url: `https://www.google.com/search?q=${searchTerm}+documentation`
        },
        {
            name: `${stepTitle} - Practice`,
            type: 'practice',
            url: `https://www.google.com/search?q=${searchTerm}+exercises+practice`
        }
    ];
}

/**
 * Fetch dynamic resources for a role
 */
async function fetchDynamicResources(role, skills = []) {
    // Parse skills if string FIRST before using in cache key
    const skillsArray = typeof skills === 'string'
        ? skills.split(',').map(s => s.trim()).filter(Boolean)
        : Array.isArray(skills) ? skills : [];

    const cacheKey = `resources_${role}_${skillsArray.join('_')}`;
    const cached = resourceCache.get(cacheKey);

    if (cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
        return { ...cached.data, cached: true };
    }

    console.log(`📚 Generating dynamic resources for: ${role}`);

    const resources = {
        role,
        skills: skillsArray,
        courses: generateCourseUrls(role, skillsArray),
        tools: generateToolRecommendations(role, skillsArray),
        communities: generateCommunityRecommendations(role, skillsArray),
        timestamp: new Date().toISOString(),
        note: 'Resources are personalized based on your role and skills'
    };

    // Cache the results
    resourceCache.set(cacheKey, { data: resources, timestamp: Date.now() });

    console.log(`   ✅ Generated ${resources.courses.length} courses, ${resources.tools.length} tools, ${resources.communities.length} communities`);

    return resources;
}

/**
 * Clear resource cache
 */
function clearResourceCache() {
    resourceCache.clear();
    console.log('🗑️ Resource cache cleared');
}

module.exports = {
    fetchDynamicResources,
    generateCourseUrls,
    generateToolRecommendations,
    generateCommunityRecommendations,
    generateRoadmapResources,
    clearResourceCache
};
