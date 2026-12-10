// ─────────────────────────────────────────────
// QUICK PORTFOLIO NAVIGATION MENU (RECRUITER FAST-ACCESS)
// Lets visitors open any portfolio district modal, fast-travel in 3D,
// or switch to Classic View without walking across the world.
// ─────────────────────────────────────────────

import React from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { DEVELOPER_PROFILE } from '../../data/gameData';
import {
  X,
  Home,
  FolderGit2,
  Code2,
  Award,
  Send,
  Scroll,
  MapPin,
  Github,
  Linkedin,
  Mail,
} from 'lucide-react';

const DISTRICTS = [
  {
    id: 'house',
    title: 'Developer Headquarters',
    subtitle: 'About Me & Education (VIT Pune)',
    icon: Home,
    color: 'text-emerald-400',
    teleport: [-32, 0.6, -16],
  },
  {
    id: 'castle',
    title: 'Project Museum',
    subtitle: 'Featured Full-Stack Builds & Repos',
    icon: FolderGit2,
    color: 'text-orange-400',
    teleport: [50, 0.6, -45],
  },
  {
    id: 'skills',
    title: 'Skills Forge',
    subtitle: 'React, Node.js, PostgreSQL & Tools',
    icon: Code2,
    color: 'text-violet-400',
    teleport: [-50, 0.6, 24],
  },
  {
    id: 'mountain',
    title: 'Achievement Temple',
    subtitle: 'Services, Milestones & Principles',
    icon: Award,
    color: 'text-pink-400',
    teleport: [55, 0.6, 44],
  },
  {
    id: 'tower',
    title: 'Communication Tower',
    subtitle: 'Direct Enquiry, Email & Social Links',
    icon: Send,
    color: 'text-cyan-400',
    teleport: [0, 0.6, -78],
  },
];

export function QuickNavDrawer() {
  const quickNavOpen = useGameStore((state) => state.quickNavOpen);
  const closeQuickNav = useGameStore((state) => state.closeQuickNav);
  const openModal = useGameStore((state) => state.openModal);
  const discoverLocation = useGameStore((state) => state.discoverLocation);
  const respawnPlayer = useGameStore((state) => state.respawnPlayer);
  const switchToClassic = useGameStore((state) => state.switchToClassic);

  if (!quickNavOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/70 backdrop-blur-md pointer-events-auto select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-xl bg-[#1C1917] text-white border-2 border-[#78350F] rounded-3xl shadow-2xl overflow-hidden font-sans"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-neutral-900 border-b border-[#78350F]/70">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-orange-400">
              Recruiter Fast Access
            </span>
            <h2 className="text-base font-black text-amber-100">Quick Portfolio Navigation</h2>
          </div>
          <button
            type="button"
            onClick={closeQuickNav}
            className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center border border-neutral-700"
          >
            <X size={16} />
          </button>
        </div>

        {/* 5 District Cards */}
        <div className="p-5 space-y-2.5 max-h-[65vh] overflow-y-auto">
          {DISTRICTS.map((d) => {
            const Icon = d.icon;
            return (
              <div
                key={d.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#292524] border border-neutral-800 hover:border-amber-500/40 transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-xl bg-neutral-900 border border-neutral-700 flex items-center justify-center shrink-0 ${d.color}`}>
                    <Icon size={18} />
                  </div>
                  <div className="truncate">
                    <h3 className="text-xs sm:text-sm font-bold text-amber-100 truncate">{d.title}</h3>
                    <p className="text-[11px] text-neutral-400 truncate">{d.subtitle}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => respawnPlayer({ name: d.title, pos: d.teleport })}
                    className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-semibold border border-neutral-700 flex items-center gap-1 cursor-pointer"
                    title="Fast-travel 3D character here"
                  >
                    <MapPin size={12} className="text-orange-400" />
                    <span>Visit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      discoverLocation(d.id);
                      openModal(d.id);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-[11px] font-bold shadow cursor-pointer"
                  >
                    Open
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer: Direct Links + Classic View */}
        <div className="px-6 py-4 bg-neutral-900 border-t border-[#78350F]/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <a
              href={DEVELOPER_PROFILE.github}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-amber-300 border border-neutral-700"
              title="GitHub"
            >
              <Github size={15} />
            </a>
            <a
              href={DEVELOPER_PROFILE.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-amber-300 border border-neutral-700"
              title="LinkedIn"
            >
              <Linkedin size={15} />
            </a>
            <a
              href={`mailto:${DEVELOPER_PROFILE.email}`}
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-amber-300 border border-neutral-700"
              title="Email"
            >
              <Mail size={15} />
            </a>
          </div>

          <button
            type="button"
            onClick={switchToClassic}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow cursor-pointer"
          >
            <Scroll size={14} />
            <span>Open Classic HTML Portfolio</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
