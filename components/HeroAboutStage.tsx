import React from 'react';
import { ArrowDown, FileText, Sparkles, Terminal, ArrowUpRight } from 'lucide-react';
import { NavSection } from '../types';
import { PERSONAL_INFO } from '../constants';
import AsciiPhoto, { PhotoColorMode } from './AsciiPhoto';
import AsciiGlitchText from './AsciiGlitchText';
import AsciiSectionDivider from './AsciiSectionDivider';

interface HeroAboutStageProps {
  scrollToSection: (id: NavSection) => void;
  openResumeModal?: () => void;
  photoColorMode?: PhotoColorMode;
}

/**
 * HeroAboutStage
 *
 * Minimalist, single-DOM responsive layout:
 * - Hero: centered identity, tagline, and primary CTAs (no photo).
 * - About: standard-flow 2-column layout with a single interactive colored
 *   AsciiPhoto card on the left and bio, proof points, origin story, and CTAs
 *   on the right.
 */
const HeroAboutStage: React.FC<HeroAboutStageProps> = ({
  scrollToSection,
  openResumeModal,
  photoColorMode = 'photo-rgb',
}) => {
  return (
    <div className="relative w-full">
      {/* ══════════════════════════════════════════════════════════════════════
          HERO SECTION: Minimalist Centered Identity & CTAs
          ══════════════════════════════════════════════════════════════════════ */}
      <section
        id={NavSection.HERO}
        className="min-h-[calc(100svh-4rem)] pt-24 pb-16 flex flex-col items-center justify-center text-center px-5 md:px-8 max-w-5xl mx-auto"
      >
        {/* Availability Badge */}
        <div
          className="inline-flex items-center gap-2 px-3 py-1 bg-white border-2 border-black shadow-neo-sm mb-6 select-none animate-fadeIn boundary-plate"
          data-boundary="true"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-neo-green animate-pulse" />
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-black">
            Available for AI/ML &amp; Full-Stack Roles
          </span>
        </div>

        {/* Headline & Tagline */}
        <div className="mb-8 w-full flex flex-col items-center">
          <h1 className="font-sans text-5xl sm:text-6xl lg:text-7xl xl:text-8xl text-ink leading-[0.90] tracking-tight uppercase select-none font-black text-balance">
            Sujal Chhajed
          </h1>
          <p className="font-sans text-2xl sm:text-3xl lg:text-4xl text-ink font-black uppercase mt-4 leading-tight flex flex-wrap items-baseline justify-center gap-x-3">
            <AsciiGlitchText text="Building AI That" />
            <span className="text-neo-pink underline decoration-4 underline-offset-8 decoration-black inline-block transform hover:-rotate-2 transition-transform">
              <AsciiGlitchText text="Ships." />
            </span>
          </p>
        </div>

        {/* Primary Side-by-Side CTAs */}
        <div className="flex flex-wrap justify-center items-center gap-3">
          <button
            type="button"
            onClick={() => scrollToSection(NavSection.PROJECTS)}
            className="inline-flex items-center gap-2 font-mono font-bold text-xs sm:text-sm px-5 py-2.5
              bg-neo-yellow text-black border-2 border-black
              shadow-neo hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-neo-lg
              active:translate-x-1 active:translate-y-1 active:shadow-neo-press
              transition-[transform,box-shadow] duration-150 group cursor-pointer"
          >
            <span>Explore Projects</span>
            <ArrowDown size={15} className="group-hover:translate-y-0.5 transition-transform" />
          </button>

          <button
            type="button"
            onClick={openResumeModal}
            className="inline-flex items-center gap-1.5 font-mono font-bold text-xs sm:text-sm px-5 py-2.5
              bg-white text-black border-2 border-black
              shadow-neo-sm hover:bg-neo-yellow hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-neo
              active:translate-x-0.5 active:translate-y-0.5 active:shadow-none
              transition-[background-color,transform,box-shadow] duration-150 cursor-pointer"
          >
            <FileText size={14} />
            <span>Resume ↗</span>
          </button>
        </div>
      </section>

      <AsciiSectionDivider
        targetSectionId={NavSection.ABOUT}
        sectionNumber="01"
        sectionTitle="ABOUT"
      />

      {/* ══════════════════════════════════════════════════════════════════════
          ABOUT SECTION: Clean 2-Column Layout
          ══════════════════════════════════════════════════════════════════════ */}
      <section
        id={NavSection.ABOUT}
        className="scroll-mt-20 py-20 md:py-28 px-5 md:px-8 max-w-6xl mx-auto"
      >
        {/* Section Header */}
        <div className="mb-10 sm:mb-12">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-black text-neo-yellow border-2 border-black font-mono text-xs font-bold uppercase tracking-wider shadow-neo-sm">
              <Terminal size={13} />
              <span>Background &amp; Philosophy</span>
            </div>
          </div>
          <h2 className="font-sans text-4xl sm:text-5xl md:text-6xl font-black text-ink uppercase tracking-tight leading-none text-balance">
            About Me
          </h2>
          <p className="font-mono text-sm sm:text-base text-gray-700 max-w-2xl mt-3 leading-relaxed">
            Architecting deterministic, production-hardened machine learning systems and
            high-throughput web applications.
          </p>
        </div>

        {/* 12-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Single Interactive Colored AsciiPhoto Card */}
          <div className="lg:col-span-5 flex justify-center">
            <div
              className="w-full max-w-[320px] aspect-[4/5] bg-white border-4 border-black shadow-neo-lg overflow-hidden flex flex-col boundary-plate"
              data-boundary="true"
            >
              <div className="relative flex-1 overflow-hidden bg-black">
                <AsciiPhoto
                  src={PERSONAL_INFO.profilePic}
                  alt={PERSONAL_INFO.profilePicAlt}
                  isHeroFace={false}
                  colorMode={photoColorMode}
                  grayscaleHero={false}
                  className="w-full h-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-50 pointer-events-none" />
                <div className="absolute top-3 right-3 px-2 py-0.5 bg-neo-green text-black border border-black font-mono text-[10px] font-bold uppercase shadow-sm z-20">
                  AI/ML
                </div>
              </div>

              <div className="p-3.5 bg-black text-white border-t-2 border-black font-mono text-xs flex items-center justify-between shrink-0">
                <span className="font-bold uppercase tracking-wider text-white">Sujal Chhajed</span>
                <span className="text-neo-green text-xs font-bold">AI/ML Engineer</span>
              </div>
            </div>
          </div>

          {/* Right Column: Subtitle Plate, Bio, Proof Strip, Origin Story & CTAs */}
          <div className="lg:col-span-7 flex flex-col space-y-5">
            {/* Moved Hero Subtitle Plate */}
            <div
              className="p-4 bg-white border-2 border-black shadow-neo-sm boundary-plate"
              data-boundary="true"
            >
              <p className="font-mono text-xs sm:text-sm text-ink font-medium leading-relaxed mb-2">
                AI/ML Engineer &amp; Full-Stack Developer specializing in fine-tuned LLM
                architectures, real-time inference optimization, and resilient full-stack systems.
              </p>
              <div className="flex items-center gap-2 font-mono text-xs text-muted">
                <span className="w-2 h-2 rounded-full bg-neo-yellow border border-black inline-block shrink-0" />
                <span>8+ Production Deployments • Sub-100ms Target Latency</span>
              </div>
            </div>

            {/* Short Narrative Bio & Credential */}
            <div className="space-y-3 font-mono text-xs sm:text-sm leading-relaxed text-ink">
              <p className="font-bold text-black leading-snug">
                Hey! I&apos;m Sujal — I care about verified inference latency, mathematical
                constraint satisfaction, and writing clean, deterministic code that runs reliably
                in production environments.
              </p>
              <p className="text-gray-800 leading-relaxed text-xs sm:text-[13px]">
                From fine-tuning open-source LLM weights (Phi-4, Llama 3.1) and compiling to GGUF,
                to designing two-stage recommendation engines with XGBoost and crafting
                offline-first PWA sync protocols, I focus on the bridge between machine learning
                research and real software product.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-gray-700">
                <span className="inline-flex items-center gap-2 font-bold text-black uppercase tracking-wider">
                  <span className="w-2.5 h-2.5 rounded-full bg-neo-green animate-pulse" />
                  VIT Chennai &apos;27
                </span>
                <span className="text-black/30 font-bold">•</span>
                <span className="text-gray-600 font-medium">
                  Undergraduate in Computer Science &amp; Engineering
                </span>
              </div>
            </div>

            {/* Moved Compact 3-Item Proof Strip */}
            <div
              className="p-2.5 bg-white border-2 border-black shadow-neo-sm inline-flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-xs text-ink boundary-plate self-start"
              data-boundary="true"
            >
              <span className="flex items-center gap-1.5 font-bold">
                <Sparkles size={13} className="text-neo-pink shrink-0" /> 4 Fine-Tuned GGUF Models
              </span>
              <span className="text-black/30 font-bold">•</span>
              <span className="font-medium">100% Deterministic Constraint Grounding</span>
              <span className="text-black/30 font-bold">•</span>
              <span className="font-medium">Offline-First LWW Cross-Device Sync</span>
            </div>

            {/* Origin Story Callout Box */}
            <div className="p-3.5 bg-neo-yellow/15 border-2 border-black shadow-neo-sm">
              <div className="flex items-start gap-2.5">
                <Sparkles size={15} className="text-neo-pink shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-mono text-[10px] font-black uppercase tracking-wider text-black bg-neo-yellow px-1.5 py-0.5 border border-black inline-block">
                    Origin Story
                  </span>
                  <p className="font-mono text-xs text-gray-800 leading-relaxed pt-0.5">
                    {PERSONAL_INFO.funFact}
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => scrollToSection(NavSection.PROJECTS)}
                className="inline-flex items-center gap-2 font-mono font-bold text-xs px-5 py-2.5
                  bg-white text-black border-2 border-black shadow-neo-sm
                  hover:bg-neo-yellow hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-neo
                  active:translate-x-0.5 active:translate-y-0.5 active:shadow-none
                  transition-[background-color,box-shadow,transform] duration-150 group cursor-pointer"
              >
                <span>Explore Projects</span>
                <ArrowUpRight
                  size={14}
                  className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                />
              </button>

              <button
                type="button"
                onClick={openResumeModal}
                className="inline-flex items-center gap-1.5 font-mono font-bold text-xs px-4 py-2.5
                  bg-neo-yellow text-black border-2 border-black shadow-neo-sm
                  hover:bg-white hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-neo
                  active:translate-x-0.5 active:translate-y-0.5 active:shadow-none
                  transition-[background-color,box-shadow,transform] duration-150 cursor-pointer"
              >
                <FileText size={13} />
                <span>Resume ↗</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default React.memo(HeroAboutStage);
