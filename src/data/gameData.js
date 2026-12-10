// ─────────────────────────────────────────────
// GAME DATA & PORTFOLIO CONTENT INTEGRATION
// Seamlessly merges existing portfolio data into RPG Quest systems
// ─────────────────────────────────────────────

import { projects as existingProjects } from './projects.js';
import { services as existingServices } from './services.js';

export const DEVELOPER_PROFILE = {
  name: "Sanchit Baviskar",
  title: "Full-Stack Developer & Freelance Engineer",
  role: "Full-Stack Web Architect",
  level: 42,
  class: "Code Sorcerer / Full-Stack Engineer",
  location: "Pune, India",
  email: "sanchitbaviskar07@gmail.com",
  github: "https://github.com/Sanchit07-dev/portfolio",
  linkedin: "https://www.linkedin.com/in/sanchit-baviskar-5a676b251",
  availableForHire: true,
  summary: "Building robust, production-grade web applications with React, Node.js, and PostgreSQL. Focused on clean architecture, performance, and business outcomes.",
  education: {
    institution: "Vishwakarma Institute of Technology, Pune",
    degree: "B.Tech in Artificial Intelligence & Data Science",
    period: "2022 - 2026",
    focus: "Full-stack web engineering, distributed systems, and machine learning."
  },
  principles: [
    {
      title: "Business-Driven Engineering",
      description: "Code exists to solve problems and deliver measurable outcomes, not for its own sake."
    },
    {
      title: "Reliable & Clean Architecture",
      description: "Maintainable components, modular APIs, and normalized schemas built to last."
    },
    {
      title: "Performance & Responsive Craft",
      description: "Fast page loads, fluid interactions, and mobile-friendly usability."
    }
  ]
};

// RPG Destination Locations
// Note: 'spawn' is the starting hub; the 5 interactive destinations have active pillars & beacons
export const WORLD_LOCATIONS = [
  {
    id: 'spawn',
    name: 'Village Square',
    category: 'Introduction',
    coordinates: [0, 0, 0],
    color: '#3B82F6',
    showBeacon: false, // Don't render a vertical beam or curved ground torus directly under the village spawn plaza
    description: 'The starting plaza of Developer Quest. Where all journeys begin.',
    npcName: 'Guide Kenneth',
    npcTitle: 'Village Elder & Guide',
    dialogue: [
      "Welcome, Adventurer! You have arrived at Developer Quest.",
      "This world is an interactive realm exploring Sanchit Baviskar's work, code, and engineering journey.",
      "Explore the path ahead! Enter the Developer House to the west, inspect the Skill Grounds, brave Project Castle, check Farmland achievements, and send your transmission from the Signal Tower to the north!"
    ]
  },
  {
    id: 'house',
    name: 'Developer Headquarters',
    category: 'About Me & Education',
    coordinates: [-35, 0, -22],
    color: '#10B981',
    showBeacon: true,
    description: 'A cozy cottage with open doors housing Sanchit\'s personal workshop, education, and background.',
    npcName: 'Sanchit Baviskar',
    npcTitle: 'Full-Stack Developer',
    dialogue: [
      "Hey there! Welcome to Developer Headquarters.",
      "I am a full-stack engineer based in Pune, India, building modern web apps with React, Node.js, and PostgreSQL.",
      "Step right inside the doorway to inspect my background, education at VIT Pune, and engineering principles!"
    ]
  },
  {
    id: 'skills',
    name: 'Skills Forge',
    category: 'Technical Skills',
    coordinates: [-55, 0, 24],
    color: '#8B5CF6',
    showBeacon: true,
    description: 'An ancient stone forge displaying verified programming languages, frameworks, and tools.',
    npcName: 'Master Syntax',
    npcTitle: 'Forge Master',
    dialogue: [
      "Welcome to the Skills Forge! Here we temper React architectures, Node.js APIs, and PostgreSQL schemas.",
      "Only battle-tested technologies are forged into these stones. Inspect the anvil to view Sanchit's technical arsenal!"
    ]
  },
  {
    id: 'castle',
    name: 'Project Museum',
    category: 'Featured Projects',
    coordinates: [55, 0, -52],
    color: '#F97316',
    showBeacon: true,
    description: 'A grand stone museum safeguarding Sanchit\'s interactive 3D project exhibits and GitHub builds.',
    npcName: 'Archivist Thorne',
    npcTitle: 'Museum Curator',
    dialogue: [
      "Greetings! Welcome to the Project Museum.",
      "Approach any of the 3 glowing exhibit chests in the courtyard and press E to inspect project blueprints, tech stacks, and GitHub links!"
    ]
  },
  {
    id: 'mountain',
    name: 'Achievement Temple',
    category: 'Certificates & Achievements',
    coordinates: [62, 0, 48],
    color: '#EC4899',
    showBeacon: true,
    description: 'A stepped stone temple showcasing certificates, milestones, and engineering services.',
    npcName: 'Priestess Althea',
    npcTitle: 'Keeper of Records',
    dialogue: [
      "You have arrived at the Achievement Temple! Here stand the monoliths of verified milestones and freelance offerings.",
      "From full-stack web builds to custom APIs and secure database integrations, discover what Sanchit delivers!"
    ]
  },
  {
    id: 'tower',
    name: 'Communication Tower',
    category: 'Contact & Hire',
    coordinates: [0, 0, -85],
    color: '#06B6D4',
    showBeacon: true,
    description: 'A towering beacon of signal crystals connecting this realm directly to Sanchit\'s inbox.',
    npcName: 'Beacon Operator Lyra',
    npcTitle: 'Communications Officer',
    dialogue: [
      "Transmission signal strong! This tower connects you directly to Sanchit Baviskar.",
      "Have an upcoming project, freelance inquiry, or engineering role? Send a transmission right now through the console!"
    ]
  }
];

