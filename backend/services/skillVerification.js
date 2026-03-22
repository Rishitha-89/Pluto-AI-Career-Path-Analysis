/**
 * Skill Verification Service
 * 
 * Provides skill assessment challenges to validate claimed skills.
 * Generates coding challenges, MCQs, and practical exercises.
 */

// Skill challenges database
const SKILL_CHALLENGES = {
    javascript: {
        name: 'JavaScript',
        levels: {
            beginner: [
                {
                    type: 'mcq',
                    question: 'What is the output of: console.log(typeof null)?',
                    options: ['null', 'undefined', 'object', 'string'],
                    answer: 2,
                    explanation: 'In JavaScript, typeof null returns "object" due to a historical bug that was never fixed.'
                },
                {
                    type: 'mcq',
                    question: 'Which method adds an element to the end of an array?',
                    options: ['unshift()', 'push()', 'pop()', 'shift()'],
                    answer: 1,
                    explanation: 'push() adds elements to the end, unshift() adds to the beginning.'
                },
                {
                    type: 'code',
                    question: 'Write a function that returns the sum of two numbers.',
                    starterCode: 'function sum(a, b) {\n  // Your code here\n}',
                    testCases: [
                        { input: [2, 3], expected: 5 },
                        { input: [-1, 1], expected: 0 },
                        { input: [0, 0], expected: 0 }
                    ],
                    solution: 'function sum(a, b) {\n  return a + b;\n}'
                }
            ],
            intermediate: [
                {
                    type: 'mcq',
                    question: 'What is the output of: [1, 2, 3].map(num => num * 2).filter(num => num > 2)?',
                    options: ['[2, 4, 6]', '[4, 6]', '[2, 3]', '[1, 2, 3]'],
                    answer: 1,
                    explanation: 'First map doubles: [2, 4, 6], then filter keeps values > 2: [4, 6]'
                },
                {
                    type: 'mcq',
                    question: 'What does the "this" keyword refer to in an arrow function?',
                    options: ['The global object', 'The object that called the function', 'The lexical scope', 'undefined'],
                    answer: 2,
                    explanation: 'Arrow functions do not have their own "this", they inherit it from the enclosing scope.'
                },
                {
                    type: 'code',
                    question: 'Implement a debounce function that delays execution until after wait milliseconds.',
                    starterCode: 'function debounce(func, wait) {\n  // Your code here\n}',
                    testCases: [],
                    solution: 'function debounce(func, wait) {\n  let timeout;\n  return function(...args) {\n    clearTimeout(timeout);\n    timeout = setTimeout(() => func.apply(this, args), wait);\n  };\n}'
                }
            ],
            advanced: [
                {
                    type: 'mcq',
                    question: 'What is the Event Loop in JavaScript?',
                    options: [
                        'A loop that iterates over events',
                        'A mechanism that handles asynchronous callbacks',
                        'A type of for loop',
                        'A DOM event handler'
                    ],
                    answer: 1,
                    explanation: 'The Event Loop is responsible for executing code, collecting and processing events, and executing queued sub-tasks.'
                },
                {
                    type: 'code',
                    question: 'Implement a function that deep clones an object (handling nested objects, arrays, dates).',
                    starterCode: 'function deepClone(obj) {\n  // Your code here\n}',
                    testCases: [],
                    solution: 'function deepClone(obj) {\n  if (obj === null || typeof obj !== "object") return obj;\n  if (obj instanceof Date) return new Date(obj);\n  if (obj instanceof Array) return obj.map(item => deepClone(item));\n  const cloned = {};\n  for (const key in obj) {\n    if (obj.hasOwnProperty(key)) {\n      cloned[key] = deepClone(obj[key]);\n    }\n  }\n  return cloned;\n}'
                }
            ]
        }
    },
    react: {
        name: 'React',
        levels: {
            beginner: [
                {
                    type: 'mcq',
                    question: 'What is JSX?',
                    options: [
                        'A JavaScript framework',
                        'A syntax extension for JavaScript',
                        'A CSS preprocessor',
                        'A testing library'
                    ],
                    answer: 1,
                    explanation: 'JSX is a syntax extension that allows you to write HTML-like code in JavaScript.'
                },
                {
                    type: 'mcq',
                    question: 'How do you pass data from parent to child component?',
                    options: ['Using state', 'Using props', 'Using context', 'Using refs'],
                    answer: 1,
                    explanation: 'Props are used to pass data from parent to child components.'
                }
            ],
            intermediate: [
                {
                    type: 'mcq',
                    question: 'When should you use useMemo?',
                    options: [
                        'For every computed value',
                        'For expensive computations that should be memoized',
                        'For all state updates',
                        'For API calls'
                    ],
                    answer: 1,
                    explanation: 'useMemo should be used for expensive computations to avoid recalculating on every render.'
                },
                {
                    type: 'mcq',
                    question: 'What is the purpose of the useEffect cleanup function?',
                    options: [
                        'To clear console logs',
                        'To unsubscribe from subscriptions and clean up resources',
                        'To reset state',
                        'To trigger re-renders'
                    ],
                    answer: 1,
                    explanation: 'The cleanup function prevents memory leaks by cleaning up subscriptions, timers, etc.'
                },
                {
                    type: 'code',
                    question: 'Create a custom hook useLocalStorage that syncs state with localStorage.',
                    starterCode: 'function useLocalStorage(key, initialValue) {\n  // Your code here\n}',
                    testCases: [],
                    solution: 'function useLocalStorage(key, initialValue) {\n  const [value, setValue] = useState(() => {\n    const stored = localStorage.getItem(key);\n    return stored ? JSON.parse(stored) : initialValue;\n  });\n  useEffect(() => {\n    localStorage.setItem(key, JSON.stringify(value));\n  }, [key, value]);\n  return [value, setValue];\n}'
                }
            ],
            advanced: [
                {
                    type: 'mcq',
                    question: 'How does React\'s reconciliation algorithm work?',
                    options: [
                        'It re-renders the entire DOM',
                        'It uses a virtual DOM and diffing algorithm',
                        'It directly manipulates the browser DOM',
                        'It uses web workers'
                    ],
                    answer: 1,
                    explanation: 'React uses a virtual DOM and a diffing algorithm to minimize actual DOM updates.'
                },
                {
                    type: 'code',
                    question: 'Implement a HOC (Higher Order Component) that adds loading state to any component.',
                    starterCode: 'function withLoading(WrappedComponent) {\n  // Your code here\n}',
                    testCases: [],
                    solution: 'function withLoading(WrappedComponent) {\n  return function WithLoadingComponent({ isLoading, ...props }) {\n    if (isLoading) return <div>Loading...</div>;\n    return <WrappedComponent {...props} />;\n  };\n}'
                }
            ]
        }
    },
    python: {
        name: 'Python',
        levels: {
            beginner: [
                {
                    type: 'mcq',
                    question: 'What is the output of: print(list(range(5)))?',
                    options: ['[1, 2, 3, 4, 5]', '[0, 1, 2, 3, 4]', '[0, 1, 2, 3, 4, 5]', '[1, 2, 3, 4]'],
                    answer: 1,
                    explanation: 'range(5) generates numbers from 0 to 4 (5 is exclusive).'
                },
                {
                    type: 'mcq',
                    question: 'Which of these is immutable in Python?',
                    options: ['List', 'Dictionary', 'Set', 'Tuple'],
                    answer: 3,
                    explanation: 'Tuples are immutable - their elements cannot be changed after creation.'
                },
                {
                    type: 'code',
                    question: 'Write a function that reverses a string.',
                    starterCode: 'def reverse_string(s):\n    # Your code here\n    pass',
                    testCases: [
                        { input: ['hello'], expected: 'olleh' },
                        { input: ['Python'], expected: 'nohtyP' }
                    ],
                    solution: 'def reverse_string(s):\n    return s[::-1]'
                }
            ],
            intermediate: [
                {
                    type: 'mcq',
                    question: 'What is a decorator in Python?',
                    options: [
                        'A design pattern for UI',
                        'A function that modifies another function',
                        'A class attribute',
                        'A type of loop'
                    ],
                    answer: 1,
                    explanation: 'Decorators are functions that modify the behavior of other functions.'
                },
                {
                    type: 'mcq',
                    question: 'What is the difference between __init__ and __new__?',
                    options: [
                        'They are the same',
                        '__new__ creates instance, __init__ initializes it',
                        '__init__ creates instance, __new__ initializes it',
                        '__new__ is deprecated'
                    ],
                    answer: 1,
                    explanation: '__new__ creates and returns the instance, __init__ initializes the already created instance.'
                },
                {
                    type: 'code',
                    question: 'Implement a context manager for timing code execution.',
                    starterCode: 'class Timer:\n    # Your code here\n    pass',
                    testCases: [],
                    solution: 'class Timer:\n    def __enter__(self):\n        self.start = time.time()\n        return self\n    def __exit__(self, *args):\n        self.elapsed = time.time() - self.start'
                }
            ],
            advanced: [
                {
                    type: 'mcq',
                    question: 'What is the Global Interpreter Lock (GIL)?',
                    options: [
                        'A security feature',
                        'A mutex that prevents multiple threads from executing Python bytecode simultaneously',
                        'A memory management tool',
                        'A debugging feature'
                    ],
                    answer: 1,
                    explanation: 'The GIL ensures only one thread executes Python bytecode at a time, affecting multi-threaded CPU-bound programs.'
                },
                {
                    type: 'code',
                    question: 'Implement an LRU Cache using OrderedDict.',
                    starterCode: 'class LRUCache:\n    def __init__(self, capacity):\n        # Your code here\n        pass\n    def get(self, key):\n        pass\n    def put(self, key, value):\n        pass',
                    testCases: [],
                    solution: 'class LRUCache:\n    def __init__(self, capacity):\n        self.cache = OrderedDict()\n        self.capacity = capacity\n    def get(self, key):\n        if key not in self.cache: return -1\n        self.cache.move_to_end(key)\n        return self.cache[key]\n    def put(self, key, value):\n        if key in self.cache:\n            self.cache.move_to_end(key)\n        self.cache[key] = value\n        if len(self.cache) > self.capacity:\n            self.cache.popitem(last=False)'
                }
            ]
        }
    },
    sql: {
        name: 'SQL',
        levels: {
            beginner: [
                {
                    type: 'mcq',
                    question: 'What does SQL stand for?',
                    options: ['Structured Question Language', 'Structured Query Language', 'Simple Query Language', 'Standard Query Language'],
                    answer: 1,
                    explanation: 'SQL stands for Structured Query Language.'
                },
                {
                    type: 'mcq',
                    question: 'Which clause is used to filter rows?',
                    options: ['SELECT', 'FROM', 'WHERE', 'ORDER BY'],
                    answer: 2,
                    explanation: 'WHERE clause filters rows based on conditions.'
                },
                {
                    type: 'code',
                    question: 'Write a query to select all columns from a "users" table where age > 18.',
                    starterCode: '-- Write your query here',
                    testCases: [],
                    solution: 'SELECT * FROM users WHERE age > 18;'
                }
            ],
            intermediate: [
                {
                    type: 'mcq',
                    question: 'What is the difference between INNER JOIN and LEFT JOIN?',
                    options: [
                        'They are the same',
                        'INNER JOIN returns only matching rows, LEFT JOIN returns all left table rows',
                        'LEFT JOIN is faster',
                        'INNER JOIN returns all rows'
                    ],
                    answer: 1,
                    explanation: 'INNER JOIN returns only matching rows from both tables, LEFT JOIN returns all rows from the left table.'
                },
                {
                    type: 'code',
                    question: 'Write a query to find the second highest salary from an "employees" table.',
                    starterCode: '-- Write your query here',
                    testCases: [],
                    solution: 'SELECT DISTINCT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 1;'
                }
            ],
            advanced: [
                {
                    type: 'mcq',
                    question: 'What is a window function in SQL?',
                    options: [
                        'A function that opens windows',
                        'A function that performs calculations across a set of rows related to the current row',
                        'A subquery type',
                        'A stored procedure'
                    ],
                    answer: 1,
                    explanation: 'Window functions perform calculations across a set of rows while keeping individual rows intact.'
                },
                {
                    type: 'code',
                    question: 'Write a query using window functions to rank employees by salary within each department.',
                    starterCode: '-- Write your query here',
                    testCases: [],
                    solution: 'SELECT name, department, salary, RANK() OVER (PARTITION BY department ORDER BY salary DESC) as rank FROM employees;'
                }
            ]
        }
    },
    typescript: {
        name: 'TypeScript',
        levels: {
            beginner: [
                {
                    type: 'mcq',
                    question: 'What is TypeScript?',
                    options: [
                        'A new programming language',
                        'A typed superset of JavaScript',
                        'A testing framework',
                        'A CSS framework'
                    ],
                    answer: 1,
                    explanation: 'TypeScript is a typed superset of JavaScript that compiles to plain JavaScript.'
                },
                {
                    type: 'mcq',
                    question: 'How do you define a string type variable?',
                    options: ['let x: String', 'let x: string', 'let x = string', 'string let x'],
                    answer: 1,
                    explanation: 'Use lowercase "string" for primitive type annotation.'
                }
            ],
            intermediate: [
                {
                    type: 'mcq',
                    question: 'What is the difference between "interface" and "type"?',
                    options: [
                        'They are identical',
                        'Interfaces can be extended, types use intersection',
                        'Types are faster',
                        'Interfaces are deprecated'
                    ],
                    answer: 1,
                    explanation: 'Interfaces use extends for inheritance, types use & for intersection. Interfaces can be augmented, types cannot.'
                },
                {
                    type: 'code',
                    question: 'Create a generic function that returns the first element of an array.',
                    starterCode: 'function first<T>(arr: T[]): T | undefined {\n  // Your code here\n}',
                    testCases: [],
                    solution: 'function first<T>(arr: T[]): T | undefined {\n  return arr[0];\n}'
                }
            ],
            advanced: [
                {
                    type: 'mcq',
                    question: 'What are conditional types in TypeScript?',
                    options: [
                        'Types that depend on if statements',
                        'Types that select based on a condition using extends',
                        'Runtime type checks',
                        'Boolean types'
                    ],
                    answer: 1,
                    explanation: 'Conditional types use T extends U ? X : Y syntax to select types based on conditions.'
                },
                {
                    type: 'code',
                    question: 'Implement a DeepReadonly<T> utility type that makes all nested properties readonly.',
                    starterCode: 'type DeepReadonly<T> = // Your code here',
                    testCases: [],
                    solution: 'type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;'
                }
            ]
        }
    },
    'node.js': {
        name: 'Node.js',
        levels: {
            beginner: [
                {
                    type: 'mcq',
                    question: 'What is Node.js?',
                    options: [
                        'A JavaScript framework',
                        'A JavaScript runtime built on Chrome\'s V8 engine',
                        'A database',
                        'A web browser'
                    ],
                    answer: 1,
                    explanation: 'Node.js is a JavaScript runtime that allows running JavaScript on the server.'
                },
                {
                    type: 'mcq',
                    question: 'Which module is used to create an HTTP server?',
                    options: ['fs', 'http', 'path', 'url'],
                    answer: 1,
                    explanation: 'The http module provides methods to create HTTP servers and make requests.'
                }
            ],
            intermediate: [
                {
                    type: 'mcq',
                    question: 'What is the Event Loop in Node.js?',
                    options: [
                        'A for loop for events',
                        'The mechanism that handles asynchronous operations',
                        'A module for event handling',
                        'A debugging tool'
                    ],
                    answer: 1,
                    explanation: 'The Event Loop handles async operations by offloading them and executing callbacks when ready.'
                },
                {
                    type: 'code',
                    question: 'Create an Express middleware that logs request method and URL.',
                    starterCode: 'function logger(req, res, next) {\n  // Your code here\n}',
                    testCases: [],
                    solution: 'function logger(req, res, next) {\n  console.log(`${req.method} ${req.url}`);\n  next();\n}'
                }
            ],
            advanced: [
                {
                    type: 'mcq',
                    question: 'How does the libuv thread pool work in Node.js?',
                    options: [
                        'All operations use threads',
                        'CPU-intensive async operations are offloaded to a thread pool',
                        'There is no thread pool',
                        'Only HTTP requests use threads'
                    ],
                    answer: 1,
                    explanation: 'libuv uses a thread pool (default 4 threads) for CPU-intensive operations like fs, crypto, and dns.'
                }
            ]
        }
    },
    docker: {
        name: 'Docker',
        levels: {
            beginner: [
                {
                    type: 'mcq',
                    question: 'What is a Docker container?',
                    options: [
                        'A virtual machine',
                        'A lightweight, standalone executable package',
                        'A type of database',
                        'A programming language'
                    ],
                    answer: 1,
                    explanation: 'A container is a lightweight, standalone package that includes everything needed to run an application.'
                },
                {
                    type: 'mcq',
                    question: 'What is the difference between an image and a container?',
                    options: [
                        'They are the same',
                        'An image is a template, a container is a running instance',
                        'A container is a template, an image is a running instance',
                        'Images are for Windows only'
                    ],
                    answer: 1,
                    explanation: 'An image is a read-only template, a container is a running instance of an image.'
                }
            ],
            intermediate: [
                {
                    type: 'mcq',
                    question: 'What is Docker Compose used for?',
                    options: [
                        'Writing Dockerfiles',
                        'Defining and running multi-container applications',
                        'Building images',
                        'Managing Docker Hub'
                    ],
                    answer: 1,
                    explanation: 'Docker Compose is used to define and run multi-container Docker applications using a YAML file.'
                },
                {
                    type: 'code',
                    question: 'Write a Dockerfile for a Node.js application.',
                    starterCode: '# Write your Dockerfile here',
                    testCases: [],
                    solution: 'FROM node:18-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nEXPOSE 3000\nCMD ["node", "index.js"]'
                }
            ],
            advanced: [
                {
                    type: 'mcq',
                    question: 'What is a multi-stage Docker build?',
                    options: [
                        'Building multiple containers',
                        'Using multiple FROM statements to create smaller final images',
                        'Running multiple commands',
                        'Building for multiple platforms'
                    ],
                    answer: 1,
                    explanation: 'Multi-stage builds use multiple FROM statements to create optimized, smaller final images.'
                }
            ]
        }
    }
};

