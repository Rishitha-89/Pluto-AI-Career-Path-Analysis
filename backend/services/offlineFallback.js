/**
 * Offline Fallback Service
 * 
 * Provides intelligent career advice when all LLM providers are unavailable.
 * Uses a comprehensive rule-based system with pre-computed career data.
 */

// Comprehensive career database with real market data (2026)
const CAREER_DATABASE = {
    // Tech roles
    'full stack development': {
        role: 'Full Stack Developer',
        avgSalary: { usd: 125000, inr: 2500000 },
        demand: 92,
        growth: 15,
        requiredSkills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL', 'Git', 'REST APIs', 'HTML/CSS'],
        niceToHave: ['Docker', 'AWS/Azure', 'GraphQL', 'Redis', 'MongoDB', 'CI/CD'],
        certifications: ['AWS Certified Developer', 'Microsoft Certified: Azure Developer'],
        roadmap: [
            { week: 'Week 1-2', title: 'Frontend Mastery', desc: 'Deep dive into React 19, TypeScript, and modern state management (Zustand/Jotai)' },
            { week: 'Week 3-4', title: 'Backend Architecture', desc: 'Node.js patterns, Express/Fastify, database design, and ORM (Prisma)' },
            { week: 'Week 5-6', title: 'API Design & Testing', desc: 'RESTful best practices, GraphQL, Jest/Vitest, integration testing' },
            { week: 'Week 7-8', title: 'DevOps Essentials', desc: 'Docker, CI/CD with GitHub Actions, deployment strategies' },
            { week: 'Week 9-10', title: 'Cloud & Scaling', desc: 'AWS/Azure basics, serverless functions, caching strategies' },
            { week: 'Week 11-12', title: 'Capstone Project', desc: 'Build a production-ready full-stack application with all learned concepts' }
        ],
        resources: [
            { title: 'The Odin Project', type: 'course', url: 'https://theodinproject.com', provider: 'Free', rating: 4.8 },
            { title: 'Full Stack Open', type: 'course', url: 'https://fullstackopen.com', provider: 'University of Helsinki', rating: 4.9 },
            { title: 'JavaScript: The Good Parts', type: 'book', url: 'https://www.oreilly.com/library/view/javascript-the-good/9780596517748/', provider: "O'Reilly", rating: 4.5 },
            { title: 'Node.js Design Patterns', type: 'book', url: 'https://www.nodejsdesignpatterns.com/', provider: 'Packt', rating: 4.7 }
        ],
        alternativeRoles: ['Frontend Developer', 'Backend Developer', 'Software Engineer', 'DevOps Engineer'],
        interviewTopics: ['System Design', 'Data Structures', 'React Hooks', 'Node.js Event Loop', 'Database Optimization']
    },
    'data science & ai': {
        role: 'Data Scientist',
        avgSalary: { usd: 140000, inr: 2800000 },
        demand: 95,
        growth: 22,
        requiredSkills: ['Python', 'SQL', 'Statistics', 'Machine Learning', 'Pandas', 'NumPy', 'Scikit-learn', 'Data Visualization'],
        niceToHave: ['TensorFlow', 'PyTorch', 'Spark', 'AWS SageMaker', 'MLOps', 'Deep Learning'],
        certifications: ['Google Professional Data Engineer', 'AWS Machine Learning Specialty', 'Microsoft Azure Data Scientist'],
        roadmap: [
            { week: 'Week 1-2', title: 'Python & Statistics', desc: 'Advanced Python, probability, hypothesis testing, statistical inference' },
            { week: 'Week 3-4', title: 'Data Manipulation', desc: 'Pandas mastery, SQL optimization, data cleaning techniques' },
            { week: 'Week 5-6', title: 'Machine Learning', desc: 'Supervised/unsupervised learning, model selection, cross-validation' },
            { week: 'Week 7-8', title: 'Deep Learning', desc: 'Neural networks, CNNs, RNNs, transformers with PyTorch/TensorFlow' },
            { week: 'Week 9-10', title: 'MLOps & Deployment', desc: 'Model versioning, MLflow, containerization, API serving' },
            { week: 'Week 11-12', title: 'Capstone Project', desc: 'End-to-end ML project: data collection to production deployment' }
        ],
        resources: [
            { title: 'Fast.ai Practical Deep Learning', type: 'course', url: 'https://course.fast.ai', provider: 'fast.ai', rating: 4.9 },
            { title: 'Kaggle Learn', type: 'course', url: 'https://kaggle.com/learn', provider: 'Kaggle', rating: 4.7 },
            { title: 'Hands-On Machine Learning', type: 'book', url: 'https://www.oreilly.com/library/view/hands-on-machine-learning/9781098125967/', provider: "O'Reilly", rating: 4.8 },
            { title: 'StatQuest YouTube', type: 'video', url: 'https://youtube.com/statquest', provider: 'YouTube', rating: 4.9 }
        ],
        alternativeRoles: ['ML Engineer', 'Data Analyst', 'AI Research Scientist', 'Business Intelligence Analyst'],
        interviewTopics: ['A/B Testing', 'Feature Engineering', 'Model Interpretability', 'SQL Window Functions', 'Bias-Variance Tradeoff']
    },
    'machine learning': {
        role: 'Machine Learning Engineer',
        avgSalary: { usd: 155000, inr: 3100000 },
        demand: 94,
        growth: 28,
        requiredSkills: ['Python', 'TensorFlow', 'PyTorch', 'MLOps', 'Docker', 'Kubernetes', 'SQL', 'Mathematics'],
        niceToHave: ['Rust', 'CUDA', 'Distributed Computing', 'LLM Fine-tuning', 'RAG Systems'],
        certifications: ['TensorFlow Developer Certificate', 'AWS Machine Learning Specialty', 'Google ML Engineer'],
        roadmap: [
            { week: 'Week 1-2', title: 'Mathematical Foundations', desc: 'Linear algebra, calculus, probability theory for ML' },
            { week: 'Week 3-4', title: 'Classical ML', desc: 'Regression, classification, clustering, ensemble methods' },
            { week: 'Week 5-6', title: 'Deep Learning', desc: 'Neural architectures, backpropagation, optimization techniques' },
            { week: 'Week 7-8', title: 'NLP & Computer Vision', desc: 'Transformers, BERT, GPT, CNNs, object detection' },
            { week: 'Week 9-10', title: 'Production ML', desc: 'MLOps, model serving, monitoring, A/B testing' },
            { week: 'Week 11-12', title: 'Advanced Topics', desc: 'Reinforcement learning, generative AI, LLM applications' }
        ],
        resources: [
            { title: 'CS229 Machine Learning', type: 'course', url: 'https://cs229.stanford.edu', provider: 'Stanford', rating: 4.9 },
            { title: 'Deep Learning Specialization', type: 'course', url: 'https://coursera.org/specializations/deep-learning', provider: 'Coursera', rating: 4.8 },
            { title: 'Deep Learning Book', type: 'book', url: 'https://www.deeplearningbook.org', provider: 'MIT Press', rating: 4.7 }
        ],
        alternativeRoles: ['AI Engineer', 'Data Scientist', 'Research Scientist', 'MLOps Engineer'],
        interviewTopics: ['Gradient Descent', 'Attention Mechanisms', 'Model Compression', 'Distributed Training', 'RAG Architecture']
    },
    'cloud computing': {
        role: 'Cloud Solutions Architect',
        avgSalary: { usd: 165000, inr: 3300000 },
        demand: 90,
        growth: 18,
        requiredSkills: ['AWS', 'Azure', 'Terraform', 'Docker', 'Kubernetes', 'Networking', 'Security', 'Linux'],
        niceToHave: ['GCP', 'Pulumi', 'Ansible', 'Service Mesh', 'FinOps'],
        certifications: ['AWS Solutions Architect Professional', 'Azure Solutions Architect Expert', 'Google Cloud Professional Architect'],
        roadmap: [
            { week: 'Week 1-2', title: 'Cloud Fundamentals', desc: 'AWS/Azure core services, regions, availability zones, IAM' },
            { week: 'Week 3-4', title: 'Compute & Storage', desc: 'EC2, Lambda, S3, EBS, RDS, DynamoDB patterns' },
            { week: 'Week 5-6', title: 'Networking & Security', desc: 'VPC, subnets, security groups, WAF, encryption' },
            { week: 'Week 7-8', title: 'Infrastructure as Code', desc: 'Terraform/Pulumi, CloudFormation, GitOps practices' },
            { week: 'Week 9-10', title: 'Containers & Orchestration', desc: 'EKS/AKS, Helm charts, service mesh, monitoring' },
            { week: 'Week 11-12', title: 'Architecture Patterns', desc: 'Microservices, event-driven, multi-region, disaster recovery' }
        ],
        resources: [
            { title: 'AWS Certified Solutions Architect', type: 'certification', url: 'https://aws.amazon.com/certification/', provider: 'AWS', rating: 4.8 },
            { title: 'Cloud Guru', type: 'course', url: 'https://acloudguru.com', provider: 'Pluralsight', rating: 4.6 },
            { title: 'Designing Data-Intensive Applications', type: 'book', url: 'https://dataintensive.net', provider: "O'Reilly", rating: 4.9 }
        ],
        alternativeRoles: ['DevOps Engineer', 'SRE', 'Platform Engineer', 'Cloud Engineer'],
        interviewTopics: ['High Availability', 'Disaster Recovery', 'Cost Optimization', 'Security Best Practices', 'Microservices']
    },
    'cybersecurity': {
        role: 'Security Engineer',
        avgSalary: { usd: 145000, inr: 2900000 },
        demand: 96,
        growth: 25,
        requiredSkills: ['Network Security', 'Penetration Testing', 'SIEM', 'Linux', 'Python', 'Encryption', 'Compliance'],
        niceToHave: ['Reverse Engineering', 'Malware Analysis', 'Cloud Security', 'Zero Trust', 'Threat Hunting'],
        certifications: ['CISSP', 'CEH', 'OSCP', 'Security+', 'AWS Security Specialty'],
        roadmap: [
            { week: 'Week 1-2', title: 'Security Fundamentals', desc: 'CIA triad, threat modeling, risk assessment, security frameworks' },
            { week: 'Week 3-4', title: 'Network Security', desc: 'Firewalls, IDS/IPS, VPNs, network protocols, Wireshark' },
            { week: 'Week 5-6', title: 'Application Security', desc: 'OWASP Top 10, secure coding, vulnerability assessment' },
            { week: 'Week 7-8', title: 'Penetration Testing', desc: 'Reconnaissance, exploitation, post-exploitation, reporting' },
            { week: 'Week 9-10', title: 'Incident Response', desc: 'SIEM, forensics, threat hunting, incident handling' },
            { week: 'Week 11-12', title: 'Advanced Security', desc: 'Cloud security, DevSecOps, zero trust architecture' }
        ],
        resources: [
            { title: 'TryHackMe', type: 'course', url: 'https://tryhackme.com', provider: 'TryHackMe', rating: 4.8 },
            { title: 'HackTheBox', type: 'course', url: 'https://hackthebox.com', provider: 'HackTheBox', rating: 4.7 },
            { title: 'PortSwigger Web Security Academy', type: 'course', url: 'https://portswigger.net/web-security', provider: 'PortSwigger', rating: 4.9 }
        ],
        alternativeRoles: ['Penetration Tester', 'SOC Analyst', 'Security Architect', 'GRC Analyst'],
        interviewTopics: ['OWASP Top 10', 'Incident Response', 'Encryption', 'Zero Trust', 'Compliance Frameworks']
    },
    'devops engineering': {
        role: 'DevOps Engineer',
        avgSalary: { usd: 140000, inr: 2800000 },
        demand: 91,
        growth: 20,
        requiredSkills: ['Linux', 'Docker', 'Kubernetes', 'CI/CD', 'Terraform', 'Python/Bash', 'Git', 'Monitoring'],
        niceToHave: ['GitOps', 'Service Mesh', 'FinOps', 'Platform Engineering', 'Observability'],
        certifications: ['CKA', 'AWS DevOps Professional', 'HashiCorp Terraform Associate'],
        roadmap: [
            { week: 'Week 1-2', title: 'Linux & Scripting', desc: 'Advanced Linux administration, Bash, Python automation' },
            { week: 'Week 3-4', title: 'Containerization', desc: 'Docker deep dive, multi-stage builds, security scanning' },
            { week: 'Week 5-6', title: 'Kubernetes', desc: 'K8s architecture, deployments, services, Helm, operators' },
            { week: 'Week 7-8', title: 'CI/CD Pipelines', desc: 'GitHub Actions, ArgoCD, GitOps, deployment strategies' },
            { week: 'Week 9-10', title: 'Infrastructure as Code', desc: 'Terraform modules, state management, drift detection' },
            { week: 'Week 11-12', title: 'Observability', desc: 'Prometheus, Grafana, ELK stack, distributed tracing' }
        ],
        resources: [
            { title: 'DevOps Roadmap', type: 'guide', url: 'https://roadmap.sh/devops', provider: 'roadmap.sh', rating: 4.8 },
            { title: 'Kubernetes Documentation', type: 'docs', url: 'https://kubernetes.io/docs', provider: 'CNCF', rating: 4.7 },
            { title: 'The Phoenix Project', type: 'book', url: 'https://itrevolution.com/the-phoenix-project/', provider: 'IT Revolution', rating: 4.6 }
        ],
        alternativeRoles: ['SRE', 'Platform Engineer', 'Cloud Engineer', 'Infrastructure Engineer'],
        interviewTopics: ['CI/CD Best Practices', 'Container Security', 'Kubernetes Networking', 'Monitoring Strategy', 'Disaster Recovery']
    },
    'mobile development': {
        role: 'Mobile Developer',
        avgSalary: { usd: 130000, inr: 2600000 },
        demand: 85,
        growth: 12,
        requiredSkills: ['React Native', 'Flutter', 'Swift', 'Kotlin', 'JavaScript', 'REST APIs', 'Git'],
        niceToHave: ['SwiftUI', 'Jetpack Compose', 'Firebase', 'GraphQL', 'App Store Optimization'],
        certifications: ['Google Associate Android Developer', 'Meta React Native Developer'],
        roadmap: [
            { week: 'Week 1-2', title: 'Mobile Fundamentals', desc: 'Mobile UI/UX principles, platform guidelines, responsive design' },
            { week: 'Week 3-4', title: 'Cross-Platform Development', desc: 'React Native or Flutter fundamentals, state management' },
            { week: 'Week 5-6', title: 'Native Features', desc: 'Camera, location, push notifications, offline storage' },
            { week: 'Week 7-8', title: 'Backend Integration', desc: 'REST/GraphQL APIs, authentication, real-time sync' },
            { week: 'Week 9-10', title: 'Performance & Testing', desc: 'Optimization, testing strategies, crash reporting' },
            { week: 'Week 11-12', title: 'Publishing', desc: 'App Store/Play Store submission, CI/CD for mobile' }
        ],
        resources: [
            { title: 'React Native Documentation', type: 'docs', url: 'https://reactnative.dev', provider: 'Meta', rating: 4.6 },
            { title: 'Flutter Codelabs', type: 'course', url: 'https://flutter.dev/docs/codelabs', provider: 'Google', rating: 4.7 },
            { title: 'iOS Development (Stanford)', type: 'course', url: 'https://cs193p.sites.stanford.edu', provider: 'Stanford', rating: 4.8 }
        ],
        alternativeRoles: ['iOS Developer', 'Android Developer', 'Flutter Developer', 'Full Stack Developer'],
        interviewTopics: ['State Management', 'App Lifecycle', 'Performance Optimization', 'Native Modules', 'Testing Strategies']
    },
    'product management': {
        role: 'Product Manager',
        avgSalary: { usd: 150000, inr: 3000000 },
        demand: 88,
        growth: 16,
        requiredSkills: ['Product Strategy', 'User Research', 'Data Analysis', 'Agile/Scrum', 'Roadmapping', 'Stakeholder Management'],
        niceToHave: ['SQL', 'A/B Testing', 'Figma', 'Technical Background', 'Growth Hacking'],
        certifications: ['Product Management Certificate (PMC)', 'Scrum Product Owner (PSPO)', 'AIPMM Certified Product Manager'],
        roadmap: [
            { week: 'Week 1-2', title: 'PM Fundamentals', desc: 'Product thinking, strategy frameworks, market analysis' },
            { week: 'Week 3-4', title: 'User Research', desc: 'Customer interviews, personas, journey mapping, surveys' },
            { week: 'Week 5-6', title: 'Data-Driven PM', desc: 'Metrics, analytics, SQL basics, A/B testing' },
            { week: 'Week 7-8', title: 'Roadmapping', desc: 'Prioritization frameworks, OKRs, stakeholder communication' },
            { week: 'Week 9-10', title: 'Agile Practices', desc: 'Scrum, sprint planning, backlog management, user stories' },
            { week: 'Week 11-12', title: 'Product Launch', desc: 'Go-to-market strategy, launch planning, iteration' }
        ],
        resources: [
            { title: 'Product School', type: 'course', url: 'https://productschool.com', provider: 'Product School', rating: 4.6 },
            { title: 'Inspired by Marty Cagan', type: 'book', url: 'https://www.svpg.com/inspired-how-to-create-products-customers-love/', provider: 'SVPG', rating: 4.8 },
            { title: 'Reforge', type: 'course', url: 'https://reforge.com', provider: 'Reforge', rating: 4.7 }
        ],
        alternativeRoles: ['Technical PM', 'Product Owner', 'Growth PM', 'UX Designer'],
        interviewTopics: ['Product Sense', 'Metrics', 'Prioritization', 'Technical Trade-offs', 'Case Studies']
    },
    // Additional roles for dynamic matching
    'robotics engineering': {
        role: 'Robotics Engineer',
        avgSalary: { usd: 135000, inr: 2700000 },
        demand: 78,
        growth: 24,
        requiredSkills: ['Python', 'C++', 'ROS', 'Computer Vision', 'Control Systems', 'Embedded Systems', 'Linear Algebra'],
        niceToHave: ['SLAM', 'Deep Learning', 'Simulation (Gazebo)', 'FPGA', 'Real-time Systems'],
        certifications: ['ROS Developer Certificate', 'NVIDIA Robotics Certificate'],
        roadmap: [
            { week: 'Week 1-2', title: 'Robotics Fundamentals', desc: 'Kinematics, dynamics, coordinate systems, transformations' },
            { week: 'Week 3-4', title: 'ROS Framework', desc: 'ROS2 basics, nodes, topics, services, actions' },
            { week: 'Week 5-6', title: 'Perception', desc: 'Computer vision, sensor fusion, SLAM basics' },
            { week: 'Week 7-8', title: 'Control Systems', desc: 'PID controllers, motion planning, path planning' },
            { week: 'Week 9-10', title: 'Simulation', desc: 'Gazebo, Isaac Sim, digital twins' },
            { week: 'Week 11-12', title: 'Integration', desc: 'Full robot system integration project' }
        ],
        resources: [
            { title: 'Modern Robotics', type: 'course', url: 'https://coursera.org/specializations/modernrobotics', provider: 'Northwestern', rating: 4.8 },
            { title: 'ROS2 Documentation', type: 'docs', url: 'https://docs.ros.org/en/rolling/', provider: 'Open Robotics', rating: 4.5 }
        ],
        alternativeRoles: ['Automation Engineer', 'Embedded Systems Engineer', 'Computer Vision Engineer', 'Control Systems Engineer'],
        interviewTopics: ['Kinematics', 'SLAM', 'Motion Planning', 'Sensor Fusion', 'Real-time Systems']
    },
    'blockchain': {
        role: 'Blockchain Developer',
        avgSalary: { usd: 150000, inr: 3000000 },
        demand: 72,
        growth: 30,
        requiredSkills: ['Solidity', 'Ethereum', 'Smart Contracts', 'Web3.js', 'JavaScript', 'Cryptography'],
        niceToHave: ['Rust', 'Move', 'ZK Proofs', 'DeFi Protocols', 'Layer 2 Solutions'],
        certifications: ['Certified Blockchain Developer', 'ConsenSys Blockchain Developer'],
        roadmap: [
            { week: 'Week 1-2', title: 'Blockchain Basics', desc: 'Distributed systems, consensus mechanisms, cryptography' },
            { week: 'Week 3-4', title: 'Ethereum Development', desc: 'Solidity, Remix, Hardhat, testing smart contracts' },
            { week: 'Week 5-6', title: 'DApp Development', desc: 'Web3.js/ethers.js, wallet integration, frontend' },
            { week: 'Week 7-8', title: 'Security', desc: 'Common vulnerabilities, auditing, best practices' },
            { week: 'Week 9-10', title: 'Advanced Topics', desc: 'DeFi protocols, NFTs, Layer 2, cross-chain' },
            { week: 'Week 11-12', title: 'Capstone', desc: 'Build and deploy a full DApp' }
        ],
        resources: [
            { title: 'CryptoZombies', type: 'course', url: 'https://cryptozombies.io', provider: 'Loom Network', rating: 4.7 },
            { title: 'Solidity by Example', type: 'docs', url: 'https://solidity-by-example.org', provider: 'Community', rating: 4.6 }
        ],
        alternativeRoles: ['Smart Contract Developer', 'Web3 Developer', 'Protocol Engineer', 'Security Auditor'],
        interviewTopics: ['Consensus Mechanisms', 'Gas Optimization', 'Security Vulnerabilities', 'ERC Standards', 'MEV']
    },
    'game development': {
        role: 'Game Developer',
        avgSalary: { usd: 110000, inr: 2200000 },
        demand: 75,
        growth: 14,
        requiredSkills: ['Unity', 'C#', 'Game Design', '3D Math', 'Physics', 'Version Control'],
        niceToHave: ['Unreal Engine', 'C++', 'Shaders', 'Networking', 'AI for Games'],
        certifications: ['Unity Certified Developer', 'Unreal Engine Certification'],
        roadmap: [
            { week: 'Week 1-2', title: 'Game Development Basics', desc: 'Game loops, input handling, sprites, basic physics' },
            { week: 'Week 3-4', title: 'Unity Fundamentals', desc: 'Unity editor, scripting in C#, prefabs, scenes' },
            { week: 'Week 5-6', title: '2D Game Development', desc: 'Build a complete 2D game with animations and audio' },
            { week: 'Week 7-8', title: '3D Fundamentals', desc: '3D math, cameras, lighting, materials' },
            { week: 'Week 9-10', title: 'Advanced Topics', desc: 'AI, networking, optimization, shaders' },
            { week: 'Week 11-12', title: 'Portfolio Project', desc: 'Complete a polished game for your portfolio' }
        ],
        resources: [
            { title: 'Unity Learn', type: 'course', url: 'https://learn.unity.com', provider: 'Unity', rating: 4.6 },
            { title: 'Game Programming Patterns', type: 'book', url: 'https://gameprogrammingpatterns.com', provider: 'Bob Nystrom', rating: 4.8 }
        ],
        alternativeRoles: ['Unity Developer', 'Unreal Developer', 'Technical Artist', 'Game Designer'],
        interviewTopics: ['Game Loop', 'Optimization', 'Design Patterns', 'Physics', 'Networking']
    },
    'ui/ux design': {
        role: 'UX Designer',
        avgSalary: { usd: 115000, inr: 2300000 },
        demand: 86,
        growth: 15,
        requiredSkills: ['Figma', 'User Research', 'Wireframing', 'Prototyping', 'Design Systems', 'Usability Testing'],
        niceToHave: ['HTML/CSS', 'Motion Design', 'Accessibility', 'Data Analysis', 'Design Tokens'],
        certifications: ['Google UX Design Certificate', 'Nielsen Norman UX Certification'],
        roadmap: [
            { week: 'Week 1-2', title: 'UX Fundamentals', desc: 'Design thinking, user-centered design, research methods' },
            { week: 'Week 3-4', title: 'User Research', desc: 'Interviews, surveys, personas, journey mapping' },
            { week: 'Week 5-6', title: 'Design Tools', desc: 'Figma mastery, components, auto-layout, prototyping' },
            { week: 'Week 7-8', title: 'Visual Design', desc: 'Typography, color theory, layout, design systems' },
            { week: 'Week 9-10', title: 'Usability', desc: 'Usability testing, accessibility, iteration' },
            { week: 'Week 11-12', title: 'Portfolio', desc: 'Build 3 case studies demonstrating your process' }
        ],
        resources: [
            { title: 'Google UX Design', type: 'certification', url: 'https://grow.google/certificates/ux-design/', provider: 'Google', rating: 4.7 },
            { title: "Don't Make Me Think", type: 'book', url: 'https://sensible.com/dont-make-me-think/', provider: 'Steve Krug', rating: 4.8 }
        ],
        alternativeRoles: ['Product Designer', 'UI Designer', 'Interaction Designer', 'Design Lead'],
        interviewTopics: ['Design Process', 'User Research', 'Usability', 'Design Critique', 'Portfolio Review']
    },
    'backend development': {
        role: 'Backend Developer',
        avgSalary: { usd: 135000, inr: 2700000 },
        demand: 90,
        growth: 14,
        requiredSkills: ['Node.js', 'Python', 'SQL', 'REST APIs', 'Databases', 'Git', 'Linux'],
        niceToHave: ['Go', 'Rust', 'GraphQL', 'Message Queues', 'Microservices'],
        certifications: ['AWS Developer Associate', 'MongoDB Developer'],
        roadmap: [
            { week: 'Week 1-2', title: 'Server Fundamentals', desc: 'HTTP, REST principles, API design best practices' },
            { week: 'Week 3-4', title: 'Database Mastery', desc: 'SQL optimization, NoSQL, data modeling, indexing' },
            { week: 'Week 5-6', title: 'Authentication & Security', desc: 'JWT, OAuth, encryption, security best practices' },
            { week: 'Week 7-8', title: 'Scalability', desc: 'Caching, load balancing, horizontal scaling' },
            { week: 'Week 9-10', title: 'Microservices', desc: 'Service decomposition, message queues, API gateways' },
            { week: 'Week 11-12', title: 'Production Readiness', desc: 'Monitoring, logging, deployment strategies' }
        ],
        resources: [
            { title: 'Backend Roadmap', type: 'guide', url: 'https://roadmap.sh/backend', provider: 'roadmap.sh', rating: 4.8 },
            { title: 'System Design Primer', type: 'guide', url: 'https://github.com/donnemartin/system-design-primer', provider: 'GitHub', rating: 4.9 }
        ],
        alternativeRoles: ['API Developer', 'Full Stack Developer', 'Platform Engineer', 'Database Administrator'],
        interviewTopics: ['System Design', 'Database Optimization', 'API Design', 'Caching Strategies', 'Security']
    }
};

