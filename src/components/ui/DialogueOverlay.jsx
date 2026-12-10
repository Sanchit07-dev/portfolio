// ─────────────────────────────────────────────
// INTERACTIVE RPG DIALOGUE OVERLAY (TYPING ANIMATION & CHOICES)
// Triggered when talking to Guide Kenneth or any NPC via [E].
// ─────────────────────────────────────────────

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { MessageSquare, Compass, Sparkles, ArrowRight, X, Layers } from 'lucide-react';

export function DialogueOverlay() {
  const activeDialogue = useGameStore((state) => state.activeDialogue);
  const closeDialogue = useGameStore((state) => state.closeDialogue);
  const completeGuideQuest = useGameStore((state) => state.completeGuideQuest);
  const discoverLocation = useGameStore((state) => state.discoverLocation);
  const openModal = useGameStore((state) => state.openModal);
  const openQuickNav = useGameStore((state) => state.openQuickNav);

  const [lineIndex, setLineIndex] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [customLines, setCustomLines] = useState(null);

  const lines = customLines || activeDialogue?.dialogue || ['Welcome, Adventurer!'];
  const currentLine = lines[lineIndex] || '';
  const isTyping = typedCount < currentLine.length;

  useEffect(() => {
    setLineIndex(0);
    setTypedCount(0);
    setCustomLines(null);
  }, [activeDialogue]);

  // Character-by-character typing animation
  useEffect(() => {
    if (!activeDialogue) return undefined;
    if (typedCount >= currentLine.length) return undefined;

    const timer = setTimeout(() => {
      setTypedCount((c) => c + 1);
    }, 18);
    return () => clearTimeout(timer);
  }, [activeDialogue, typedCount, currentLine]);

  if (!activeDialogue) return null;

  const isGuide = activeDialogue.id === 'npc-guide';
  const hasLocationModal = ['house', 'skills', 'castle', 'mountain', 'tower'].includes(activeDialogue.locationId);

  const handleAdvanceLine = () => {
    if (isTyping) {
      setTypedCount(currentLine.length);
    } else if (lineIndex < lines.length - 1) {
      setLineIndex((i) => i + 1);
      setTypedCount(0);
    }
  };

  const handleAcceptGuideQuest = () => {
    completeGuideQuest();
    setCustomLines([
      "Quest Accepted! Your compass is now calibrated to the 5 Portfolio Districts.",
      "West: Developer HQ & Skills Forge. East: Project Museum & Achievement Temple. North: Communication Tower. Collect floating tech tokens along the way!"
    ]);
    setLineIndex(0);
    setTypedCount(0);
  };

  const handleAskLocations = () => {
    setCustomLines([
      "1. Developer HQ (West): About Sanchit & VIT Pune education. 2. Project Museum (Northeast): Interactive 3D project exhibits.",
      "3. Skills Forge (Southwest): Verified tech stack. 4. Achievement Temple (Southeast): Milestones & services. 5. Communication Tower (North): Contact & links."
    ]);
    setLineIndex(0);
    setTypedCount(0);
  };

  const handleInspectDistrict = () => {
    const locId = activeDialogue.locationId;
    discoverLocation(locId);
    openModal(locId, activeDialogue);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:p-8 bg-neutral-950/40 backdrop-blur-[2px] pointer-events-auto select-none">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-2xl bg-[#1C1917]/95 text-white border-2 border-[#78350F] rounded-3xl shadow-2xl overflow-hidden font-sans"
      >
        {/* Speaker Header */}
        <div className="flex items-center justify-between px-6 py-3 bg-neutral-900 border-b border-[#78350F]/70">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center text-white border border-white/20 shadow"
              style={{ backgroundColor: activeDialogue.roleColor || '#F97316' }}
            >
              <MessageSquare size={15} />
            </div>
            <div>
              <h3 className="text-sm font-black text-amber-100 leading-tight">{activeDialogue.name}</h3>
              <p className="text-[11px] text-amber-400/80 font-semibold">{activeDialogue.title}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDialogue}
            className="w-7 h-7 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white flex items-center justify-center border border-neutral-700"
          >
            <X size={14} />
          </button>
        </div>

        {/* Typed Dialogue Body */}
        <div
          onClick={handleAdvanceLine}
          className="px-6 py-5 min-h-[104px] cursor-pointer flex flex-col justify-between gap-2 hover:bg-white/[0.02] transition-colors"
        >
          <p className="text-sm sm:text-base text-neutral-100 leading-relaxed font-medium">
            "{currentLine.slice(0, typedCount)}"
            {isTyping && <span className="inline-block w-2 h-4 ml-1 bg-amber-400 animate-pulse align-middle" />}
          </p>

          <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-1">
            <span>Line {lineIndex + 1} of {lines.length}</span>
            <span className="text-amber-400 font-semibold">
              {isTyping ? 'Click to skip typing' : lineIndex < lines.length - 1 ? 'Click to continue ▸' : 'Choose an option below'}
            </span>
          </div>
        </div>

        {/* Interactive Dialogue Choices */}
        <div className="px-6 py-4 bg-neutral-900/90 border-t border-neutral-800 flex flex-wrap gap-2">
          {isGuide && (
            <>
              <button
                type="button"
                onClick={handleAcceptGuideQuest}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow transition-all cursor-pointer"
              >
                <Sparkles size={14} />
                <span>Accept Quest & Start Exploring</span>
              </button>

              <button
                type="button"
                onClick={handleAskLocations}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-amber-200 border border-neutral-700 font-semibold text-xs transition-all cursor-pointer"
              >
                <Compass size={14} />
                <span>Where are the 5 Locations?</span>
              </button>

              <button
                type="button"
                onClick={openQuickNav}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 font-semibold text-xs transition-all cursor-pointer"
              >
                <Layers size={14} />
                <span>Quick Portfolio Nav</span>
              </button>
            </>
          )}

          {!isGuide && hasLocationModal && (
            <button
              type="button"
              onClick={handleInspectDistrict}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow transition-all cursor-pointer"
            >
              <ArrowRight size={14} />
              <span>Open Location Details</span>
            </button>
          )}

          <button
            type="button"
            onClick={closeDialogue}
            className="ml-auto px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 font-semibold text-xs transition-all cursor-pointer"
          >
            Goodbye (ESC)
          </button>
        </div>
      </motion.div>
    </div>
  );
}
