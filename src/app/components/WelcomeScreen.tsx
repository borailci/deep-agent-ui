"use client";

// [2026-06-08] Why: cinematic purple-blue startup page (aurora + motion + glass) replacing the flat welcome. Changed: full rewrite.
import React from "react";
import { motion, type Variants } from "framer-motion";
import { ArrowRight, Search, Bot, Swords } from "lucide-react";
import { WikiclawLogo } from "@/app/components/WikiclawLogo";

interface WelcomeScreenProps {
  onEnter: () => void;
}

const FEATURES = [
  {
    icon: Search,
    title: "Standard agent",
    body: "Retrieves code with semantic RAG: embeddings plus rerank.",
  },
  {
    icon: Bot,
    title: "Deep agent",
    body: "Plans, spawns sub-agents, and navigates the repo agentically.",
  },
  {
    icon: Swords,
    title: "Battle mode",
    body: "Ask once, compare both agents blind, and vote the winner.",
  },
];

const container: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.12, delayChildren: 0.15 },
  },
};

const rise: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
};

export function WelcomeScreen({ onEnter }: WelcomeScreenProps) {
  return (
    <div className="relative flex h-screen flex-col items-center justify-center overflow-hidden bg-[#0b0a1a] px-6 text-white">
      {/* animated aurora + texture */}
      <div className="wikiclaw-aurora" />
      <div className="wikiclaw-grain" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,#0b0a1a_85%)]" />

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 flex w-full max-w-3xl flex-col items-center text-center"
      >
        {/* logo with glow */}
        <motion.div
          variants={rise}
          className="wikiclaw-float relative mb-2"
        >
          <div className="absolute inset-0 -z-10 rounded-full bg-indigo-500/40 blur-2xl" />
          <WikiclawLogo
            size={84}
            className="text-indigo-300 drop-shadow-[0_0_24px_rgba(129,140,248,0.6)]"
          />
        </motion.div>

        {/* gradient hero */}
        <motion.h1
          variants={rise}
          className="mt-6 bg-gradient-to-br from-white via-indigo-200 to-violet-400 bg-clip-text text-6xl font-bold tracking-tight text-transparent sm:text-7xl"
        >
          Wikiclaw
        </motion.h1>

        <motion.p
          variants={rise}
          className="mt-5 max-w-xl text-base leading-relaxed text-indigo-100/70 sm:text-lg"
        >
          AI-powered codebase Q&amp;A. Ask anything about a GitHub repository and
          watch semantic RAG go head to head with agentic search.
        </motion.p>

        {/* glass feature cards */}
        <motion.div
          variants={rise}
          className="mt-12 grid w-full grid-cols-1 gap-4 sm:grid-cols-3"
        >
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="group flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-6 text-center backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-indigo-400/40 hover:bg-white/[0.08] hover:shadow-[0_0_40px_-10px_rgba(99,102,241,0.6)]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/30 to-violet-500/20 text-indigo-200 ring-1 ring-white/10 transition-colors group-hover:text-white">
                <f.icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-semibold text-white">
                {f.title}
              </span>
              <span className="text-xs leading-relaxed text-indigo-100/60">
                {f.body}
              </span>
            </div>
          ))}
        </motion.div>

        {/* CTA */}
        <motion.button
          variants={rise}
          onClick={onEnter}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          className="group mt-12 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 px-8 py-3.5 text-sm font-semibold text-white shadow-[0_0_30px_-6px_rgba(99,102,241,0.8)] transition-shadow hover:shadow-[0_0_45px_-4px_rgba(139,92,246,0.9)]"
        >
          Get started
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </motion.button>
      </motion.div>
    </div>
  );
}