// Skill synonyms for better matching
const SKILL_SYNONYMS = {
    'js': 'javascript',
    'ts': 'typescript',
    'py': 'python',
    'node': 'node.js',
    'nodejs': 'node.js',
    'react.js': 'react',
    'reactjs': 'react',
    'vue.js': 'vue',
    'vuejs': 'vue',
    'angular.js': 'angular',
    'angularjs': 'angular',
    'postgres': 'postgresql',
    'ml': 'machine learning',
    'ai': 'artificial intelligence',
    'dl': 'deep learning',
    'nlp': 'natural language processing',
    'cv': 'computer vision',
    'k8s': 'kubernetes',
    'tf': 'tensorflow',
    'aws': 'amazon web services',
    'gcp': 'google cloud platform'
};

// Skill categories for classification
const SKILL_CATEGORIES = {
    programming: ['javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'rust', 'ruby', 'php', 'swift', 'kotlin'],
    frontend: ['react', 'vue', 'angular', 'svelte', 'html', 'css', 'tailwind', 'sass', 'webpack', 'vite'],
    backend: ['node.js', 'express', 'django', 'flask', 'fastapi', 'spring', 'rails', 'laravel', '.net'],
    database: ['sql', 'postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch', 'dynamodb', 'cassandra'],
    cloud: ['aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'serverless'],
    devops: ['ci/cd', 'jenkins', 'github actions', 'gitlab ci', 'ansible', 'prometheus', 'grafana'],
    data: ['pandas', 'numpy', 'spark', 'hadoop', 'airflow', 'dbt', 'tableau', 'power bi'],
    ml: ['tensorflow', 'pytorch', 'scikit-learn', 'keras', 'opencv', 'huggingface', 'mlflow'],
    security: ['penetration testing', 'owasp', 'encryption', 'authentication', 'compliance']
};

/**
 * Normalize a skill name for matching
 */
function normalizeSkill(skill) {
    const lower = skill.toLowerCase().trim();
    return SKILL_SYNONYMS[lower] || lower;
}

/**
 * Calculate skill match percentage
 */
function calculateSkillMatch(userSkills, requiredSkills, niceToHaveSkills) {
    const normalizedUserSkills = userSkills.map(normalizeSkill);

    let requiredMatches = 0;
    let niceToHaveMatches = 0;

    for (const skill of requiredSkills) {
        if (normalizedUserSkills.includes(normalizeSkill(skill))) {
            requiredMatches++;
        }
    }

    for (const skill of niceToHaveSkills) {
        if (normalizedUserSkills.includes(normalizeSkill(skill))) {
            niceToHaveMatches++;
        }
    }

    // Required skills count for 70%, nice-to-have for 30%
    const requiredScore = (requiredMatches / requiredSkills.length) * 70;
    const niceToHaveScore = (niceToHaveMatches / niceToHaveSkills.length) * 30;

    return Math.round(requiredScore + niceToHaveScore);
}

/**
 * Find best matching career path
 */
function findBestCareerMatch(userSkills, interests) {
    const normalizedInterest = interests.toLowerCase().trim();
    let bestMatch = null;
    let bestScore = 0;

    // First try exact match on interest
    for (const [key, career] of Object.entries(CAREER_DATABASE)) {
        if (normalizedInterest.includes(key) || key.includes(normalizedInterest)) {
            const score = calculateSkillMatch(userSkills, career.requiredSkills, career.niceToHave);
            if (score > bestScore || !bestMatch) {
                bestMatch = career;
                bestScore = Math.max(score, 50); // Minimum 50% for interest match
            }
        }
    }

    // If no interest match, find based on skills
    if (!bestMatch) {
        for (const [key, career] of Object.entries(CAREER_DATABASE)) {
            const score = calculateSkillMatch(userSkills, career.requiredSkills, career.niceToHave);
            if (score > bestScore) {
                bestMatch = career;
                bestScore = score;
            }
        }
    }

    // Default to full stack if nothing matches
    if (!bestMatch) {
        bestMatch = CAREER_DATABASE['full stack development'];
        bestScore = 40;
    }

    return { career: bestMatch, matchScore: bestScore };
}

/**
 * Identify missing and existing skills
 */
function analyzeSkillGaps(userSkills, career) {
    const normalizedUserSkills = userSkills.map(normalizeSkill);

    const have = [];
    const missing = [];

    for (const skill of career.requiredSkills) {
        if (normalizedUserSkills.includes(normalizeSkill(skill))) {
            have.push(skill);
        } else {
            missing.push(skill);
        }
    }

    // Also check nice-to-have
    const advancedHave = [];
    const advancedMissing = [];

    for (const skill of career.niceToHave) {
        if (normalizedUserSkills.includes(normalizeSkill(skill))) {
            advancedHave.push(skill);
        } else {
            advancedMissing.push(skill);
        }
    }

    return {
        have: [...have, ...advancedHave],
        missing: missing.slice(0, 6), // Top 6 missing required skills
        advanced: advancedMissing.slice(0, 4) // Top 4 advanced skills to consider
    };
}

/**
 * Generate offline career analysis
 * This is the main fallback function when LLMs are unavailable
 */
function generateOfflineAnalysis(profileData) {
    const skillsList = (profileData.skills || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

    const interests = profileData.interests || 'Full Stack Development';

    // Find best career match
    const { career, matchScore } = findBestCareerMatch(skillsList, interests);

    // Analyze skill gaps
    const skillGaps = analyzeSkillGaps(skillsList, career);

    // Generate personalized summary
    const summary = generateSummary(profileData.name, skillsList, career, matchScore);

    return {
        role: career.role,
        matchScore: matchScore,
        summary: summary,
        skills: {
            have: skillGaps.have.length > 0 ? skillGaps.have : ['Problem Solving', 'Communication'],
            missing: skillGaps.missing,
            advanced: skillGaps.advanced
        },
        roadmap: career.roadmap,
        resources: career.resources,
        alternativeRoles: career.alternativeRoles,
        marketData: {
            avgSalary: career.avgSalary,
            demand: career.demand,
            growth: career.growth
        },
        interviewTopics: career.interviewTopics,
        certifications: career.certifications,
        _meta: {
            provider: 'offline-fallback',
            providerId: 'rule-based-engine',
            message: 'Generated using offline career database (LLM unavailable)'
        }
    };
}

/**
 * Generate personalized summary
 */
function generateSummary(name, skills, career, matchScore) {
    const userName = name || 'User';
    const skillCount = skills.length;

    if (matchScore >= 80) {
        return `Great news, ${userName}! Your skills in ${skills.slice(0, 3).join(', ')} align excellently with ${career.role} roles. You're well-positioned to land a role with minimal upskilling needed.`;
    } else if (matchScore >= 60) {
        return `${userName}, you have a solid foundation for ${career.role} with your ${skillCount > 0 ? skills.slice(0, 2).join(' and ') : 'current'} skills. Focus on the missing skills in your roadmap to become highly competitive.`;
    } else if (matchScore >= 40) {
        return `${userName}, transitioning to ${career.role} is achievable! While you'll need to develop several key skills, your background provides a good starting point. Follow the structured roadmap below.`;
    } else {
        return `${userName}, ${career.role} is an exciting career choice! This roadmap will guide you from fundamentals to job-ready. Expect 3-6 months of dedicated learning to become competitive.`;
    }
}

/**
 * Get all available career paths (for dynamic dropdown)
 */
function getAvailableCareerPaths() {
    return Object.entries(CAREER_DATABASE).map(([key, career]) => ({
        id: key,
        name: career.role,
        demand: career.demand,
        growth: career.growth,
        avgSalary: career.avgSalary
    }));
}

/**
 * Get career details by ID
 */
function getCareerDetails(careerId) {
    return CAREER_DATABASE[careerId] || null;
}

module.exports = {
    generateOfflineAnalysis,
    findBestCareerMatch,
    analyzeSkillGaps,
    calculateSkillMatch,
    getAvailableCareerPaths,
    getCareerDetails,
    CAREER_DATABASE,
    SKILL_CATEGORIES
};
