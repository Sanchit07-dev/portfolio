// ─────────────────────────────────────────────
// DATA-DRIVEN WORLD REGISTRY & ROLE CONVENTION SPECIFICATION
// Reference: Folio-2025 Architectural Conventions
// ─────────────────────────────────────────────
// Objects across the 3D portfolio get semantic roles by naming convention or config:
// - "phys_fixed_*"   : Static Rapier physics colliders (auto-registered on mount)
// - "respawn_*"      : Player respawn points (registered by position + friendly name)
// - "area_*"         : Thematic portfolio districts (hub, about, skills, projects, contact, lab)
// - "trigger_*"      : Interactive triggers, chests, desks, and conversation anchors
// - "prop_*"         : Repeated visual props rendered via instancing
// ─────────────────────────────────────────────

export const WORLD_OBJECT_ROLES = {
  PHYS_FIXED: 'phys_fixed',
  RESPAWN: 'respawn',
  AREA: 'area',
  TRIGGER: 'trigger',
  PROP: 'prop',
};

// Parse semantic role and identifier from object name
export function parseObjectRole(name) {
  if (!name || typeof name !== 'string') return null;
  if (name.startsWith('phys_fixed_')) {
    return { role: WORLD_OBJECT_ROLES.PHYS_FIXED, id: name };
  }
  if (name.startsWith('respawn_')) {
    return { role: WORLD_OBJECT_ROLES.RESPAWN, id: name };
  }
  if (name.startsWith('area_')) {
    return { role: WORLD_OBJECT_ROLES.AREA, id: name };
  }
  if (name.startsWith('trigger_')) {
    return { role: WORLD_OBJECT_ROLES.TRIGGER, id: name };
  }
  if (name.startsWith('prop_')) {
    return { role: WORLD_OBJECT_ROLES.PROP, id: name };
  }
  return null;
}

// Data-driven registry of all world zones / areas ("area_*")
export const PORTFOLIO_AREAS = [
  {
    id: 'area_village',
    name: 'Village Plaza',
    district: 'Hub',
    center: [0, 0, 0],
    radius: 26,
    accentColor: '#F97316',
    ambientSound: 'village_square',
    description: 'Central gathering square, fountain, and starting crossroads',
  },
  {
    id: 'area_workshop',
    name: 'Developer Workshop',
    district: 'About',
    center: [-35, 0, -22],
    radius: 20,
    accentColor: '#10B981',
    ambientSound: 'workshop_interior',
    description: 'Sanchit Baviskar’s digital headquarters, background & engineering principles',
  },
  {
    id: 'area_skills',
    name: 'Training Grounds',
    district: 'Skills',
    center: [-55, 0, 24],
    radius: 24,
    accentColor: '#8B5CF6',
    ambientSound: 'arena_wind',
    description: 'Physical pillars displaying frontend, backend, database and cloud proficiencies',
  },
  {
    id: 'area_castle',
    name: 'Project Castle',
    district: 'Projects',
    center: [55, 0, -52],
    radius: 30,
    accentColor: '#F97316',
    ambientSound: 'castle_halls',
    description: 'Fortified stone hall containing interactive software project chests',
  },
  {
    id: 'area_spire',
    name: 'Signal Spire',
    district: 'Contact',
    center: [0, 0, -85],
    radius: 22,
    accentColor: '#06B6D4',
    ambientSound: 'mountain_breeze',
    description: 'Long-range beacon tower to connect, send messages, or retrieve resume',
  },
  {
    id: 'area_lake',
    name: 'Azure Lake',
    district: 'Lab',
    center: [-50, 0, 40],
    radius: 25,
    accentColor: '#0284C7',
    ambientSound: 'lake_shore',
    description: 'Quiet pier and experimental prototypes',
  },
  {
    id: 'area_farmland',
    name: 'Golden Farmlands',
    district: 'Services',
    center: [55, 0, 45],
    radius: 28,
    accentColor: '#EAB308',
    ambientSound: 'windmill_creak',
    description: 'Freelance engineering offerings, system architecture & consultation',
  },
];

// Data-driven registry of safe respawn checkpoints ("respawn_*")
export const RESPAWN_REGISTRY = [
  { id: 'respawn_village', name: 'Village Square', pos: [0, 0.6, 2.5] },
  { id: 'respawn_workshop', name: 'Developer Workshop', pos: [-32, 0.6, -18] },
  { id: 'respawn_skills', name: 'Training Grounds', pos: [-50, 0.6, 24] },
  { id: 'respawn_castle', name: 'Project Castle', pos: [50, 0.6, -45] },
  { id: 'respawn_spire', name: 'Signal Spire', pos: [0, 0.6, -78] },
  { id: 'respawn_lake', name: 'Azure Lake Pier', pos: [-45, 0.6, 36] },
  { id: 'respawn_farmland', name: 'Golden Farmlands', pos: [50, 0.6, 38] },
];

