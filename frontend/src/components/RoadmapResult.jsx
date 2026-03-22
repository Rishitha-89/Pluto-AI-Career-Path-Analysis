import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { careerAPI, authAPI } from '../services/api';
import AILearningModal from './AILearningModal';
import LearningPage from './LearningPage';

// ============================================
// CONSTANTS & UTILITIES
// ============================================

const SALARY_DATA = {
    'ai': { min: 110, max: 180, growth: '+25%' },
    'ml': { min: 105, max: 170, growth: '+22%' },
    'data scientist': { min: 95, max: 155, growth: '+20%' },
    'full stack': { min: 85, max: 145, growth: '+15%' },
    'frontend': { min: 75, max: 130, growth: '+12%' },
    'backend': { min: 80, max: 140, growth: '+14%' },
    'cloud': { min: 100, max: 165, growth: '+18%' },
    'devops': { min: 95, max: 155, growth: '+16%' },
    'security': { min: 90, max: 150, growth: '+28%' },
    'mobile': { min: 85, max: 145, growth: '+10%' },
    'default': { min: 80, max: 140, growth: '+12%' }
};

const PROJECT_IDEAS = {
    'ai': [
        { 
            title: 'Production RAG Chatbot', 
            difficulty: 'Intermediate', 
            desc: 'Build a Retrieval-Augmented Generation chatbot with vector DB, citations, and conversation memory', 
            duration: '2-3 weeks',
            interviewValue: 'Demonstrates LLM integration, vector databases, and production-ready AI systems',
            techStack: ['LangChain/LlamaIndex', 'Pinecone/Weaviate', 'OpenAI/Claude API', 'FastAPI', 'Redis'],
            keyFeatures: ['Document ingestion pipeline', 'Semantic search with embeddings', 'Source citation', 'Conversation history', 'Rate limiting & caching'],
            githubTopics: ['rag', 'langchain', 'vector-database', 'llm'],
            interviewQuestions: ['How do you handle hallucinations?', 'Explain chunking strategies', 'How would you evaluate RAG quality?']
        },
        { 
            title: 'Real-time Object Detection API', 
            difficulty: 'Advanced', 
            desc: 'Deploy a YOLO/DETR model with streaming inference, model versioning, and A/B testing', 
            duration: '3-4 weeks',
            interviewValue: 'Shows ML deployment skills, model serving, and production infrastructure',
            techStack: ['PyTorch', 'ONNX Runtime', 'TensorRT', 'FastAPI', 'Docker', 'Redis'],
            keyFeatures: ['Model optimization (quantization)', 'Batch inference', 'Model registry', 'Performance monitoring', 'GPU utilization'],
            githubTopics: ['computer-vision', 'object-detection', 'mlops', 'model-serving'],
            interviewQuestions: ['How do you optimize inference latency?', 'Explain model quantization tradeoffs', 'How would you handle model drift?']
        },
        { 
            title: 'ML Feature Store', 
            difficulty: 'Advanced', 
            desc: 'Build a feature store with online/offline serving, feature versioning, and data lineage', 
            duration: '4-5 weeks',
            interviewValue: 'Critical for ML platform roles - shows understanding of ML infrastructure',
            techStack: ['Feast/Tecton', 'Apache Spark', 'Redis', 'PostgreSQL', 'Airflow'],
            keyFeatures: ['Feature registry', 'Point-in-time correctness', 'Online/offline sync', 'Feature monitoring', 'Data lineage tracking'],
            githubTopics: ['feature-store', 'mlops', 'data-engineering', 'ml-platform'],
            interviewQuestions: ['What is training-serving skew?', 'How do you handle feature freshness?', 'Explain point-in-time joins']
        },
        { 
            title: 'Fine-tuned Domain LLM', 
            difficulty: 'Intermediate', 
            desc: 'Fine-tune an open-source LLM on domain-specific data with LoRA and deploy it', 
            duration: '2-3 weeks',
            interviewValue: 'Highly relevant for AI/ML roles - shows practical LLM fine-tuning experience',
            techStack: ['Hugging Face', 'PEFT/LoRA', 'Weights & Biases', 'vLLM/TGI', 'Modal/RunPod'],
            keyFeatures: ['Data preparation pipeline', 'LoRA fine-tuning', 'Evaluation metrics', 'Model merging', 'Efficient serving'],
            githubTopics: ['llm-finetuning', 'lora', 'huggingface', 'nlp'],
            interviewQuestions: ['When would you fine-tune vs RAG?', 'Explain LoRA architecture', 'How do you evaluate fine-tuned models?']
        },
    ],
    'full stack': [
        { 
            title: 'Real-time Collaboration Platform', 
            difficulty: 'Advanced', 
            desc: 'Build a Notion/Figma-like collaborative editor with CRDTs, presence, and conflict resolution', 
            duration: '4-6 weeks',
            interviewValue: 'Top-tier project for senior roles - shows distributed systems understanding',
            techStack: ['React', 'Yjs/Automerge', 'WebSocket', 'Redis Pub/Sub', 'PostgreSQL'],
            keyFeatures: ['CRDT-based sync', 'Cursor presence', 'Offline support', 'Version history', 'Access control'],
            githubTopics: ['collaborative-editing', 'crdt', 'real-time', 'websocket'],
            interviewQuestions: ['How do CRDTs work?', 'How do you handle network partitions?', 'Explain operational transformation vs CRDTs']
        },
        { 
            title: 'Multi-tenant SaaS Boilerplate', 
            difficulty: 'Intermediate', 
            desc: 'Production-ready SaaS with team management, billing, RBAC, and audit logs', 
            duration: '3-4 weeks',
            interviewValue: 'Directly applicable to most companies - shows production engineering skills',
            techStack: ['Next.js', 'Prisma', 'Stripe', 'NextAuth', 'PostgreSQL', 'Redis'],
            keyFeatures: ['Multi-tenancy (schema/row level)', 'Subscription billing', 'Role-based access', 'Audit logging', 'Email workflows'],
            githubTopics: ['saas', 'multi-tenant', 'nextjs', 'stripe'],
            interviewQuestions: ['Schema vs row-level tenancy tradeoffs?', 'How do you handle billing edge cases?', 'Explain RBAC implementation']
        },
        { 
            title: 'Event-Driven Microservices', 
            difficulty: 'Advanced', 
            desc: 'Build microservices with event sourcing, saga pattern, and distributed tracing', 
            duration: '4-5 weeks',
            interviewValue: 'Essential for backend/platform roles at scale-ups and enterprises',
            techStack: ['Node.js/Go', 'Kafka/RabbitMQ', 'PostgreSQL', 'Redis', 'Jaeger', 'Docker'],
            keyFeatures: ['Event sourcing', 'Saga orchestration', 'Idempotency', 'Distributed tracing', 'Circuit breakers'],
            githubTopics: ['microservices', 'event-sourcing', 'distributed-systems', 'kafka'],
            interviewQuestions: ['Explain saga pattern', 'How do you handle distributed transactions?', 'What is eventual consistency?']
        },
        { 
            title: 'API Gateway with Rate Limiting', 
            difficulty: 'Intermediate', 
            desc: 'Build a production API gateway with auth, rate limiting, caching, and analytics', 
            duration: '2-3 weeks',
            interviewValue: 'Shows understanding of API design, security, and performance optimization',
            techStack: ['Node.js/Go', 'Redis', 'JWT', 'PostgreSQL', 'Prometheus'],
            keyFeatures: ['Token bucket rate limiting', 'API key management', 'Request caching', 'Usage analytics', 'OpenAPI validation'],
            githubTopics: ['api-gateway', 'rate-limiting', 'authentication', 'api-design'],
            interviewQuestions: ['Token bucket vs sliding window?', 'How do you prevent API abuse?', 'Explain API versioning strategies']
        },
    ],
    'data': [
        { 
            title: 'Real-time Analytics Pipeline', 
            difficulty: 'Advanced', 
            desc: 'Build a streaming data pipeline with exactly-once semantics and real-time dashboards', 
            duration: '3-4 weeks',
            interviewValue: 'Highly valued for data engineering roles - shows stream processing expertise',
            techStack: ['Apache Kafka', 'Apache Flink/Spark Streaming', 'ClickHouse', 'Grafana', 'Airflow'],
            keyFeatures: ['Exactly-once processing', 'Windowed aggregations', 'Late data handling', 'Backpressure management', 'Schema evolution'],
            githubTopics: ['stream-processing', 'kafka', 'real-time-analytics', 'data-engineering'],
            interviewQuestions: ['Explain exactly-once semantics', 'How do you handle late-arriving data?', 'Tumbling vs sliding windows?']
        },
        { 
            title: 'Data Quality Framework', 
            difficulty: 'Intermediate', 
            desc: 'Build automated data quality checks with anomaly detection and alerting', 
            duration: '2-3 weeks',
            interviewValue: 'Critical for production data systems - often asked in data engineering interviews',
            techStack: ['Great Expectations/dbt', 'Apache Airflow', 'PostgreSQL', 'Slack/PagerDuty', 'Metabase'],
            keyFeatures: ['Schema validation', 'Statistical checks', 'Freshness monitoring', 'Anomaly detection', 'Data lineage'],
            githubTopics: ['data-quality', 'data-observability', 'dbt', 'data-testing'],
            interviewQuestions: ['How do you detect data drift?', 'What metrics define data quality?', 'How do you handle schema changes?']
        },
        { 
            title: 'Incremental ETL with Change Data Capture', 
            difficulty: 'Intermediate', 
            desc: 'Build CDC pipeline with Debezium for real-time data sync across systems', 
            duration: '2-3 weeks',
            interviewValue: 'Modern data engineering essential - replaces batch ETL in many companies',
            techStack: ['Debezium', 'Kafka Connect', 'PostgreSQL', 'Snowflake/BigQuery', 'Airflow'],
            keyFeatures: ['CDC from transactional DB', 'Schema registry', 'Exactly-once delivery', 'Dead letter queues', 'Monitoring'],
            githubTopics: ['cdc', 'debezium', 'data-pipeline', 'etl'],
            interviewQuestions: ['Log-based vs query-based CDC?', 'How do you handle schema evolution?', 'Explain Kafka Connect architecture']
        },
        { 
            title: 'ML Experimentation Platform', 
            difficulty: 'Advanced', 
            desc: 'Build an internal ML platform with experiment tracking, model registry, and deployment', 
            duration: '4-5 weeks',
            interviewValue: 'Perfect for ML platform / data platform roles at tech companies',
            techStack: ['MLflow', 'Kubeflow', 'DVC', 'PostgreSQL', 'MinIO', 'Kubernetes'],
            keyFeatures: ['Experiment versioning', 'Model lineage', 'Automated training', 'A/B deployment', 'Resource management'],
            githubTopics: ['mlops', 'ml-platform', 'experiment-tracking', 'model-registry'],
            interviewQuestions: ['How do you version ML experiments?', 'Explain ML reproducibility', 'How do you handle model rollbacks?']
        },
    ],
    'devops': [
        { 
            title: 'GitOps Kubernetes Platform', 
            difficulty: 'Advanced', 
            desc: 'Build a complete GitOps platform with ArgoCD, sealed secrets, and progressive delivery', 
            duration: '3-4 weeks',
            interviewValue: 'Industry-standard approach - expected knowledge for senior DevOps roles',
            techStack: ['Kubernetes', 'ArgoCD', 'Helm', 'Sealed Secrets', 'Argo Rollouts', 'Prometheus'],
            keyFeatures: ['GitOps workflow', 'Secret management', 'Canary deployments', 'Auto-rollback', 'Multi-cluster sync'],
            githubTopics: ['gitops', 'argocd', 'kubernetes', 'progressive-delivery'],
            interviewQuestions: ['Explain GitOps principles', 'How do you manage secrets in Git?', 'Canary vs blue-green deployments?']
        },
        { 
            title: 'Production Observability Stack', 
            difficulty: 'Intermediate', 
            desc: 'Implement full observability with metrics, logs, traces, and SLO-based alerting', 
            duration: '2-3 weeks',
            interviewValue: 'Core SRE competency - asked in every DevOps/SRE interview',
            techStack: ['Prometheus', 'Grafana', 'Loki', 'Jaeger/Tempo', 'AlertManager', 'OpenTelemetry'],
            keyFeatures: ['RED/USE metrics', 'Distributed tracing', 'Log aggregation', 'SLO dashboards', 'Runbook automation'],
            githubTopics: ['observability', 'prometheus', 'opentelemetry', 'sre'],
            interviewQuestions: ['Explain the 4 golden signals', 'How do you set SLOs?', 'Metrics vs logs vs traces?']
        },
        { 
            title: 'IaC Multi-Cloud Platform', 
            difficulty: 'Advanced', 
            desc: 'Build reusable Terraform modules for multi-cloud with drift detection and cost management', 
            duration: '3-4 weeks',
            interviewValue: 'Essential for cloud/platform engineering roles - shows IaC maturity',
            techStack: ['Terraform', 'Terragrunt', 'AWS/GCP/Azure', 'Atlantis', 'Infracost', 'Checkov'],
            keyFeatures: ['Module composition', 'State management', 'PR automation', 'Cost estimation', 'Security scanning'],
            githubTopics: ['terraform', 'infrastructure-as-code', 'multi-cloud', 'devsecops'],
            interviewQuestions: ['Terraform state best practices?', 'How do you handle drift?', 'Module versioning strategies?']
        },
        { 
            title: 'Zero-Trust Service Mesh', 
            difficulty: 'Advanced', 
            desc: 'Implement service mesh with mTLS, traffic policies, and zero-trust networking', 
            duration: '3-4 weeks',
            interviewValue: 'Advanced topic that differentiates senior candidates',
            techStack: ['Istio/Linkerd', 'Kubernetes', 'Cert-Manager', 'OPA/Gatekeeper', 'Kiali'],
            keyFeatures: ['mTLS everywhere', 'Traffic policies', 'Rate limiting', 'Circuit breaking', 'Network policies'],
            githubTopics: ['service-mesh', 'istio', 'zero-trust', 'kubernetes-security'],
            interviewQuestions: ['Explain mTLS in service mesh', 'Sidecar vs eBPF approaches?', 'How do you debug mesh issues?']
        },
    ],
    'default': [
        { 
            title: 'Developer Portfolio with Analytics', 
            difficulty: 'Beginner', 
            desc: 'Build a portfolio site with project showcase, blog, and visitor analytics', 
            duration: '1-2 weeks',
            interviewValue: 'Shows initiative and communication skills - every developer should have one',
            techStack: ['Next.js/Astro', 'MDX', 'Vercel Analytics', 'Tailwind CSS'],
            keyFeatures: ['Project gallery', 'Blog with MDX', 'Dark mode', 'SEO optimization', 'Contact form'],
            githubTopics: ['portfolio', 'nextjs', 'personal-website', 'blog'],
            interviewQuestions: ['Walk me through your projects', 'What challenges did you face?', 'How do you stay updated?']
        },
        { 
            title: 'OAuth2 Authentication System', 
            difficulty: 'Intermediate', 
            desc: 'Build secure auth with OAuth2, MFA, session management, and security headers', 
            duration: '2-3 weeks',
            interviewValue: 'Security fundamentals asked in every backend interview',
            techStack: ['Node.js/Go', 'PostgreSQL', 'Redis', 'JWT/Sessions', 'TOTP'],
            keyFeatures: ['OAuth2 flows', 'TOTP-based MFA', 'Session management', 'Rate limiting', 'Security headers'],
            githubTopics: ['authentication', 'oauth2', 'security', 'mfa'],
            interviewQuestions: ['OAuth2 vs OIDC?', 'JWT vs sessions?', 'How do you prevent CSRF?']
        },
        { 
            title: 'CLI Tool with Distribution', 
            difficulty: 'Intermediate', 
            desc: 'Build a useful CLI tool with proper packaging, auto-updates, and cross-platform support', 
            duration: '1-2 weeks',
            interviewValue: 'Shows systems thinking and understanding of software distribution',
            techStack: ['Go/Rust', 'Cobra/Clap', 'GitHub Actions', 'GoReleaser', 'Homebrew'],
            keyFeatures: ['Subcommands', 'Config files', 'Auto-updates', 'Shell completions', 'Cross-compilation'],
            githubTopics: ['cli', 'golang', 'developer-tools', 'automation'],
            interviewQuestions: ['How do you handle CLI versioning?', 'Cross-platform considerations?', 'How do you test CLIs?']
        },
        { 
            title: 'Load Testing Framework', 
            difficulty: 'Intermediate', 
            desc: 'Build automated load tests with performance regression detection and reporting', 
            duration: '2 weeks',
            interviewValue: 'Performance engineering is highly valued - differentiates candidates',
            techStack: ['k6/Locust', 'Grafana', 'InfluxDB', 'GitHub Actions', 'Slack'],
            keyFeatures: ['Scenario scripting', 'Baseline comparison', 'CI integration', 'Performance budgets', 'Report generation'],
            githubTopics: ['load-testing', 'performance', 'k6', 'testing'],
            interviewQuestions: ['How do you identify bottlenecks?', 'Explain percentile metrics', 'Load vs stress vs soak testing?']
        },
    ]
};