// More skills can be added similarly...
const SUPPORTED_SKILLS = Object.keys(SKILL_CHALLENGES);

/**
 * Get available skills for assessment
 */
function getAvailableSkillsForAssessment() {
    return SUPPORTED_SKILLS.map(skill => ({
        id: skill,
        name: SKILL_CHALLENGES[skill].name,
        levels: Object.keys(SKILL_CHALLENGES[skill].levels)
    }));
}

/**
 * Get assessment for a skill at a specific level
 */
function getSkillAssessment(skill, level = 'beginner') {
    const normalizedSkill = skill.toLowerCase().replace(/\s+/g, '').replace('.js', '.js');

    // Try exact match first
    let skillData = SKILL_CHALLENGES[normalizedSkill];

    // Try variations
    if (!skillData) {
        const variations = {
            'nodejs': 'node.js',
            'node': 'node.js',
            'reactjs': 'react',
            'js': 'javascript',
            'ts': 'typescript',
            'py': 'python'
        };
        skillData = SKILL_CHALLENGES[variations[normalizedSkill]];
    }

    if (!skillData) {
        return {
            success: false,
            error: `Assessment not available for ${skill}. Available skills: ${SUPPORTED_SKILLS.join(', ')}`
        };
    }

    const normalizedLevel = level.toLowerCase();
    const challenges = skillData.levels[normalizedLevel];

    if (!challenges) {
        return {
            success: false,
            error: `Level ${level} not available. Available levels: ${Object.keys(skillData.levels).join(', ')}`
        };
    }

    return {
        success: true,
        skill: skillData.name,
        level: normalizedLevel,
        totalQuestions: challenges.length,
        challenges: challenges.map((c, i) => ({
            id: `${normalizedSkill}-${normalizedLevel}-${i}`,
            type: c.type,
            question: c.question,
            options: c.options || null,
            starterCode: c.starterCode || null,
            testCases: c.testCases || null
            // Note: answer and solution are NOT sent to client
        }))
    };
}

