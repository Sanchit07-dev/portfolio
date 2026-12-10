// ─────────────────────────────────────────────
// GAME STORE (ZUSTAND)
// Central reactive state for 3D navigation, quests, inventory, UI modes
// ─────────────────────────────────────────────

import { create } from 'zustand';
import { QUESTS, COLLECTIBLES, WORLD_LOCATIONS, DEVELOPER_PROFILE, existingProjects } from '../data/gameData';
import { soundManager } from '../utils/soundManager';
import { ACHIEVEMENTS, ZONE_IDS } from '../data/achievements';
import { CAR_COLORS, HORNS, SECRETS, TRAILS, VEHICLE, prefersLightweightDevice } from '../config/toyWorld';
import { RESPAWN_POINTS } from '../data/worldConfig';
import { runtimeWorldRegistry } from '../physics/runtimeRefs';

const STORAGE_KEY = 'dev_quest_save_state_v1';
const TOY_KEY = 'toy_world_save_v1';
const VIEW_KEY = 'portfolio_view_pref';

// Load saved progress if available
const loadSavedState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // LocalStorage unavailable
  }
  return null;
};

const saved = loadSavedState();

const loadToy = () => {
  try {
    const raw = localStorage.getItem(TOY_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return null;
};

const toySaved = loadToy();

const initialView = (() => {
  try {
    const pref = localStorage.getItem(VIEW_KEY);
    if (pref === 'classic') return 'classic';
    if (pref === '3d') return 'intro';
  } catch {
    // ignore
  }
  return prefersLightweightDevice() ? 'classic' : 'intro';
})();

const lightweight = prefersLightweightDevice();

function rememberView(mode) {
  try {
    localStorage.setItem(VIEW_KEY, mode === 'classic' ? 'classic' : '3d');
  } catch {
    // ignore
  }
}

export const useGameStore = create((set, get) => ({
  // Single game-state machine: 'loading' | 'menu' | 'playing' | 'paused' | 'modal' | 'classic'
  gameState: initialView === 'classic' ? 'classic' : 'loading',
  gameMode: initialView, // backward compatibility: 'intro' | 'playing' | 'classic'
  isPaused: false,
  activeModal: null, // null | 'house' | 'skills' | 'castle' | 'mountain' | 'tower' | 'project-detail' | 'inventory' | 'quests' | 'map'
  activeProject: null,

  // Audio state
  isMuted: false,
  ambientStarted: false,

  // Player position & movement
  playerPos: [0, 0.5, 2.5],
  playerRotation: 0,
  currentLocation: WORLD_LOCATIONS[0],
  nearbyInteractable: null, // { id, name, type, actionText, data }
  teleportTarget: null, // [x, y, z] requested teleport position

  // Quests & progress
  quests: (saved?.quests?.length === QUESTS.length && saved?.quests?.[0]?.xpReward) ? saved.quests : QUESTS,
  activeQuestId: saved?.activeQuestId || 'q1',
  completedQuests: saved?.completedQuests || [],
  discoveredLocations: saved?.discoveredLocations || [],
  inspectedProjects: saved?.inspectedProjects || [],
  questNotification: null, // { title, message }

  // Interactive NPC Dialogue & Quick Recruiter Navigation
  activeDialogue: null, // NPC data object
  quickNavOpen: false,

  // Inventory & Collectibles
  collectibles: (saved?.collectibles?.length === COLLECTIBLES.length) ? saved.collectibles : COLLECTIBLES,
  inventory: saved?.inventory || [],
  totalXP: saved?.totalXP || 0,
  level: DEVELOPER_PROFILE.level,

  // Quality presets & Auto-detection
  graphicsQuality: lightweight ? 'low' : 'high', // 'high' | 'low'
  lowFpsCount: 0,
  touchControls: false,
  movementMode: 'walk', // 'walk' | 'drive'
  reduceMotion: false,
  lockTime: false,
  timeOfDay: 0.32,
  livingWorldOverride: {
    enabled: false,
    timeOfDay: 0.5,
    season: 'summer',
    weather: 'clear',
  },
  livingWorldMeta: {
    timeLabel: '12:00',
    season: 'summer',
    weather: 'clear',
    isUTC: true,
  },
  lightningNonce: 0,
  showPlayerCard: false,
  showQuestTracker: false,
  activePanel: null,
  suggestLightweight: lightweight,
  bootProgress: 100,
  visitedZones: toySaved?.visitedZones || [],
  openedProjects: toySaved?.openedProjects || [],
  foundSecrets: toySaved?.foundSecrets || [],
  honkCount: toySaved?.honkCount || 0,
  didFlip: toySaved?.didFlip || false,
  pinsCleared: toySaved?.pinsCleared || false,
  konamiFound: toySaved?.konamiFound || false,
  unlockedAchievements: toySaved?.unlockedAchievements || [],
  carColorId: toySaved?.carColorId || 'amber',
  trailId: toySaved?.trailId || 'none',
  hornId: toySaved?.hornId || 'beep',
  circuitBestMs: toySaved?.circuitBestMs || null,
  circuitRun: null,
  toasts: [],
  respawnNonce: 0,
  resetNonce: 0,
  teleportTo: null,
  konamiNonce: 0,

  // State machine transition actions
  setGameState: (state) => {
    const isPaused = state === 'paused';
    const gameMode = state === 'classic' ? 'classic' : (state === 'menu' || state === 'loading' ? 'intro' : 'playing');
    set({ gameState: state, gameMode, isPaused });
  },

  finishLoading: () => {
    if (get().gameState === 'loading') {
      set({ gameState: 'menu', gameMode: 'intro' });
    }
  },

  startAdventure: () => {
    set({
      gameState: 'playing',
      gameMode: 'playing',
      ambientStarted: true,
      activePanel: null,
      activeModal: null,
      isPaused: false,
    });
    try {
      rememberView('3d');
      soundManager.init();
      soundManager.startAmbientMusic();
      soundManager.startEngine();
      soundManager.playInteract();
    } catch {
      // Audio/storage side effect must never block starting the game
    }
  },

  enterWorldPreview: () => {
    set({ gameState: 'menu', gameMode: 'intro', activeModal: null, activePanel: null, isPaused: false });
    try {
      rememberView('3d');
    } catch {
      // ignore
    }
  },

  switchToClassic: () => {
    set({
      gameState: 'classic',
      gameMode: 'classic',
      activeModal: null,
      activePanel: null,
      isPaused: false,
    });
    try {
      rememberView('classic');
      soundManager.stopAmbientMusic();
      soundManager.stopEngine();
    } catch {
      // Audio/storage side effect must never block switching to Classic View
    }
  },

  setPaused: (isPaused) => {
    soundManager.playClick();
    if (isPaused) {
      set({ gameState: 'paused', isPaused: true });
    } else {
      const returnState = get().activeModal ? 'modal' : 'playing';
      set({ gameState: returnState, isPaused: false });
    }
  },

  toggleAudio: () => {
    soundManager.init();
    const muted = soundManager.toggleMute();
    set({ isMuted: muted });
  },

  setPlayerPos: (pos) => set({ playerPos: pos }),
  setPlayerRotation: (rot) => set({ playerRotation: rot }),

  // Respawn & Stuck handling
  respawnPlayer: (targetPoint = null) => {
    const { playerPos } = get();
    const pool = runtimeWorldRegistry.respawns.length > 0 ? runtimeWorldRegistry.respawns : RESPAWN_POINTS;
    let chosen = targetPoint;
    if (!chosen) {
      // Find nearest respawn point
      let minDist = Infinity;
      chosen = pool[0];
      for (const p of pool) {
        const d = Math.hypot(playerPos[0] - p.pos[0], playerPos[2] - p.pos[2]);
        if (d < minDist) {
          minDist = d;
          chosen = p;
        }
      }
    }
    set({
      teleportTarget: [...chosen.pos],
      respawnNonce: get().respawnNonce + 1,
      isPaused: false,
      activeModal: null,
      activePanel: null,
    });
    get().toast(`Teleported to safe grounds (${chosen.name})`);
    try {
      soundManager.playClick();
    } catch {
      // ignore
    }
  },

  clearTeleportTarget: () => set({ teleportTarget: null }),

  setLivingWorldOverride: (patch) =>
    set((state) => ({
      livingWorldOverride: { ...state.livingWorldOverride, ...patch },
    })),

  resetLivingWorldOverride: () =>
    set((state) => ({
      livingWorldOverride: { ...state.livingWorldOverride, enabled: false },
    })),

  setLivingWorldMeta: (meta) => set({ livingWorldMeta: meta }),

  triggerLightning: () => set((state) => ({ lightningNonce: state.lightningNonce + 1 })),

  // Quality Presets with FPS Auto-detection
  setGraphicsQuality: (quality) => {
    set({ graphicsQuality: quality, lowFpsCount: 0 });
    get().toast(`Graphics set to ${quality.toUpperCase()}`);
  },

  recordFPS: (fps) => {
    const { graphicsQuality, lowFpsCount } = get();
    if (graphicsQuality === 'high') {
      if (fps < 28) {
        const nextCount = lowFpsCount + 1;
        if (nextCount >= 3) {
          set({ graphicsQuality: 'low', lowFpsCount: 0 });
          get().toast('Graphics adjusted to LOW for smooth 60 FPS performance');
        } else {
          set({ lowFpsCount: nextCount });
        }
      } else if (fps >= 35 && lowFpsCount > 0) {
        set({ lowFpsCount: 0 });
      }
    }
  },

  toast: (message) => {
    const id = Date.now() + Math.random();
    set({ toasts: [...get().toasts.slice(-4), { id, message }] });
    setTimeout(() => {
      set({ toasts: get().toasts.filter((t) => t.id !== id) });
    }, 3200);
  },

  setCurrentLocation: (loc) => {
    if (get().currentLocation?.id !== loc.id) {
      set({ currentLocation: loc });
    }
  },

  setNearbyInteractable: (interactable) => set({ nearbyInteractable: interactable }),

  openModal: (modalId, projectData = null) => {
    soundManager.playInteract();
    set({ activeModal: modalId, activeProject: projectData, activeDialogue: null, quickNavOpen: false, isPaused: true });
  },

  closeModal: () => {
    soundManager.playClick();
    set({ activeModal: null, activeProject: null, isPaused: false });
  },

  startDialogue: (npcData) => {
    try {
      soundManager.playInteract();
    } catch {
      // ignore
    }
    set({ activeDialogue: npcData, activeModal: null, quickNavOpen: false, isPaused: true });
  },

  closeDialogue: () => {
    try {
      soundManager.playClick();
    } catch {
      // ignore
    }
    set({ activeDialogue: null, isPaused: false });
  },

  openQuickNav: () => {
    try {
      soundManager.playClick();
    } catch {
      // ignore
    }
    set({ quickNavOpen: true, activeDialogue: null, isPaused: true });
  },

  closeQuickNav: () => {
    try {
      soundManager.playClick();
    } catch {
      // ignore
    }
    set({ quickNavOpen: false, isPaused: false });
  },

  triggerInteract: () => {
    const nearby = get().nearbyInteractable;
    if (!nearby) return;

    try {
      soundManager.playInteract();
    } catch {
      // ignore
    }

    if (nearby.type === 'npc') {
      get().startDialogue(nearby.data);
      return;
    }

    if (nearby.type === 'exhibit') {
      get().inspectProjectExhibit(nearby.data);
      return;
    }

    if (nearby.type === 'project') {
      get().openProject(nearby.data);
      return;
    }
    if (nearby.type === 'whispers') {
      get().openPanel('whispers');
      return;
    }
    if (nearby.type === 'zone') {
      get().visitZone(nearby.zoneId);
    }

    const locationId = nearby.locationId || nearby.id;
    if (locationId === 'testimonials') {
      get().openPanel('testimonials');
      return;
    }
    get().discoverLocation(locationId);
    get().openModal(locationId, nearby.data);
  },

  openPanel: (panel) => {
    soundManager.playClick();
    set({ activePanel: panel, isPaused: true });
  },

  closePanel: () => {
    soundManager.playClick();
    set({ activePanel: null, isPaused: false });
  },

  togglePanel: (panel) => {
    if (get().activePanel === panel) get().closePanel();
    else get().openPanel(panel);
  },

  setMovementMode: (movementMode) => {
    soundManager.playClick();
    set({ movementMode });
  },

  setReduceMotion: (reduceMotion) => set({ reduceMotion }),
  setLockTime: (lockTime) => set({ lockTime }),
  setTimeOfDay: (timeOfDay) => set({ timeOfDay }),
  setShowPlayerCard: (showPlayerCard) => set({ showPlayerCard }),
  setShowQuestTracker: (showQuestTracker) => set({ showQuestTracker }),
  setBootProgress: (bootProgress) => set({ bootProgress }),

  toast: (message) => {
    const id = `${Date.now()}-${Math.random()}`;
    set({ toasts: [...get().toasts, { id, message }].slice(-4) });
    setTimeout(() => {
      set({ toasts: get().toasts.filter((item) => item.id !== id) });
    }, 3600);
  },

  saveToy: () => {
    try {
      const state = get();
      localStorage.setItem(TOY_KEY, JSON.stringify({
        visitedZones: state.visitedZones,
        openedProjects: state.openedProjects,
        foundSecrets: state.foundSecrets,
        honkCount: state.honkCount,
        didFlip: state.didFlip,
        pinsCleared: state.pinsCleared,
        konamiFound: state.konamiFound,
        unlockedAchievements: state.unlockedAchievements,
        carColorId: state.carColorId,
        trailId: state.trailId,
        hornId: state.hornId,
        circuitBestMs: state.circuitBestMs,
      }));
    } catch {
      // ignore
    }
  },

  evaluateAchievements: () => {
    const state = get();
    const have = new Set(state.unlockedAchievements);
    const checks = {
      zones: ZONE_IDS.every((id) => state.visitedZones.includes(id)),
      projects: existingProjects.every((project) => state.openedProjects.includes(project.id)),
      honk: state.honkCount >= 10,
      flip: state.didFlip,
      secrets: SECRETS.every((secret) => state.foundSecrets.includes(secret.id)) && state.konamiFound,
      pins: state.pinsCleared,
    };
    let changed = false;
    let xp = state.totalXP;
    for (const achievement of ACHIEVEMENTS) {
      if (have.has(achievement.id) || !checks[achievement.id]) continue;
      have.add(achievement.id);
      changed = true;
      xp += achievement.xp;
      get().toast(`${achievement.title} — ${achievement.description}`);
      soundManager.playQuestComplete();
    }
    if (changed) {
      set({ unlockedAchievements: [...have], totalXP: xp });
      get().saveToy();
      get().saveProgress();
    }
  },

  visitZone: (zoneId) => {
    if (!zoneId || get().visitedZones.includes(zoneId)) return;
    set({ visitedZones: [...get().visitedZones, zoneId] });
    get().saveToy();
    get().evaluateAchievements();
  },

  openProject: (project) => {
    if (!project) return;
    const opened = get().openedProjects.includes(project.id)
      ? get().openedProjects
      : [...get().openedProjects, project.id];
    set({
      openedProjects: opened,
      activeProject: project,
      activePanel: 'case-study',
      isPaused: true,
    });
    get().saveToy();
    get().checkQuestProgress('castle');
    get().evaluateAchievements();
  },

  findSecret: (id) => {
    if (get().foundSecrets.includes(id)) return;
    set({ foundSecrets: [...get().foundSecrets, id] });
    get().toast('You found a quiet corner.');
    soundManager.playCollect();
    get().saveToy();
    get().evaluateAchievements();
  },

  registerHonk: () => {
    set({ honkCount: get().honkCount + 1 });
    soundManager.playHorn(get().hornId);
    if (get().honkCount % 5 === 0) get().saveToy();
    get().evaluateAchievements();
  },

  registerFlip: () => {
    if (get().didFlip) return;
    set({ didFlip: true });
    get().toast('The car went all the way over.');
    get().saveToy();
    get().evaluateAchievements();
  },

  registerPins: () => {
    if (get().pinsCleared) return;
    set({ pinsCleared: true });
    get().toast('Every pin is down.');
    get().saveToy();
    get().evaluateAchievements();
  },

  triggerKonami: () => {
    set({ konamiFound: true, konamiNonce: get().konamiNonce + 1 });
    get().toast('A giant ball rolled into the square.');
    soundManager.playCollect();
    get().saveToy();
    get().evaluateAchievements();
  },

  setReward: (key, id) => {
    const unlocked = new Set(get().unlockedAchievements);
    const table = key === 'carColorId' ? CAR_COLORS : key === 'trailId' ? TRAILS : HORNS;
    const item = table.find((entry) => entry.id === id);
    if (!item || (item.unlock && !unlocked.has(item.unlock))) return;
    set({ [key]: id });
    get().saveToy();
  },

  noteCircuitStart: (now) => set({ circuitRun: { startedAt: now, nextIndex: 1 } }),
  noteCircuitGate: (index, now) => {
    const run = get().circuitRun;
    if (!run || run.nextIndex !== index) return;
    if (index >= 5) {
      const ms = now - run.startedAt;
      const best = get().circuitBestMs == null ? ms : Math.min(get().circuitBestMs, ms);
      set({ circuitRun: null, circuitBestMs: best });
      get().toast(`Lap ${(ms / 1000).toFixed(2)}s`);
      get().saveToy();
    } else {
      set({ circuitRun: { ...run, nextIndex: index + 1 } });
    }
  },
  clearCircuit: () => set({ circuitRun: null }),

  requestRespawn: () => set({ respawnNonce: get().respawnNonce + 1, isPaused: false, activePanel: null }),
  requestResetWorld: () => set({
    resetNonce: get().resetNonce + 1,
    teleportTo: [...VEHICLE.spawn],
    respawnNonce: get().respawnNonce + 1,
  }),
  requestTeleport: (position) => set({
    teleportTo: position,
    respawnNonce: get().respawnNonce + 1,
    activePanel: null,
    isPaused: false,
  }),

  collectItem: (id) => {
    const { collectibles, inventory, totalXP } = get();
    const item = collectibles.find((c) => c.id === id);
    if (!item || item.collected) return;

    soundManager.playCollect();
    const updatedCollectibles = collectibles.map((c) =>
      c.id === id ? { ...c, collected: true } : c
    );
    const updatedInventory = [...inventory, item];
    const newXP = totalXP + 50;

    set({
      collectibles: updatedCollectibles,
      inventory: updatedInventory,
      totalXP: newXP,
      questNotification: {
        title: 'Artifact Found!',
        message: `Discovered [${item.name}] (+50 XP)`
      }
    });

    get().saveProgress();

    setTimeout(() => {
      if (get().questNotification?.title === 'Artifact Found!') {
        set({ questNotification: null });
      }
    }, 4000);
  },

  // Complete Quest 1 (Meet the Village Guide) and accept Quest 2
  completeGuideQuest: () => {
    const { quests, completedQuests, totalXP } = get();
    const q1 = quests.find((q) => q.id === 'q1');
    if (q1 && !q1.completed) {
      try {
        soundManager.playQuestComplete();
      } catch {
        // ignore
      }
      const updatedQuests = quests.map((q) => {
        if (q.id === 'q1') return { ...q, progress: 1, completed: true, accepted: true };
        if (q.id === 'q2') return { ...q, accepted: true };
        return q;
      });
      set({
        quests: updatedQuests,
        completedQuests: [...completedQuests, 'q1'],
        activeQuestId: 'q2',
        totalXP: totalXP + (q1.xpReward || 100),
        questNotification: {
          title: 'Quest Completed!',
          message: `${q1.title} — ${q1.reward}`,
        },
      });
      get().saveProgress();
      setTimeout(() => set({ questNotification: null }), 4500);
    } else {
      // Ensure q2 is accepted if q1 was already completed
      const updatedQuests = quests.map((q) => (q.id === 'q2' ? { ...q, accepted: true } : q));
      set({ quests: updatedQuests, activeQuestId: updatedQuests.find((q) => !q.completed)?.id || null });
      get().saveProgress();
    }
  },

  // Track location discovery (Quest 2: Discover 3 portfolio locations, Quest 4: Communication Tower)
  discoverLocation: (locationId) => {
    const validDistricts = ['house', 'skills', 'castle', 'mountain', 'tower'];
    const normalized = locationId === 'house_interior' ? 'house' : locationId;
    if (!validDistricts.includes(normalized)) return;

    const { discoveredLocations, quests, completedQuests, totalXP } = get();
    const isNewLocation = !discoveredLocations.includes(normalized);
    const nextDiscovered = isNewLocation ? [...discoveredLocations, normalized] : discoveredLocations;

    let addedXP = isNewLocation ? 40 : 0;
    let notification = isNewLocation
      ? {
          title: 'Location Discovered!',
          message: `Explored ${WORLD_LOCATIONS.find((l) => l.id === normalized)?.name || normalized} (+40 XP)`,
        }
      : null;

    const nextCompleted = [...completedQuests];
    const updatedQuests = quests.map((q) => {
      if (q.id === 'q2' && !q.completed) {
        const prog = Math.min(q.target, nextDiscovered.length);
        const done = prog >= q.target;
        if (done) {
          addedXP += q.xpReward || 150;
          nextCompleted.push('q2');
          notification = { title: 'Quest Completed!', message: `${q.title} — ${q.reward}` };
          try { soundManager.playQuestComplete(); } catch { /* ignore */ }
        }
        return { ...q, accepted: true, progress: prog, completed: done };
      }
      if (q.id === 'q4' && normalized === 'tower' && !q.completed) {
        addedXP += q.xpReward || 250;
        nextCompleted.push('q4');
        notification = { title: 'Quest Completed!', message: `${q.title} — ${q.reward}` };
        try { soundManager.playQuestComplete(); } catch { /* ignore */ }
        return { ...q, accepted: true, progress: 1, completed: true };
      }
      return q;
    });

    const nextActive = updatedQuests.find((q) => !q.completed)?.id || null;

    set({
      discoveredLocations: nextDiscovered,
      quests: updatedQuests,
      completedQuests: nextCompleted,
      activeQuestId: nextActive,
      totalXP: totalXP + addedXP,
      questNotification: notification || get().questNotification,
    });

    get().saveProgress();
    if (notification) {
      setTimeout(() => set({ questNotification: null }), 4500);
    }
  },

  // Inspect an in-world Project Exhibit chest (Quest 3: Inspect 3 project exhibits)
  inspectProjectExhibit: (project) => {
    if (!project) return;
    const { inspectedProjects, quests, completedQuests, totalXP } = get();
    const isNew = !inspectedProjects.includes(project.id);
    const nextInspected = isNew ? [...inspectedProjects, project.id] : inspectedProjects;

    let addedXP = isNew ? 50 : 0;
    let notification = isNew
      ? { title: 'Exhibit Inspected!', message: `${project.title} (+50 XP)` }
      : null;

    const nextCompleted = [...completedQuests];
    const updatedQuests = quests.map((q) => {
      if (q.id === 'q3' && !q.completed) {
        const prog = Math.min(q.target, nextInspected.length);
        const done = prog >= q.target;
        if (done) {
          addedXP += q.xpReward || 200;
          nextCompleted.push('q3');
          notification = { title: 'Quest Completed!', message: `${q.title} — ${q.reward}` };
          try { soundManager.playQuestComplete(); } catch { /* ignore */ }
        }
        return { ...q, accepted: true, progress: prog, completed: done };
      }
      return q;
    });

    const nextActive = updatedQuests.find((q) => !q.completed)?.id || null;

    set({
      inspectedProjects: nextInspected,
      quests: updatedQuests,
      completedQuests: nextCompleted,
      activeQuestId: nextActive,
      totalXP: totalXP + addedXP,
      activeModal: 'project-detail',
      activeProject: project,
      activeDialogue: null,
      isPaused: true,
      questNotification: notification || get().questNotification,
    });

    get().discoverLocation('castle');
    get().saveProgress();
    if (notification) {
      setTimeout(() => set({ questNotification: null }), 4500);
    }
  },

  checkQuestProgress: (locationId) => {
    get().discoverLocation(locationId);
  },

  saveProgress: () => {
    try {
      const state = {
        quests: get().quests,
        completedQuests: get().completedQuests,
        activeQuestId: get().activeQuestId,
        discoveredLocations: get().discoveredLocations,
        inspectedProjects: get().inspectedProjects,
        collectibles: get().collectibles,
        inventory: get().inventory,
        totalXP: get().totalXP,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore
    }
  },

  resetProgress: () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch { }
    set({
      quests: QUESTS,
      completedQuests: [],
      activeQuestId: 'q1',
      discoveredLocations: [],
      inspectedProjects: [],
      collectibles: COLLECTIBLES,
      inventory: [],
      totalXP: 0,
      questNotification: {
        title: 'Progress Reset',
        message: 'Your quest logs, locations, and tokens have been renewed.',
      },
    });
    setTimeout(() => set({ questNotification: null }), 3000);
  },

  setGraphicsQuality: (quality) => set({ graphicsQuality: quality }),
}));