const BEST_PRACTICES = {
    'ai': [
        'Version control your models and experiments',
        'Use proper train/validation/test splits',
        'Document model architecture decisions',
        'Monitor model drift in production',
        'Implement proper error handling for API calls'
    ],
    'full stack': [
        'Follow RESTful API design principles',
        'Implement proper error handling',
        'Use environment variables for config',
        'Write unit and integration tests',
        'Optimize database queries'
    ],
    'devops': [
        'Infrastructure as Code for everything',
        'Implement blue-green deployments',
        'Set up comprehensive monitoring',
        'Automate security scanning',
        'Document runbooks for incidents'
    ],
    'default': [
        'Write clean, readable code',
        'Use version control effectively',
        'Document your code and APIs',
        'Test before deploying',
        'Review and refactor regularly'
    ]
};

const QUIZ_QUESTIONS = {
    'javascript': [
        { q: 'What is closure in JavaScript?', options: ['A function with access to parent scope', 'A way to close browsers', 'A loop type', 'An array method'], correct: 0 },
        { q: 'What does "===" do in JavaScript?', options: ['Assignment', 'Loose equality', 'Strict equality', 'Not equal'], correct: 2 },
        { q: 'What is the output of typeof null?', options: ['"null"', '"undefined"', '"object"', '"boolean"'], correct: 2 },
    ],
    'python': [
        { q: 'What is a decorator in Python?', options: ['A design pattern', 'A function wrapper', 'A class type', 'A variable'], correct: 1 },
        { q: 'What is list comprehension?', options: ['A way to understand lists', 'Concise list creation', 'List sorting', 'List deletion'], correct: 1 },
        { q: 'What does *args do?', options: ['Multiplication', 'Variable positional arguments', 'Pointer', 'Error handling'], correct: 1 },
    ],
    'react': [
        { q: 'What is a React Hook?', options: ['A CSS technique', 'Function to use React features', 'A routing method', 'Testing tool'], correct: 1 },
        { q: 'What is the virtual DOM?', options: ['Browser DOM', 'Lightweight DOM copy', 'CSS framework', 'Database'], correct: 1 },
        { q: 'What triggers a re-render?', options: ['State or prop change', 'CSS change', 'Console.log', 'Comments'], correct: 0 },
    ],
    'default': [
        { q: 'What is version control?', options: ['A testing tool', 'Code history tracking', 'A programming language', 'A database'], correct: 1 },
        { q: 'What does API stand for?', options: ['Application Programming Interface', 'Advanced Protocol Internet', 'Auto Program Install', 'Application Process Input'], correct: 0 },
        { q: 'What is debugging?', options: ['Adding bugs', 'Finding and fixing errors', 'Writing documentation', 'Deployment'], correct: 1 },
    ]
};