/**
 * Evaluate skill assessment answers
 */
function evaluateAssessment(skill, level, answers) {
    const normalizedSkill = skill.toLowerCase().replace(/\s+/g, '');
    const skillData = SKILL_CHALLENGES[normalizedSkill] || SKILL_CHALLENGES[skill.toLowerCase()];

    if (!skillData) {
        return { success: false, error: 'Invalid skill' };
    }

    const challenges = skillData.levels[level.toLowerCase()];
    if (!challenges) {
        return { success: false, error: 'Invalid level' };
    }

    let correctCount = 0;
    const results = [];

    for (let i = 0; i < challenges.length; i++) {
        const challenge = challenges[i];
        const userAnswer = answers[i];

        let isCorrect = false;
        let feedback = '';

        if (challenge.type === 'mcq') {
            isCorrect = userAnswer === challenge.answer;
            feedback = isCorrect ? 'Correct!' : `Incorrect. ${challenge.explanation}`;
        } else if (challenge.type === 'code') {
            // For code challenges, we do basic validation
            // In production, you'd want to run the code in a sandbox
            isCorrect = evaluateCodeAnswer(userAnswer, challenge);
            feedback = isCorrect ? 'Code looks correct!' : 'Code needs improvement. Check the solution.';
        }

        if (isCorrect) correctCount++;

        results.push({
            questionId: `${normalizedSkill}-${level}-${i}`,
            correct: isCorrect,
            feedback,
            explanation: challenge.explanation || null,
            solution: challenge.solution || null
        });
    }

    const score = Math.round((correctCount / challenges.length) * 100);
    const proficiencyLevel = determineProficiencyFromScore(score, level);

    return {
        success: true,
        skill: skillData.name,
        level,
        score,
        correctCount,
        totalQuestions: challenges.length,
        proficiencyLevel,
        results,
        recommendation: generateRecommendation(score, level, skillData.name)
    };
}