export const SKILL_CATEGORIES = [
  {
    id: 'frontend',
    title: 'Frontend Development',
    icon: 'Layout',
    skills: [
      { name: 'React', level: 'Core', desc: 'Component architecture, hooks, state management, and modern SPA performance.' },
      { name: 'JavaScript (ES6+)', level: 'Advanced', desc: 'Asynchronous programming, event loop, functional patterns, DOM APIs.' },
      { name: 'HTML5 & Semantic Markup', level: 'Expert', desc: 'Accessible document structures, semantic elements, and SEO hygiene.' },
      { name: 'CSS3 & Modern Layouts', level: 'Advanced', desc: 'Flexbox, CSS Grid, animations, variables, and cross-browser styling.' },
      { name: 'Tailwind CSS', level: 'Advanced', desc: 'Utility-first rapid UI development, design tokens, responsive breakpoints.' },
      { name: 'Framer Motion', level: 'Intermediate', desc: 'Declarative animations, layout transitions, and interactive gestural UI.' }
    ]
  },
  {
    id: 'backend',
    title: 'Backend & Systems',
    icon: 'Server',
    skills: [
      { name: 'Node.js', level: 'Core', desc: 'Event-driven server runtimes, asynchronous I/O, streaming, backend services.' },
      { name: 'Express.js', level: 'Core', desc: 'RESTful API routing, middleware pipelines, error handling, input sanitization.' },
      { name: 'REST API Design', level: 'Advanced', desc: 'Resource modeling, HTTP semantics, stateless auth, JSON contract standards.' },
      { name: 'Authentication & Security', level: 'Proficient', desc: 'JWT tokens, bcrypt password hashing, CORS, protected route guards.' }
    ]
  },
  {
    id: 'database',
    title: 'Databases & Storage',
    icon: 'Database',
    skills: [
      { name: 'PostgreSQL', level: 'Core', desc: 'Relational schema design, foreign keys, normalization, joins, indexing.' },
      { name: 'SQL Query Craft', level: 'Advanced', desc: 'Complex joins, aggregations, transactional integrity, query tuning.' }
    ]
  },
  {
    id: 'tools',
    title: 'Developer Tools & Workflow',
    icon: 'Wrench',
    skills: [
      { name: 'Git & GitHub', level: 'Advanced', desc: 'Version control branching, pull requests, merge conflict resolution.' },
      { name: 'Vite & Build Tools', level: 'Proficient', desc: 'Module bundling, hot module replacement, dev server optimization.' },
      { name: 'Postman', level: 'Proficient', desc: 'API endpoint testing, request validation, environment configuration.' },
      { name: 'VS Code & Linux/Terminal', level: 'Advanced', desc: 'Shell scripting, workspace automation, modern CLI tooling.' }
    ]
  }
];