// ============================================
// MAIN COMPONENT
// ============================================

const RoadmapResult = ({ userProfile }) => {
    // State management
    const [activeTab, setActiveTab] = useState('roadmap');
    const [activeResources, setActiveResources] = useState(null);
    const [additionalResources, setAdditionalResources] = useState(null);
    const [resourcesLoading, setResourcesLoading] = useState(true);
    const [savingProgress, setSavingProgress] = useState(false);
    const [currentWeek, setCurrentWeek] = useState(0);
    const [completedTopics, setCompletedTopics] = useState({});
    const [showInterview, setShowInterview] = useState(false);
    const [interviewMessages, setInterviewMessages] = useState([]);
    const [interviewInput, setInterviewInput] = useState('');
    const [interviewLoading, setInterviewLoading] = useState(false);
    const [interviewStarted, setInterviewStarted] = useState(false);
    const [showQuiz, setShowQuiz] = useState(false);
    const [quizState, setQuizState] = useState({ current: 0, score: 0, answered: false, selectedAnswer: null });
    const [showAITutor, setShowAITutor] = useState(false);
    const [tutorMessages, setTutorMessages] = useState([]);
    const [tutorInput, setTutorInput] = useState('');
    const [tutorLoading, setTutorLoading] = useState(false);
    const [showAILearning, setShowAILearning] = useState(false);
    const [showLearningPage, setShowLearningPage] = useState(false);
    const [selectedTopic, setSelectedTopic] = useState(null);
    const [selectedWeekTitle, setSelectedWeekTitle] = useState(null);
    const [weekTopics, setWeekTopics] = useState({});
    const [selectedProject, setSelectedProject] = useState(null);
    const [showProjectModal, setShowProjectModal] = useState(false);
    const [similarProjects, setSimilarProjects] = useState([]);
    const [loadingSimilarProjects, setLoadingSimilarProjects] = useState(false);
    const [showSimilarProjects, setShowSimilarProjects] = useState(false);

    // Parse user data with fallbacks
    const data = {
        id: userProfile?.id || null,
        role: userProfile?.role || "Career Path",
        matchScore: userProfile?.matchScore || 75,
        summary: userProfile?.summary || "Your personalized career analysis is ready.",
        skills: {
            have: userProfile?.skills?.have || userProfile?.extractedSkills || [],
            missing: userProfile?.skills?.missing || []
        },
        roadmap: userProfile?.roadmap || [
            { week: "Week 1", title: "Getting Started", desc: "Begin your learning journey." }
        ],
        resources: userProfile?.resources || [],
        alternativeRoles: userProfile?.alternativeRoles || []
    };

    // Calculate overall progress
    const totalTopics = data.roadmap.length * 3; // Assume 3 topics per week
    const completedCount = Object.values(completedTopics).filter(Boolean).length;
    const overallProgress = Math.round((completedCount / totalTopics) * 100) || 0;

    // Generate topic names for each week based on week content
    const generateTopicsForWeek = useCallback((weekTitle, weekDescription, weekIndex) => {
        const title = weekTitle.toLowerCase();
        const desc = (weekDescription || '').toLowerCase();
        
        // Topic mappings based on common week titles
        const topicMappings = {
            // DevOps topics
            'ci/cd': ['Jenkins Basics', 'GitHub Actions', 'GitLab CI Pipelines'],
            'continuous': ['CI/CD Concepts', 'Pipeline Setup', 'Automated Testing'],
            'cloud': ['AWS Fundamentals', 'Cloud Architecture', 'Serverless Computing'],
            'docker': ['Docker Basics', 'Dockerfile Creation', 'Docker Compose'],
            'kubernetes': ['K8s Architecture', 'Pods and Services', 'Deployments'],
            'terraform': ['IaC Basics', 'Terraform Syntax', 'State Management'],
            'monitoring': ['Prometheus Setup', 'Grafana Dashboards', 'Log Management'],
            'devops': ['DevOps Culture', 'Automation Tools', 'Deployment Strategies'],
            
            // Web Development
            'html': ['HTML Structure', 'Semantic HTML', 'HTML Forms'],
            'css': ['CSS Selectors', 'Flexbox Layout', 'CSS Grid'],
            'javascript': ['JS Fundamentals', 'DOM Manipulation', 'Async JavaScript'],
            'react': ['React Components', 'React Hooks', 'State Management'],
            'node': ['Node.js Basics', 'Express.js', 'REST APIs'],
            'typescript': ['TS Basics', 'Type System', 'Interfaces'],
            'frontend': ['HTML/CSS Basics', 'JavaScript Essentials', 'Responsive Design'],
            'backend': ['Server Concepts', 'API Development', 'Database Integration'],
            'full stack': ['Frontend Basics', 'Backend APIs', 'Database Design'],
            
            // Data Science / ML
            'python': ['Python Basics', 'Data Types', 'Functions & OOP'],
            'data analysis': ['Pandas Basics', 'Data Cleaning', 'Visualization'],
            'machine learning': ['ML Fundamentals', 'Supervised Learning', 'Model Training'],
            'deep learning': ['Neural Networks', 'TensorFlow/PyTorch', 'CNN/RNN'],
            'sql': ['SQL Queries', 'Joins & Subqueries', 'Database Design'],
            'data': ['Data Fundamentals', 'Data Processing', 'Data Visualization'],
            
            // General
            'fundamentals': ['Core Concepts', 'Best Practices', 'Hands-on Practice'],
            'advanced': ['Advanced Patterns', 'Optimization', 'Real-world Projects'],
            'getting started': ['Environment Setup', 'First Project', 'Basic Concepts'],
            'introduction': ['Overview & Concepts', 'Getting Started', 'First Steps'],
            'basics': ['Fundamentals', 'Core Concepts', 'Practice Exercises'],
            'project': ['Project Planning', 'Implementation', 'Testing & Review']
        };

        // Find matching topics
        for (const [key, topics] of Object.entries(topicMappings)) {
            if (title.includes(key) || desc.includes(key)) {
                return topics.map((topic, i) => ({
                    id: `${weekIndex}_topic${i + 1}`,
                    name: topic,
                    searchTerm: topic
                }));
            }
        }

        // Default: Generate topics from week title
        const mainTopic = weekTitle.replace(/week\s*\d+:?\s*/i, '').trim() || 'Learning';
        return [
            { id: `${weekIndex}_topic1`, name: `${mainTopic} Basics`, searchTerm: `${mainTopic} basics tutorial` },
            { id: `${weekIndex}_topic2`, name: `${mainTopic} Practice`, searchTerm: `${mainTopic} examples` },
            { id: `${weekIndex}_topic3`, name: `${mainTopic} Projects`, searchTerm: `${mainTopic} project tutorial` }
        ];
    }, []);

    // Initialize week topics when roadmap changes
    useEffect(() => {
        const topics = {};
        data.roadmap.forEach((step, index) => {
            topics[index] = generateTopicsForWeek(step.title, step.desc, index);
        });
        setWeekTopics(topics);
    }, [data.roadmap, generateTopicsForWeek]);

    // Handle starting learning for a topic
    const handleStartLearning = (topic, weekTitle) => {
        setSelectedTopic(topic.searchTerm || topic.name);
        setSelectedWeekTitle(weekTitle);
        setShowLearningPage(true);
    };

    // Fetch resources
    useEffect(() => {
        const fetchResources = async () => {
            setResourcesLoading(true);
            try {
                const skillsString = [...(data.skills.have || []), ...(data.skills.missing || [])].join(',');
                const result = await careerAPI.getResources(data.role, skillsString);
                setAdditionalResources(result.resources);
            } catch (error) {
                console.log('Could not fetch resources:', error);
            } finally {
                setResourcesLoading(false);
            }
        };
        if (data.role) {
            fetchResources();
        }
    }, [data.role]);

    // Load saved progress from localStorage
    useEffect(() => {
        const savedProgress = localStorage.getItem(`progress_${data.id}`);
        if (savedProgress) {
            const parsed = JSON.parse(savedProgress);
            setCurrentWeek(parsed.currentWeek || 0);
            setCompletedTopics(parsed.completedTopics || {});
        }
    }, [data.id]);

    // Save progress
    const saveProgress = useCallback((newWeek, newTopics) => {
        const progressData = { currentWeek: newWeek, completedTopics: newTopics };
        localStorage.setItem(`progress_${data.id}`, JSON.stringify(progressData));
        
        if (authAPI.isLoggedIn() && data.id) {
            setSavingProgress(true);
            careerAPI.updateProgress(data.id, { currentWeek: newWeek })
                .finally(() => setSavingProgress(false));
        }
    }, [data.id]);

    // Get salary data
    const getSalaryData = (role) => {
        const roleLower = role.toLowerCase();
        for (const [key, value] of Object.entries(SALARY_DATA)) {
            if (roleLower.includes(key)) return value;
        }
        return SALARY_DATA.default;
    };

    // Get projects for role
    const getProjects = (role) => {
        const roleLower = role.toLowerCase();
        for (const [key, value] of Object.entries(PROJECT_IDEAS)) {
            if (roleLower.includes(key)) return value;
        }
        return PROJECT_IDEAS.default;
    };

    // Get best practices
    const getBestPractices = (role) => {
        const roleLower = role.toLowerCase();
        for (const [key, value] of Object.entries(BEST_PRACTICES)) {
            if (roleLower.includes(key)) return value;
        }
        return BEST_PRACTICES.default;
    };

    // Get quiz questions
    const getQuizQuestions = () => {
        const skills = [...data.skills.have, ...data.skills.missing].map(s => s.toLowerCase());
        for (const [key, questions] of Object.entries(QUIZ_QUESTIONS)) {
            if (skills.some(s => s.includes(key))) return questions;
        }
        return QUIZ_QUESTIONS.default;
    };

    // Handle week progress
    const handleStartWeek = (weekIndex) => {
        setCurrentWeek(weekIndex);
        saveProgress(weekIndex, completedTopics);
    };

    // Toggle topic completion
    const toggleTopic = (topicId) => {
        const newTopics = { ...completedTopics, [topicId]: !completedTopics[topicId] };
        setCompletedTopics(newTopics);
        saveProgress(currentWeek, newTopics);
    };

    // Quiz handlers
    const handleQuizAnswer = (answerIndex) => {
        if (quizState.answered) return;
        const questions = getQuizQuestions();
        const isCorrect = answerIndex === questions[quizState.current].correct;
        setQuizState(prev => ({
            ...prev,
            answered: true,
            selectedAnswer: answerIndex,
            score: isCorrect ? prev.score + 1 : prev.score
        }));
    };

    const nextQuestion = () => {
        const questions = getQuizQuestions();
        if (quizState.current < questions.length - 1) {
            setQuizState(prev => ({ ...prev, current: prev.current + 1, answered: false, selectedAnswer: null }));
        }
    };

    const resetQuiz = () => {
        setQuizState({ current: 0, score: 0, answered: false, selectedAnswer: null });
    };

    // AI Tutor
    const sendTutorMessage = async (e) => {
        e.preventDefault();
        if (!tutorInput.trim() || tutorLoading) return;
        
        const userMessage = tutorInput.trim();
        setTutorInput('');
        setTutorMessages(prev => [...prev, { role: 'user', content: userMessage }]);
        setTutorLoading(true);
        
        try {
            const context = `You are an AI tutor helping someone learn ${data.role}. Their current skills: ${data.skills.have.join(', ')}. Skills to learn: ${data.skills.missing.join(', ')}. Current week: ${data.roadmap[currentWeek]?.title || 'Getting Started'}. Be helpful, encouraging, and provide practical examples.`;
            const response = await careerAPI.chat(`${context}\n\nUser question: ${userMessage}`);
            setTutorMessages(prev => [...prev, { role: 'tutor', content: response.message }]);
        } catch (error) {
            setTutorMessages(prev => [...prev, { role: 'tutor', content: 'I apologize, but I encountered an issue. Please try again!' }]);
        }
        setTutorLoading(false);
    };

    // Fetch similar GitHub projects
    const fetchSimilarProjects = async (topics) => {
        if (!topics || topics.length === 0) {
            console.warn('No topics provided for GitHub search');
            return;
        }
        
        setLoadingSimilarProjects(true);
        setShowSimilarProjects(true);
        
        try {
            console.log('Fetching GitHub projects for topics:', topics);
            const response = await careerAPI.fetchGitHubProjects(topics);
            console.log('GitHub projects response:', response);
            
            if (response.success && response.projects) {
                setSimilarProjects(response.projects);
            } else {
                console.warn('No projects returned:', response);
                setSimilarProjects([]);
            }
        } catch (error) {
            console.error('Failed to fetch similar projects:', error);
            setSimilarProjects([]);
        } finally {
            setLoadingSimilarProjects(false);
        }
    };

    const salaryData = getSalaryData(data.role);
    const projects = getProjects(data.role);
    const bestPractices = getBestPractices(data.role);
    const quizQuestions = getQuizQuestions();

    // Show Learning Page when a topic is selected
    if (showLearningPage && selectedTopic) {
        return (
            <LearningPage 
                topic={selectedTopic} 
                weekTitle={selectedWeekTitle}
                onBack={() => {
                    setShowLearningPage(false);
                    setSelectedTopic(null);
                    setSelectedWeekTitle(null);
                }}
            />
        );
    }

    return (
        <motion.section 
            className="py-12 px-4 md:px-6 min-h-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
        >
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header Section */}
                <motion.div 
                    className="flex flex-col lg:flex-row gap-8 items-start"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1, duration: 0.5 }}
                >
                    <div className="flex-1 text-left">
                        <motion.div 
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-medium mb-4 border border-emerald-500/20"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.2 }}
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                            AI-Recommended Career Path
                        </motion.div>
                        <motion.h2 
                            className="text-3xl md:text-4xl font-bold text-white/90 mb-4"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.25 }}
                        >
                            {data.role}
                        </motion.h2>
                        <motion.p 
                            className="text-base text-gray-500 mb-6 leading-relaxed"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.3 }}
                        >
                            {data.summary}
                        </motion.p>
                        
                        <motion.div 
                            className="flex flex-wrap items-center gap-3 text-sm"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.35 }}
                        >
                            <div className="flex items-center gap-2 bg-white/[0.03] px-4 py-2.5 rounded-lg border border-white/[0.06]">
                                <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span className="text-gray-500">Salary:</span>
                                <span className="text-white/80 font-medium">${salaryData.min}k - ${salaryData.max}k</span>
                                <span className="text-emerald-400 text-xs">{salaryData.growth}</span>
                            </div>
                            <div className="flex items-center gap-2 bg-white/[0.03] px-4 py-2.5 rounded-lg border border-white/[0.06]">
                                <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span className="text-gray-500">Duration:</span>
                                <span className="text-white/80 font-medium">{data.roadmap.length} Weeks</span>
                            </div>
                            <div className="flex items-center gap-2 bg-white/[0.03] px-4 py-2.5 rounded-lg border border-white/[0.06]">
                                <svg className="w-4 h-4 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                                </svg>
                                <span className="text-gray-500">Progress:</span>
                                <span className="text-white/80 font-medium">{overallProgress}%</span>
                            </div>
                        </motion.div>
                    </div>

                    {/* Match Score Circle */}
                    <motion.div 
                        className="glass-card p-6 flex flex-col items-center justify-center"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.4, type: "spring", stiffness: 200 }}
                    >
                        <div className="relative w-28 h-28 flex items-center justify-center">
                            <svg className="w-full h-full transform -rotate-90">
                                <circle cx="56" cy="56" r="48" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white/[0.04]" />
                                <motion.circle 
                                    cx="56" cy="56" r="48" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-primary"
                                    strokeLinecap="round"
                                    initial={{ strokeDasharray: 301.6, strokeDashoffset: 301.6 }}
                                    animate={{ strokeDashoffset: 301.6 - (301.6 * data.matchScore) / 100 }}
                                    transition={{ delay: 0.6, duration: 1.2, ease: "easeOut" }}
                                />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center flex-col">
                                <span className="text-2xl font-bold text-white/90">{data.matchScore}%</span>
                                <span className="text-[10px] text-gray-500 uppercase tracking-wider">Match</span>
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-3 text-center">Based on your skills</p>
                    </motion.div>
                </motion.div>

                {/* Alternative Roles */}
                {data.alternativeRoles?.length > 0 && (
                    <motion.div 
                        className="flex flex-wrap gap-2 items-center"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                    >
                        <span className="text-sm text-gray-500">Also consider:</span>
                        {data.alternativeRoles.map((role, i) => (
                            <motion.button 
                                key={i} 
                                onClick={() => alert(`To explore "${role}", please go back and select this as your area of interest, or ask the Pluto assistant about it!`)}
                                className="px-3 py-1.5 rounded-lg bg-white/[0.04] text-gray-300 text-sm border border-white/[0.08] hover:border-primary/40 hover:bg-primary/10 hover:text-white cursor-pointer transition-all duration-200 flex items-center gap-1.5"
                                whileHover={{ scale: 1.02, y: -1 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                <svg className="w-3.5 h-3.5 text-primary/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                </svg>
                                {role}
                            </motion.button>
                        ))}
                    </motion.div>
                )}

                {/* Navigation Tabs */}
                <div className="flex flex-wrap gap-2 border-b border-white/[0.06] pb-4">
                    {[
                        { id: 'roadmap', label: 'Roadmap', count: data.roadmap.length, icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7' },
                        { id: 'skills', label: 'Skills', count: data.skills.have.length + data.skills.missing.length, icon: 'M13 10V3L4 14h7v7l9-11h-7z' },
                        { id: 'projects', label: 'Projects', count: projects.length, icon: 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4' },
                        { id: 'resources', label: 'Resources', count: additionalResources?.courses?.length || 0, icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' },
                        { id: 'quiz', label: 'Quiz', count: quizQuestions.length, icon: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
                        { id: 'practices', label: 'Best Practices', count: bestPractices.length, icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z' },
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                                activeTab === tab.id 
                                    ? 'bg-primary text-white shadow-lg shadow-primary/25' 
                                    : 'bg-[#1a1a24] text-gray-400 hover:bg-[#22222e] hover:text-white border border-white/[0.08] hover:border-white/[0.15]'
                            }`}
                        >
                            <svg className={`w-4 h-4 ${activeTab === tab.id ? 'text-white' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={tab.icon} />
                            </svg>
                            {tab.label}
                            <span className={`text-xs px-1.5 py-0.5 rounded-md font-medium ${
                                activeTab === tab.id ? 'bg-white/25 text-white' : 'bg-white/[0.08] text-gray-500'
                            }`}>{tab.count}</span>
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div className="min-h-[400px]">

                    {/* ROADMAP TAB */}
                    {activeTab === 'roadmap' && (
                        <div className="space-y-6">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xl font-bold text-white">Your Learning Journey</h3>
                                {savingProgress && <span className="text-xs text-primary animate-pulse">Saving...</span>}
                            </div>

                            {/* Progress Bar */}
                            <div className="glass-card p-4">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm text-gray-500">Overall Progress</span>
                                    <span className="text-sm text-white/80 font-medium">{overallProgress}%</span>
                                </div>
                                <div className="h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
                                    <div 
                                        className="h-full bg-primary/80 transition-all duration-500"
                                        style={{ width: `${overallProgress}%` }}
                                    />
                                </div>
                            </div>

                            {/* Week Cards */}
                            <div className="grid gap-4">
                                {data.roadmap.map((step, index) => {
                                    const currentWeekTopics = weekTopics[index] || [
                                        { id: `${index}_topic1`, name: 'Topic 1', searchTerm: step.title },
                                        { id: `${index}_topic2`, name: 'Topic 2', searchTerm: step.title },
                                        { id: `${index}_topic3`, name: 'Topic 3', searchTerm: step.title }
                                    ];
                                    const weekCompleted = currentWeekTopics.filter(t => completedTopics[t.id]).length;
                                    const weekProgress = Math.round((weekCompleted / currentWeekTopics.length) * 100);
                                    
                                    return (
                                        <div 
                                            key={index} 
                                            className={`glass-card p-6 transition-all ${
                                                currentWeek === index ? 'border-primary/30' : 'hover:border-white/[0.08]'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-4">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <span className="text-primary font-semibold text-sm">{step.week}</span>
                                                        <span className={`text-[10px] px-2 py-0.5 rounded uppercase tracking-wider font-medium ${
                                                            weekProgress === 100 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                                            : index === currentWeek ? 'bg-primary/10 text-primary border border-primary/20'
                                                            : 'bg-white/[0.03] text-gray-500 border border-white/[0.06]'
                                                        }`}>
                                                            {weekProgress === 100 ? 'Completed' : index === currentWeek ? 'In Progress' : 'Upcoming'}
                                                        </span>
                                                        <span className="text-xs text-gray-600">{weekProgress}%</span>
                                                    </div>
                                                    <h4 className="text-base font-semibold text-white/90 mb-2">{step.title}</h4>
                                                    <p className="text-gray-500 text-sm mb-4">{step.desc}</p>

                                                    {/* Clickable Topics with Real Names */}
                                                    <div className="flex flex-wrap gap-2 mb-4">
                                                        {currentWeekTopics.map((topic, i) => (
                                                            <div key={topic.id} className="flex items-center gap-1">
                                                                <button
                                                                    onClick={() => toggleTopic(topic.id)}
                                                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-2 ${
                                                                        completedTopics[topic.id]
                                                                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                                                            : 'bg-white/[0.03] text-gray-400 border border-white/[0.06] hover:border-primary/30'
                                                                    }`}
                                                                >
                                                                    {completedTopics[topic.id] ? (
                                                                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                                        </svg>
                                                                    ) : (
                                                                        <span className="w-3.5 h-3.5 rounded-full border border-current"></span>
                                                                    )} 
                                                                    {topic.name}
                                                                </button>
                                                                {/* Start Learning Button */}
                                                                <button
                                                                    onClick={() => handleStartLearning(topic, step.title)}
                                                                    className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-all opacity-70 hover:opacity-100"
                                                                    title="Start Learning"
                                                                >
                                                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                    </svg>
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                                
                                                {/* Week Number Circle */}
                                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                                    weekProgress === 100 ? 'bg-emerald-500/10 text-emerald-400'
                                                    : index === currentWeek ? 'bg-primary/10 text-primary'
                                                    : 'bg-white/[0.03] text-gray-600'
                                                }`}>
                                                    {weekProgress === 100 ? (
                                                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                        </svg>
                                                    ) : (
                                                        <span className="text-sm font-semibold">{index + 1}</span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex gap-4 mt-2 pt-3 border-t border-white/[0.04]">
                                                <button
                                                    onClick={() => handleStartWeek(index)}
                                                    className="text-sm text-primary hover:text-white/90 transition-colors flex items-center gap-1"
                                                >
                                                    {index <= currentWeek ? 'Continue' : 'Start'}
                                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                                    </svg>
                                                </button>
                                                <button
                                                    onClick={() => { setShowAITutor(true); setCurrentWeek(index); }}
                                                    className="text-sm text-violet-400 hover:text-white/90 transition-colors flex items-center gap-1.5"
                                                >
                                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                    </svg>
                                                    Ask AI Tutor
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* SKILLS TAB */}
                    {activeTab === 'skills' && (
                        <div className="space-y-6">
                            {/* Skills Summary Header */}
                            <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-4">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500/20 to-blue-500/20 flex items-center justify-center">
                                        <svg className="w-6 h-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="text-white font-semibold">Skill Assessment for {data.role}</h3>
                                        <p className="text-gray-500 text-sm">Based on your resume and target career path</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="text-center px-4 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                                        <span className="text-2xl font-bold text-emerald-400">{data.skills.have.length}</span>
                                        <p className="text-[10px] text-emerald-400/70 uppercase tracking-wide">Validated</p>
                                    </div>
                                    <div className="text-center px-4 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                                        <span className="text-2xl font-bold text-amber-400">{data.skills.missing.length}</span>
                                        <p className="text-[10px] text-amber-400/70 uppercase tracking-wide">To Learn</p>
                                    </div>
                                    <div className="text-center px-4 py-2 rounded-lg bg-primary/10 border border-primary/20">
                                        <span className="text-2xl font-bold text-primary">
                                            {data.skills.have.length > 0 
                                                ? Math.round((data.skills.have.length / (data.skills.have.length + data.skills.missing.length)) * 100)
                                                : 0}%
                                        </span>
                                        <p className="text-[10px] text-primary/70 uppercase tracking-wide">Ready</p>
                                    </div>
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6">
                                {/* Validated Skills */}
                                <div className="glass-card p-6 text-left">
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-lg font-semibold text-white/90 flex items-center gap-3">
                                            <span className="w-1.5 h-6 rounded-full bg-emerald-500"></span>
                                            Validated Skills
                                        </h3>
                                        <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-full">
                                            {data.skills.have.length} skills
                                        </span>
                                    </div>
                                    <p className="text-gray-500 text-sm mb-4">
                                        Skills detected from your resume that are relevant to {data.role}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {data.skills.have.length > 0 ? data.skills.have.map((skill, i) => (
                                            <span 
                                                key={i} 
                                                className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-sm font-medium flex items-center gap-1.5 cursor-pointer hover:bg-emerald-500/20 transition-colors"
                                                onClick={() => {
                                                    setSelectedTopic(skill);
                                                    setSelectedWeekTitle('Strengthen Your Skill');
                                                    setShowLearningPage(true);
                                                }}
                                                title={`Click to learn more about ${skill}`}
                                            >
                                                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                </svg>
                                                {skill}
                                            </span>
                                        )) : (
                                            <div className="w-full text-center py-6">
                                                <svg className="w-12 h-12 mx-auto text-gray-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                                <p className="text-gray-500 text-sm">Upload your resume to detect your skills</p>
                                                <p className="text-gray-600 text-xs mt-1">We'll automatically match them to industry requirements</p>
                                            </div>
                                        )}
                                    </div>
                                    {data.skills.have.length > 0 && (
                                        <p className="text-gray-600 text-xs mt-4 flex items-center gap-1">
                                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                            </svg>
                                            Click any skill to explore learning resources
                                        </p>
                                    )}
                                </div>

                                {/* Skills to Develop */}
                                <div className="glass-card p-6 text-left">
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-lg font-semibold text-white/90 flex items-center gap-3">
                                            <span className="w-1.5 h-6 rounded-full bg-amber-500"></span>
                                            Skills to Develop
                                        </h3>
                                        <span className="text-xs text-amber-400 bg-amber-500/10 px-2 py-1 rounded-full">
                                            {data.skills.missing.length} skills
                                        </span>
                                    </div>
                                    <p className="text-gray-500 text-sm mb-4">
                                        Industry-required skills for {data.role} that you should focus on learning
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {data.skills.missing.length > 0 ? data.skills.missing.map((skill, i) => (
                                            <span 
                                                key={i} 
                                                className="px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 text-sm font-medium cursor-pointer hover:bg-amber-500/20 transition-colors flex items-center gap-1.5 group"
                                                onClick={() => {
                                                    setSelectedTopic(skill);
                                                    setSelectedWeekTitle('Learn New Skill');
                                                    setShowLearningPage(true);
                                                }}
                                                title={`Click to start learning ${skill}`}
                                            >
                                                <svg className="w-3.5 h-3.5 group-hover:rotate-90 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                                </svg>
                                                {skill}
                                            </span>
                                        )) : (
                                            <div className="w-full text-center py-6">
                                                <svg className="w-12 h-12 mx-auto text-emerald-500 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <p className="text-emerald-400 text-sm font-medium">Great job!</p>
                                                <p className="text-gray-500 text-xs mt-1">You have all essential skills for this role</p>
                                            </div>
                                        )}
                                    </div>
                                    {data.skills.missing.length > 0 && (
                                        <p className="text-gray-600 text-xs mt-4 flex items-center gap-1">
                                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                                            </svg>
                                            Click any skill to start learning now
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Skill Priority Guide */}
                            {data.skills.missing.length > 0 && (
                                <div className="glass-card p-6">
                                    <h4 className="text-white font-semibold mb-4 flex items-center gap-2">
                                        <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                                        </svg>
                                        Recommended Learning Order
                                    </h4>
                                    <p className="text-gray-500 text-sm mb-4">
                                        Based on job market demand and skill dependencies, we suggest this learning path:
                                    </p>
                                    <div className="flex flex-wrap gap-3">
                                        {data.skills.missing.slice(0, 5).map((skill, i) => (
                                            <div 
                                                key={i}
                                                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.08] cursor-pointer hover:border-primary/30 transition-colors"
                                                onClick={() => {
                                                    setSelectedTopic(skill);
                                                    setSelectedWeekTitle('Priority Skill');
                                                    setShowLearningPage(true);
                                                }}
                                            >
                                                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                                                    i === 0 ? 'bg-primary/20 text-primary' :
                                                    i === 1 ? 'bg-violet-500/20 text-violet-400' :
                                                    i === 2 ? 'bg-blue-500/20 text-blue-400' :
                                                    'bg-gray-500/20 text-gray-400'
                                                }`}>
                                                    {i + 1}
                                                </span>
                                                <span className="text-white/90 text-sm">{skill}</span>
                                                {i === 0 && (
                                                    <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded uppercase font-medium">
                                                        Start Here
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* PROJECTS TAB */}
                    {activeTab === 'projects' && (
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-lg font-semibold text-white/90 mb-1">Interview-Ready Projects</h3>
                                <p className="text-gray-500 text-sm">Build production-grade projects that impress in technical interviews</p>
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                                {projects.map((project, i) => (
                                    <div key={i} className="glass-card p-5 hover:border-primary/30 transition-all group">
                                        <div className="flex items-start justify-between mb-3">
                                            <span className={`text-[10px] px-2 py-1 rounded font-medium uppercase tracking-wider ${
                                                project.difficulty === 'Beginner' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                                : project.difficulty === 'Intermediate' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                            }`}>{project.difficulty}</span>
                                            <span className="text-xs text-gray-600">{project.duration}</span>
                                        </div>
                                        <h4 className="text-base font-semibold text-white/90 mb-2 group-hover:text-primary transition-colors">{project.title}</h4>
                                        <p className="text-gray-500 text-sm mb-3">{project.desc}</p>
                                        
                                        {/* Tech Stack Preview */}
                                        {project.techStack && (
                                            <div className="flex flex-wrap gap-1.5 mb-4">
                                                {project.techStack.slice(0, 4).map((tech, idx) => (
                                                    <span key={idx} className="text-[10px] px-2 py-0.5 rounded bg-white/[0.05] text-gray-400 border border-white/[0.08]">
                                                        {tech}
                                                    </span>
                                                ))}
                                                {project.techStack.length > 4 && (
                                                    <span className="text-[10px] px-2 py-0.5 rounded bg-white/[0.05] text-gray-500">
                                                        +{project.techStack.length - 4} more
                                                    </span>
                                                )}
                                            </div>
                                        )}

                                        {/* Interview Value Badge */}
                                        {project.interviewValue && (
                                            <div className="mb-4 p-2 rounded-lg bg-purple-500/10 border border-purple-500/20">
                                                <p className="text-[11px] text-purple-300 flex items-start gap-1.5">
                                                    <svg className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                                                        <path d="M12 2L15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2z"/>
                                                    </svg>
                                                    {project.interviewValue}
                                                </p>
                                            </div>
                                        )}

                                        <button 
                                            onClick={() => {
                                                setSelectedProject(project);
                                                setShowProjectModal(true);
                                            }}
                                            className="w-full py-2.5 rounded-xl font-medium text-sm
                                                bg-gradient-to-r from-white/[0.08] to-white/[0.04]
                                                backdrop-blur-xl border border-white/[0.15]
                                                text-white shadow-lg shadow-black/20
                                                transition-all duration-300 ease-out
                                                hover:from-primary/20 hover:to-primary/10
                                                hover:border-primary/40 hover:shadow-primary/20
                                                flex items-center justify-center gap-2"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                            </svg>
                                            Start Project
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* PROJECT DETAILS MODAL */}
                    <AnimatePresence>
                        {showProjectModal && selectedProject && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                                onClick={() => {
                                    setShowProjectModal(false);
                                    setShowSimilarProjects(false);
                                    setSimilarProjects([]);
                                }}
                            >
                                <motion.div
                                    initial={{ scale: 0.95, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.95, opacity: 0 }}
                                    className="glass-card max-w-3xl w-full max-h-[90vh] overflow-y-auto"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    {/* Header */}
                                    <div className="p-6 border-b border-white/[0.06]">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <div className="flex items-center gap-3 mb-2">
                                                    <span className={`text-xs px-2.5 py-1 rounded font-medium uppercase tracking-wider ${
                                                        selectedProject.difficulty === 'Beginner' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                                        : selectedProject.difficulty === 'Intermediate' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                                    }`}>{selectedProject.difficulty}</span>
                                                    <span className="text-sm text-gray-500">{selectedProject.duration}</span>
                                                </div>
                                                <h2 className="text-2xl font-bold text-white">{selectedProject.title}</h2>
                                                <p className="text-gray-400 mt-2">{selectedProject.desc}</p>
                                            </div>
                                            <button 
                                                onClick={() => {
                                                    setShowProjectModal(false);
                                                    setShowSimilarProjects(false);
                                                    setSimilarProjects([]);
                                                }}
                                                className="p-2 rounded-lg hover:bg-white/[0.05] transition-colors"
                                            >
                                                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Content */}
                                    <div className="p-6 space-y-6">
                                        {/* Interview Value */}
                                        <div className="p-4 rounded-xl bg-gradient-to-r from-purple-500/10 to-indigo-500/10 border border-purple-500/20">
                                            <h3 className="text-sm font-semibold text-purple-300 mb-2 flex items-center gap-2">
                                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                                    <path d="M12 2L15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2z"/>
                                                </svg>
                                                Interview Value
                                            </h3>
                                            <p className="text-sm text-gray-300">{selectedProject.interviewValue}</p>
                                        </div>

                                        {/* Tech Stack */}
                                        <div>
                                            <h3 className="text-sm font-semibold text-white/90 mb-3 flex items-center gap-2">
                                                <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                                                </svg>
                                                Tech Stack
                                            </h3>
                                            <div className="flex flex-wrap gap-2">
                                                {selectedProject.techStack?.map((tech, idx) => (
                                                    <span key={idx} className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary border border-primary/20 text-sm font-medium">
                                                        {tech}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Key Features */}
                                        <div>
                                            <h3 className="text-sm font-semibold text-white/90 mb-3 flex items-center gap-2">
                                                <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                Key Features to Implement
                                            </h3>
                                            <div className="grid sm:grid-cols-2 gap-2">
                                                {selectedProject.keyFeatures?.map((feature, idx) => (
                                                    <div key={idx} className="flex items-center gap-2 p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.06]">
                                                        <svg className="w-4 h-4 text-emerald-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                        </svg>
                                                        <span className="text-sm text-gray-300">{feature}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Interview Questions */}
                                        <div>
                                            <h3 className="text-sm font-semibold text-white/90 mb-3 flex items-center gap-2">
                                                <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                Common Interview Questions
                                            </h3>
                                            <div className="space-y-2">
                                                {selectedProject.interviewQuestions?.map((question, idx) => (
                                                    <div key={idx} className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20">
                                                        <p className="text-sm text-amber-200/90">"{question}"</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* GitHub Topics */}
                                        <div>
                                            <h3 className="text-sm font-semibold text-white/90 mb-3 flex items-center gap-2">
                                                <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
                                                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                                                </svg>
                                                GitHub Topics to Add
                                            </h3>
                                            <div className="flex flex-wrap gap-2">
                                                {selectedProject.githubTopics?.map((topic, idx) => (
                                                    <span key={idx} className="px-2.5 py-1 rounded-full bg-gray-800 text-gray-300 text-xs font-medium border border-gray-700">
                                                        #{topic}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Similar Projects from GitHub */}
                                        {showSimilarProjects && (
                                            <div className="mt-6 pt-6 border-t border-white/[0.06]">
                                                <h3 className="text-sm font-semibold text-white/90 mb-4 flex items-center gap-2">
                                                    <svg className="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 24 24">
                                                        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                                                    </svg>
                                                    Similar Open Source Projects
                                                    <span className="text-xs text-gray-500 font-normal">
                                                        ({similarProjects.length} found)
                                                    </span>
                                                </h3>
                                                
                                                {loadingSimilarProjects ? (
                                                    <div className="flex items-center justify-center py-8">
                                                        <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full"></div>
                                                        <span className="ml-3 text-gray-500 text-sm">Fetching from GitHub...</span>
                                                    </div>
                                                ) : similarProjects.length > 0 ? (
                                                    <div className="grid sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-2">
                                                        {similarProjects.map((repo, idx) => (
                                                            <a
                                                                key={repo.id || idx}
                                                                href={repo.url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="block p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:border-primary/30 hover:bg-white/[0.04] transition-all group"
                                                            >
                                                                <div className="flex items-start gap-3">
                                                                    <img 
                                                                        src={repo.owner?.avatar} 
                                                                        alt={repo.owner?.name}
                                                                        className="w-8 h-8 rounded-lg border border-white/[0.1]"
                                                                    />
                                                                    <div className="flex-1 min-w-0">
                                                                        <h4 className="text-sm font-medium text-white/90 group-hover:text-primary transition-colors truncate">
                                                                            {repo.name}
                                                                        </h4>
                                                                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                                                                            {repo.description}
                                                                        </p>
                                                                        <div className="flex items-center gap-3 mt-2">
                                                                            <span className="flex items-center gap-1 text-xs text-amber-400">
                                                                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                                                                                    <path d="M12 2L15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2z"/>
                                                                                </svg>
                                                                                {repo.stars?.toLocaleString()}
                                                                            </span>
                                                                            {repo.language && (
                                                                                <span className="text-xs text-gray-500">{repo.language}</span>
                                                                            )}
                                                                            <span className="text-xs text-gray-600">{repo.owner?.name}</span>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </a>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-6">
                                                        <svg className="w-10 h-10 mx-auto text-gray-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                                        </svg>
                                                        <p className="text-gray-400 text-sm font-medium">No similar projects found</p>
                                                        <p className="text-gray-600 text-xs mt-1">Try clicking "Browse Similar Projects" again</p>
                                                        <a 
                                                            href={`https://github.com/search?q=${selectedProject?.githubTopics?.slice(0,2).join('+')}&type=repositories&s=stars&o=desc`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-1 mt-3 text-xs text-primary hover:text-white transition-colors"
                                                        >
                                                            Search manually on GitHub
                                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                            </svg>
                                                        </a>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Footer Actions */}
                                    <div className="p-6 border-t border-white/[0.06] flex flex-col sm:flex-row gap-3">
                                        <button 
                                            onClick={() => fetchSimilarProjects(selectedProject.githubTopics)}
                                            disabled={loadingSimilarProjects}
                                            className="flex-1 py-3 rounded-xl font-medium text-sm text-center
                                                bg-white/[0.05] border border-white/[0.1]
                                                text-gray-300 hover:bg-white/[0.08] hover:text-white
                                                transition-all duration-300 flex items-center justify-center gap-2
                                                disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {loadingSimilarProjects ? (
                                                <div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full"></div>
                                            ) : (
                                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                                                </svg>
                                            )}
                                            {showSimilarProjects ? 'Refresh Projects' : 'Browse Similar Projects'}
                                        </button>
                                        <button 
                                            onClick={() => {
                                                // Open AI tutor with project context
                                                setShowProjectModal(false);
                                                setShowSimilarProjects(false);
                                                setSimilarProjects([]);
                                                setShowAITutor(true);
                                                setTutorMessages([{
                                                    role: 'tutor',
                                                    content: `Great choice! Let's build the **${selectedProject.title}** project together.\n\n**Here's how we'll approach it:**\n\n1. **Setup & Architecture** - I'll help you design the system\n2. **Core Implementation** - We'll build each key feature\n3. **Interview Prep** - I'll quiz you on the concepts\n\nWhat would you like to start with? You can ask me:\n- "Help me set up the project structure"\n- "Explain ${selectedProject.techStack?.[0] || 'the tech stack'}"\n- "What are the best practices for this?"`
                                                }]);
                                            }}
                                            className="flex-1 py-3 rounded-xl font-medium text-sm
                                                bg-gradient-to-r from-primary to-purple-600
                                                text-white shadow-lg shadow-primary/25
                                                hover:shadow-primary/40 hover:scale-[1.02]
                                                transition-all duration-300 flex items-center justify-center gap-2"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                            </svg>
                                            Build with AI Tutor
                                        </button>
                                    </div>
                                </motion.div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* RESOURCES TAB */}
                    {activeTab === 'resources' && (
                        <div className="space-y-6">
                            {resourcesLoading ? (
                                <div className="flex items-center justify-center py-20">
                                    <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full"></div>
                                    <span className="ml-3 text-gray-500">Loading personalized resources...</span>
                                </div>
                            ) : additionalResources ? (
                                <>
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-lg font-semibold text-white/90">Learning Resources</h3>
                                        {additionalResources.meta?.personalized && (
                                            <span className="text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20 flex items-center gap-1.5">
                                                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                                                    <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                                                </svg>
                                                Personalized for {additionalResources.meta.role}
                                            </span>
                                        )}
                                    </div>
                                    <div className="grid md:grid-cols-3 gap-5">
                                        {/* Courses */}
                                        <div className="glass-card p-5">
                                            <h4 className="text-base font-semibold text-white/90 mb-4 flex items-center gap-2">
                                                <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                                </svg>
                                                Courses
                                            </h4>
                                            <div className="space-y-2">
                                                {additionalResources.courses?.map((course, i) => (
                                                    <a key={i} href={course.url} target="_blank" rel="noopener noreferrer"
                                                        className="block p-3 rounded-lg bg-white/[0.02] hover:bg-white/[0.05] transition-colors border border-white/[0.04]">
                                                        <p className="text-sm text-white/80">{course.title}</p>
                                                        <p className="text-xs text-gray-500 mt-1">{course.provider} • {course.level}</p>
                                                    </a>
                                                ))}
                                            </div>
                                        </div>
                                        {/* Tools */}
                                        <div className="glass-card p-5">
                                            <h4 className="text-base font-semibold text-white/90 mb-4 flex items-center gap-2">
                                                <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                </svg>
                                                Tools
                                            </h4>
                                            <div className="space-y-2">
                                                {additionalResources.tools?.map((tool, i) => (
                                                    <a key={i} href={tool.url} target="_blank" rel="noopener noreferrer"
                                                        className="block p-3 rounded-lg bg-white/[0.02] hover:bg-white/[0.05] transition-colors border border-white/[0.04]">
                                                        <p className="text-sm text-white/80">{tool.name}</p>
                                                        <p className="text-xs text-gray-500 mt-1">{tool.description}</p>
                                                    </a>
                                                ))}
                                            </div>
                                        </div>
                                        {/* Communities */}
                                        <div className="glass-card p-5">
                                            <h4 className="text-base font-semibold text-white/90 mb-4 flex items-center gap-2">
                                                <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                                </svg>
                                                Communities
                                            </h4>
                                            <div className="space-y-2">
                                                {additionalResources.communities?.map((community, i) => (
                                                    <a key={i} href={community.url} target="_blank" rel="noopener noreferrer"
                                                        className="block p-3 rounded-lg bg-white/[0.02] hover:bg-white/[0.05] transition-colors border border-white/[0.04]">
                                                        <p className="text-sm text-white/80">{community.name}</p>
                                                        <p className="text-xs text-gray-500 mt-1">{community.description}</p>
                                                    </a>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className="text-center py-20 text-gray-500">
                                    <p>No resources available. Try refreshing the page.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* QUIZ TAB */}
                    {activeTab === 'quiz' && (
                        <div className="max-w-2xl mx-auto">
                            <div className="glass-card p-6">
                                <div className="flex items-center justify-between mb-5">
                                    <h3 className="text-lg font-semibold text-white/90">Skill Assessment</h3>
                                    <span className="text-sm text-gray-500">
                                        Question {quizState.current + 1} of {quizQuestions.length}
                                    </span>
                                </div>

                                <div className="mb-5">
                                    <div className="h-1 bg-white/[0.04] rounded-full overflow-hidden">
                                        <div 
                                            className="h-full bg-primary/80 transition-all"
                                            style={{ width: `${((quizState.current + 1) / quizQuestions.length) * 100}%` }}
                                        />
                                    </div>
                                </div>

                                <p className="text-base text-white/80 mb-5">{quizQuestions[quizState.current].q}</p>

                                <div className="space-y-2">
                                    {quizQuestions[quizState.current].options.map((option, i) => (
                                        <button
                                            key={i}
                                            onClick={() => handleQuizAnswer(i)}
                                            disabled={quizState.answered}
                                            className={`w-full p-4 rounded-lg text-left transition-all text-sm ${
                                                quizState.answered
                                                    ? i === quizQuestions[quizState.current].correct
                                                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                                        : i === quizState.selectedAnswer
                                                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                                                            : 'bg-white/[0.02] border-white/[0.04] text-gray-600'
                                                    : 'bg-white/[0.02] border border-white/[0.06] text-white/70 hover:border-primary/30 hover:bg-white/[0.04]'
                                            } border`}
                                        >
                                            {option}
                                        </button>
                                    ))}
                                </div>

                                {quizState.answered && (
                                    <div className="mt-5 flex items-center justify-between pt-4 border-t border-white/[0.04]">
                                        <p className={`text-sm flex items-center gap-1.5 ${
                                            quizState.selectedAnswer === quizQuestions[quizState.current].correct 
                                                ? 'text-emerald-400' : 'text-rose-400'
                                        }`}>
                                            {quizState.selectedAnswer === quizQuestions[quizState.current].correct ? (
                                                <>
                                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                    </svg>
                                                    Correct!
                                                </>
                                            ) : (
                                                <>
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                    Incorrect
                                                </>
                                            )}
                                        </p>
                                        {quizState.current < quizQuestions.length - 1 ? (
                                            <button onClick={nextQuestion} className="bg-primary/90 text-white px-5 py-2 rounded-lg hover:bg-primary text-sm font-medium flex items-center gap-1">
                                                Next
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                                </svg>
                                            </button>
                                        ) : (
                                            <div className="text-right">
                                                <p className="text-white/80 mb-2 text-sm">Score: {quizState.score}/{quizQuestions.length}</p>
                                                <button onClick={resetQuiz} className="bg-primary/90 text-white px-5 py-2 rounded-lg hover:bg-primary text-sm font-medium">
                                                    Retry Quiz
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* BEST PRACTICES TAB */}
                    {activeTab === 'practices' && (
                        <div className="space-y-6">
                            <h3 className="text-lg font-semibold text-white/90">Best Practices for {data.role}</h3>
                            <div className="grid md:grid-cols-2 gap-3">
                                {bestPractices.map((practice, i) => (
                                    <div key={i} className="glass-card p-5 flex items-start gap-4">
                                        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                                            <svg className="w-4 h-4 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                        <p className="text-gray-400 text-sm leading-relaxed">{practice}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Action CTAs */}
                <div className="grid md:grid-cols-3 gap-4 mt-10">
                    {/* Start Learning with AI - NEW */}
                    <div className="glass-card p-6 flex items-center gap-5 md:col-span-3 bg-gradient-to-r from-primary/10 to-violet-500/10 border-primary/20">
                        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/20 to-violet-500/20 flex items-center justify-center flex-shrink-0">
                            <svg className="w-7 h-7 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                        </div>
                        <div className="flex-1">
                            <h3 className="text-lg font-semibold text-white mb-1">Start Learning with AI</h3>
                            <p className="text-gray-400 text-sm">Generate audio, mind maps, flashcards, reports & quizzes in your native language</p>
                        </div>
                        <button 
                            onClick={() => setShowAILearning(true)}
                            className="bg-gradient-to-r from-primary to-violet-500 hover:opacity-90 text-white font-medium py-3 px-6 rounded-xl transition-all text-sm shadow-lg shadow-primary/25"
                        >
                            Learn Now
                        </button>
                    </div>

                    <div className="glass-card p-6 flex items-center gap-5">
                        <div className="w-12 h-12 rounded-xl bg-[#7c7fff]/10 border border-[#7c7fff]/30 flex items-center justify-center flex-shrink-0">
                            <svg className="w-6 h-6 text-[#7c7fff]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                            </svg>
                        </div>
                        <div className="flex-1">
                            <h3 className="text-base font-semibold text-white/90 mb-1">Mock Interview</h3>
                            <p className="text-gray-500 text-sm">Practice with AI-powered questions</p>
                        </div>
                        <button 
                            onClick={() => setShowInterview(true)}
                            className="bg-[#7c7fff] hover:bg-[#6a6df0] text-white font-medium py-2.5 px-5 rounded-lg transition-colors text-sm"
                        >
                            Start
                        </button>
                    </div>
                    <div className="glass-card p-6 flex items-center gap-5">
                        <div className="w-12 h-12 rounded-xl bg-violet-500/10 border border-violet-500/30 flex items-center justify-center flex-shrink-0">
                            <svg className="w-6 h-6 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <div className="flex-1">
                            <h3 className="text-base font-semibold text-white/90 mb-1">AI Tutor</h3>
                            <p className="text-gray-500 text-sm">Get personalized help with any topic</p>
                        </div>
                        <button 
                            onClick={() => setShowAITutor(true)}
                            className="bg-violet-500/90 hover:bg-violet-500 text-white font-medium py-2.5 px-5 rounded-lg transition-colors text-sm"
                        >
                            Ask
                        </button>
                    </div>
                    <div className="glass-card p-6 flex items-center gap-5">
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
                            <svg className="w-6 h-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <div className="flex-1">
                            <h3 className="text-base font-semibold text-white/90 mb-1">Save Progress</h3>
                            <p className="text-gray-500 text-sm">Your progress is auto-saved locally</p>
                        </div>
                        <span className="text-emerald-400 text-sm font-medium">{overallProgress}% Done</span>
                    </div>
                </div>

                {/* AI Tutor Modal */}
                {showAITutor && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-[#12121a] rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col border border-white/[0.06]">
                            <div className="p-5 border-b border-white/[0.06] flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-violet-500/10 flex items-center justify-center">
                                        <svg className="w-5 h-5 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="text-base font-semibold text-white/90">AI Tutor</h3>
                                        <p className="text-xs text-gray-500">Ask anything about {data.role}</p>
                                    </div>
                                </div>
                                <button onClick={() => setShowAITutor(false)} className="text-gray-500 hover:text-white/80 p-1">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-5 space-y-4">
                                {tutorMessages.length === 0 && (
                                    <div className="text-center py-10">
                                        <div className="w-14 h-14 mx-auto rounded-xl bg-violet-500/10 flex items-center justify-center mb-4">
                                            <svg className="w-7 h-7 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11" />
                                            </svg>
                                        </div>
                                        <p className="text-gray-400 mb-4">Hi! Ask me anything about {data.role}</p>
                                        <div className="flex flex-wrap gap-2 justify-center">
                                            {['Explain this concept', 'Give me an example', 'What should I learn first?'].map((q, i) => (
                                                <button key={i} onClick={() => setTutorInput(q)} className="text-xs bg-white/[0.03] px-3 py-1.5 rounded-lg hover:bg-white/[0.06] text-gray-400 border border-white/[0.06]">
                                                    {q}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {tutorMessages.map((msg, i) => (
                                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[80%] p-3.5 rounded-xl ${
                                            msg.role === 'user' ? 'bg-primary/90 text-white' : 'bg-white/[0.04] text-white/80 border border-white/[0.06]'
                                        }`}>
                                            <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                        </div>
                                    </div>
                                ))}
                                {tutorLoading && (
                                    <div className="flex justify-start">
                                        <div className="bg-white/[0.04] p-4 rounded-xl border border-white/[0.06]">
                                            <div className="flex gap-1">
                                                <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce"></span>
                                                <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></span>
                                                <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <form onSubmit={sendTutorMessage} className="p-4 border-t border-white/[0.06] flex gap-3">
                                <input
                                    type="text"
                                    value={tutorInput}
                                    onChange={(e) => setTutorInput(e.target.value)}
                                    placeholder="Ask your question..."
                                    className="flex-1 bg-white/[0.03] border border-white/[0.06] rounded-lg px-4 py-3 text-white/80 placeholder-gray-600 focus:outline-none focus:border-primary/40 text-sm"
                                />
                                <button type="submit" disabled={tutorLoading} className="bg-primary/90 hover:bg-primary disabled:opacity-40 text-white font-medium px-5 rounded-lg text-sm">
                                    Send
                                </button>
                            </form>
                        </div>
                    </div>
                )}

                {/* Mock Interview Modal */}
                {showInterview && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-[#12121a] rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col border border-white/[0.06]">
                            <div className="p-5 border-b border-white/[0.06] flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                                        <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="text-base font-semibold text-white/90">Mock Interview</h3>
                                        <p className="text-xs text-gray-500">Role: {data.role}</p>
                                    </div>
                                </div>
                                <button onClick={() => { setShowInterview(false); setInterviewMessages([]); setInterviewStarted(false); }} className="text-gray-500 hover:text-white/80 p-1">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-5 space-y-4">
                                {!interviewStarted ? (
                                    <div className="text-center py-10">
                                        <div className="w-16 h-16 mx-auto rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                                            <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                                            </svg>
                                        </div>
                                        <h4 className="text-base font-semibold text-white/90 mb-2">Ready for your interview?</h4>
                                        <p className="text-gray-500 mb-6 max-w-md mx-auto text-sm">
                                            Practice technical and behavioral questions for <span className="text-primary">{data.role}</span>.
                                        </p>
                                        <button
                                            onClick={async () => {
                                                setInterviewStarted(true);
                                                setInterviewLoading(true);
                                                try {
                                                    const response = await careerAPI.chat(
                                                        `You are an expert interviewer. Start a mock interview for ${data.role}. Skills: ${data.skills.have.join(', ')}. Ask your first question. Be professional and encouraging.`
                                                    );
                                                    setInterviewMessages([{ role: 'interviewer', content: response.message }]);
                                                } catch {
                                                    setInterviewMessages([{ role: 'interviewer', content: `Let's begin! Tell me about your experience with ${data.skills.have[0] || 'programming'}.` }]);
                                                }
                                                setInterviewLoading(false);
                                            }}
                                            className="bg-primary/90 hover:bg-primary text-white font-medium py-2.5 px-6 rounded-lg text-sm"
                                        >
                                            Begin Interview
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        {interviewMessages.map((msg, i) => (
                                            <div key={i} className={`flex ${msg.role === 'candidate' ? 'justify-end' : 'justify-start'}`}>
                                                <div className={`max-w-[80%] p-3.5 rounded-xl ${
                                                    msg.role === 'candidate' ? 'bg-primary/90 text-white' : 'bg-white/[0.04] text-white/80 border border-white/[0.06]'
                                                }`}>
                                                    <p className="text-[10px] text-gray-400 mb-1 flex items-center gap-1">
                                                        {msg.role === 'candidate' ? (
                                                            <>
                                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                                </svg>
                                                                You
                                                            </>
                                                        ) : (
                                                            <>
                                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                                                                </svg>
                                                                Interviewer
                                                            </>
                                                        )}
                                                    </p>
                                                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                                </div>
                                            </div>
                                        ))}
                                        {interviewLoading && (
                                            <div className="flex justify-start">
                                                <div className="bg-white/[0.04] p-4 rounded-xl border border-white/[0.06]">
                                                    <div className="flex gap-1">
                                                        <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce"></span>
                                                        <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></span>
                                                        <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></span>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                            {interviewStarted && (
                                <form onSubmit={async (e) => {
                                    e.preventDefault();
                                    if (!interviewInput.trim() || interviewLoading) return;
                                    const userMessage = interviewInput.trim();
                                    setInterviewInput('');
                                    setInterviewMessages(prev => [...prev, { role: 'candidate', content: userMessage }]);
                                    setInterviewLoading(true);
                                    try {
                                        const context = interviewMessages.map(m => `${m.role}: ${m.content}`).join('\n');
                                        const response = await careerAPI.chat(
                                            `Interview for ${data.role}. Conversation:\n${context}\n\nCandidate: ${userMessage}\n\nProvide feedback and ask the next question. After 4-5 questions, summarize performance.`
                                        );
                                        setInterviewMessages(prev => [...prev, { role: 'interviewer', content: response.message }]);
                                    } catch {
                                        setInterviewMessages(prev => [...prev, { role: 'interviewer', content: 'Good answer! How do you handle challenging situations in a team?' }]);
                                    }
                                    setInterviewLoading(false);
                                }} className="p-4 border-t border-white/[0.06] flex gap-3">
                                    <input
                                        type="text"
                                        value={interviewInput}
                                        onChange={(e) => setInterviewInput(e.target.value)}
                                        placeholder="Type your answer..."
                                        className="flex-1 bg-white/[0.03] border border-white/[0.06] rounded-lg px-4 py-3 text-white/80 placeholder-gray-600 focus:outline-none focus:border-primary/40 text-sm"
                                        disabled={interviewLoading}
                                    />
                                    <button type="submit" disabled={interviewLoading || !interviewInput.trim()} className="bg-primary/90 hover:bg-primary disabled:opacity-40 text-white font-medium px-5 rounded-lg text-sm">
                                        Send
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                )}

                {/* AI Learning Modal */}
                <AILearningModal
                    isOpen={showAILearning}
                    onClose={() => setShowAILearning(false)}
                    suggestedTopics={[
                        ...data.skills.missing.slice(0, 3),
                        ...data.roadmap.slice(0, 2).map(w => w.title)
                    ]}
                />

            </div>
        </motion.section>
    );
};

export default RoadmapResult;