/**
 * Basic code answer evaluation
 */
function evaluateCodeAnswer(userCode, challenge) {
    if (!userCode || userCode.trim().length < 10) return false;

    // Check if key patterns from solution are present
    const solution = challenge.solution.toLowerCase();
    const userLower = userCode.toLowerCase();

    // Very basic heuristic - check for key constructs
    const keyPatterns = solution.match(/return|function|const|let|var|if|for|while|map|filter|reduce/g) || [];

    let matchCount = 0;
    for (const pattern of keyPatterns) {
        if (userLower.includes(pattern)) matchCount++;
    }

    return matchCount >= keyPatterns.length * 0.5;
}

/**
 * Determine proficiency level from score
 */
function determineProficiencyFromScore(score, assessmentLevel) {
    if (assessmentLevel === 'advanced') {
        if (score >= 80) return 'Expert';
        if (score >= 60) return 'Advanced';
        return 'Intermediate';
    } else if (assessmentLevel === 'intermediate') {
        if (score >= 80) return 'Advanced';
        if (score >= 60) return 'Intermediate';
        return 'Beginner';
    } else {
        if (score >= 80) return 'Intermediate';
        if (score >= 50) return 'Beginner';
        return 'Novice';
    }
}

/**
 * Generate learning recommendation
 */