export const QUESTS = [
  {
    id: 'q1',
    title: 'Meet the Village Guide',
    type: 'guide',
    targetLocation: 'spawn',
    locationName: 'Village Square',
    objective: 'Speak with Guide Kenneth in the Village Square to begin your journey.',
    progress: 0,
    target: 1,
    xpReward: 100,
    reward: 'Adventurer Compass & 100 XP',
    accepted: true,
    completed: false
  },
  {
    id: 'q2',
    title: 'Discover Portfolio Locations',
    type: 'discover',
    targetLocation: 'world',
    locationName: 'Any 3 Districts',
    objective: 'Discover 3 portfolio locations (HQ, Museum, Skills Forge, Temple, or Tower).',
    progress: 0,
    target: 3,
    xpReward: 150,
    reward: 'Realm Explorer Crest & 150 XP',
    accepted: false,
    completed: false
  },
  {
    id: 'q3',
    title: 'Inspect Project Exhibits',
    type: 'projects',
    targetLocation: 'castle',
    locationName: 'Project Museum',
    objective: 'Visit the Project Museum and inspect 3 interactive project exhibits.',
    progress: 0,
    target: 3,
    xpReward: 200,
    reward: 'Architect\'s Crown & 200 XP',
    accepted: false,
    completed: false
  },
  {
    id: 'q4',
    title: 'Establish Communication',
    type: 'contact',
    targetLocation: 'tower',
    locationName: 'Communication Tower',
    objective: 'Reach the Communication Tower to the north and open the terminal.',
    progress: 0,
    target: 1,
    xpReward: 250,
    reward: 'Crystal Transmitter & 250 XP',
    accepted: false,
    completed: false
  }
];

export const COLLECTIBLES = [
  { id: 'badge-react', name: 'React Token', icon: 'Atom', category: 'Frontend', desc: 'Mastery of reactive UI components and hooks.', position: [-16, 1, 10], collected: false },
  { id: 'badge-js', name: 'JavaScript Crystal', icon: 'FileCode', category: 'Language', desc: 'The bedrock tongue of the web universe.', position: [16, 1, -12], collected: false },
  { id: 'badge-node', name: 'Node.js Core', icon: 'Server', category: 'Backend', desc: 'Empowers server-side asynchronous execution.', position: [-38, 1, 30], collected: false },
  { id: 'badge-pg', name: 'Postgres Relic', icon: 'Database', category: 'Database', desc: 'Relational data permanence and query power.', position: [38, 1, 25], collected: false },
  { id: 'badge-git', name: 'Git Branch Key', icon: 'GitBranch', category: 'Tooling', desc: 'Version control and team collaboration.', position: [0, 1, -45], collected: false },
  { id: 'badge-ts', name: 'Tailwind Shard', icon: 'Sparkles', category: 'Styling', desc: 'Utility-first precision styling at warp speed.', position: [-28, 1, -15], collected: false },
  { id: 'badge-api', name: 'REST API Seal', icon: 'Globe', category: 'Backend', desc: 'Stateless contract design and clean endpoints.', position: [35, 1, -30], collected: false },
  { id: 'badge-r3f', name: 'Three.js Prism', icon: 'Box', category: 'Graphics', desc: 'Real-time WebGL2 shaders and 3D worlds.', position: [-42, 1, 36], collected: false },
];

export { existingProjects, existingServices };