// Data-driven interactive trigger zones ("trigger_*")
export const TRIGGER_REGISTRY = [
  {
    id: 'trigger_house_desk',
    locationId: 'house',
    name: 'Developer Workshop Desk',
    actionText: 'Inspect Developer Desk',
    pos: [-35, 0, -22],
    radius: 4.0,
    type: 'interior',
  },
  {
    id: 'trigger_skills_arena',
    locationId: 'skills',
    name: 'Skill Training Grounds',
    actionText: 'Inspect Skill Pillars',
    pos: [-55, 0, 24],
    radius: 6.5,
    type: 'location',
  },
  {
    id: 'trigger_project_castle',
    locationId: 'castle',
    name: 'Project Castle Vault',
    actionText: 'Open Project Vault',
    pos: [55, 0, -52],
    radius: 6.5,
    type: 'location',
  },
  {
    id: 'trigger_signal_spire',
    locationId: 'tower',
    name: 'Signal Spire Terminal',
    actionText: 'Use Communication Terminal',
    pos: [0, 0, -85],
    radius: 5.5,
    type: 'location',
  },
  {
    id: 'trigger_farmland_windmill',
    locationId: 'mountain',
    name: 'Services & Milestones Board',
    actionText: 'Inspect Services & Milestones',
    pos: [68, 0, 42],
    radius: 5.5,
    type: 'location',
  },
];

// Data-driven project exhibit chest coordinates ("area_project_exhibits")
export const PROJECT_EXHIBIT_POSITIONS = [
  [48, 0, -40],
  [55, 0, -37],
  [62, 0, -40],
];

// Repeated prop placements for instancing ("prop_*")
export const INSTANCED_PROPS_CONFIG = {
  lanterns: [
    { pos: [-4, 0, 3], rot: 0 },
    { pos: [4, 0, 3], rot: Math.PI },
    { pos: [-12, 0, -6], rot: 0.5 },
    { pos: [12, 0, -6], rot: -0.5 },
    { pos: [-24, 0, -14], rot: 0.5 },
    { pos: [-34, 0, -17], rot: 0 },
    { pos: [22, 0, -22], rot: -0.7 },
    { pos: [38, 0, -38], rot: -0.7 },
    { pos: [-22, 0, 14], rot: -0.4 },
    { pos: [-38, 0, 20], rot: -0.4 },
    { pos: [0, 0, -30], rot: 0 },
    { pos: [0, 0, -60], rot: 0 },
    { pos: [20, 0, 16], rot: 0.6 },
    { pos: [40, 0, 30], rot: 0.6 },
  ],
  fences: [
    { pos: [44, 0, 32], rot: 0.6 },
    { pos: [47, 0, 34], rot: 0.6 },
    { pos: [50, 0, 36], rot: 0.6 },
    { pos: [53, 0, 38], rot: 0.6 },
    { pos: [56, 0, 40], rot: 0.6 },
    { pos: [59, 0, 42], rot: 0.6 },
    { pos: [62, 0, 44], rot: 0.6 },
    { pos: [65, 0, 46], rot: 0.6 },
    { pos: [44, 0, 42], rot: -0.8 },
    { pos: [46, 0, 45], rot: -0.8 },
    { pos: [48, 0, 48], rot: -0.8 },
    { pos: [50, 0, 51], rot: -0.8 },
    { pos: [-48, 0.4, 42], rot: 0.2 },
    { pos: [-51, 0.4, 43], rot: 0.2 },
    { pos: [-54, 0.4, 44], rot: 0.2 },
  ],
  crates: [
    { pos: [-11, 0, -8], scale: 1.0, rot: 0.2 },
    { pos: [-11.8, 0, -7.5], scale: 0.8, rot: -0.4 },
    { pos: [-11.2, 0.8, -7.8], scale: 0.7, rot: 0.5 },
    { pos: [11, 0, -8], scale: 1.0, rot: -0.2 },
    { pos: [11.8, 0, -7.5], scale: 0.85, rot: 0.3 },
    { pos: [-38, 0, -20], scale: 1.1, rot: 0.1 },
    { pos: [-38.2, 0.9, -20.2], scale: 0.8, rot: 0.6 },
    { pos: [-48, 0.3, 38], scale: 0.9, rot: 0.4 },
    { pos: [52, 0, 36], scale: 1.0, rot: -0.3 },
  ],
};