function generateRecommendation(score, level, skillName) {
    if (score >= 80) {
        if (level === 'advanced') {
            return `Excellent! You have expert-level ${skillName} skills. Consider contributing to open source or mentoring others.`;
        } else if (level === 'intermediate') {
            return `Great job! You're ready for advanced ${skillName} topics. Try the advanced assessment next.`;
        } else {
            return `Good foundation! Move on to intermediate ${skillName} concepts.`;
        }
    } else if (score >= 50) {
        return `You're making progress with ${skillName}. Review the topics you missed and practice more.`;
    } else {
        return `Keep learning ${skillName}! Focus on fundamentals and try the assessment again after more practice.`;
    }
}

/**
 * Generate quick skill quiz (3 questions)
 */
function generateQuickQuiz(skill) {
    const assessment = getSkillAssessment(skill, 'beginner');

    if (!assessment.success) {
        return assessment;
    }

    // Get 3 random MCQ questions
    const mcqs = assessment.challenges.filter(c => c.type === 'mcq');
    const selected = mcqs.sort(() => 0.5 - Math.random()).slice(0, 3);

    return {
        success: true,
        skill: assessment.skill,
        type: 'quick-quiz',
        questions: selected
    };
}

module.exports = {
    getAvailableSkillsForAssessment,
    getSkillAssessment,
    evaluateAssessment,
    generateQuickQuiz,
    SUPPORTED_SKILLS
};
