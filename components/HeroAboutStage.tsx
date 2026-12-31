import React, { useState } from 'react';
import { ArrowDown, FileText, Terminal, ArrowUpRight } from 'lucide-react';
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
type DossierTab = 'bio' | 'systems' | 'offclock';

const DOSSIER_TABS: { id: DossierTab; label: string; activeClass: string }[] = [
  { id: 'bio', label: '01 // Bio', activeClass: 'bg-neo-blue text-black' },
  { id: 'systems', label: '02 // Systems', activeClass: 'bg-neo-green text-black' },
  { id: 'offclock', label: '03 // Off-Clock', activeClass: 'bg-neo-pink text-black' },
];

const HeroAboutStage: React.FC<HeroAboutStageProps> = ({
  scrollToSection,
  openResumeModal,
  photoColorMode = 'photo-rgb',
}) => {
  const [activeTab, setActiveTab] = useState<DossierTab>('bio');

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

          {/* Right Column: Minimal Specimen Dossier (3-Tab Card + 3 Stat Plates + CTAs) */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {/* 3-Tab Colored-Strip Dossier Card */}
            <div
              className="bg-white border-2 border-black shadow-neo overflow-hidden boundary-plate"
              data-boundary="true"
            >
              <div
                className="flex border-b-2 border-black bg-canvas overflow-x-auto"
                role="tablist"
                aria-label="About dossier tabs"
              >
                {DOSSIER_TABS.map((tab, idx) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls={`dossier-panel-${tab.id}`}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex-1 px-3 sm:px-4 py-3 font-mono text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-colors duration-150 cursor-pointer
                        ${idx < DOSSIER_TABS.length - 1 ? 'border-r-2 border-black' : ''}
                        ${isActive ? tab.activeClass : 'bg-white text-muted hover:text-black hover:bg-canvas'}`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Stacked CSS Grid keeps dossier height identical across all 3 tabs */}
              <div className="grid grid-cols-1">
                <div
                  id="dossier-panel-bio"
                  role="tabpanel"
                  aria-hidden={activeTab !== 'bio'}
                  className={`col-start-1 row-start-1 p-5 sm:p-6 font-mono text-xs sm:text-[13px] leading-relaxed text-ink flex flex-col justify-center space-y-3 transition-opacity duration-150 ease-out motion-reduce:transition-none ${
                    activeTab === 'bio'
                      ? 'opacity-100 visible'
                      : 'opacity-0 invisible pointer-events-none select-none'
                  }`}
                >
                  <p className="font-bold text-black">
                    Hey, I&apos;m Sujal — I build deterministic AI systems and resilient full-stack
                    products that stay fast in production.
                  </p>
                  <p className="text-gray-700">
                    VIT Chennai &apos;27 · B.Tech CSE (AI/ML). Started with competitive programming,
                    now compiling LLMs to GGUF and shipping real-world web apps.
                  </p>
                </div>

                <div
                  id="dossier-panel-systems"
                  role="tabpanel"
                  aria-hidden={activeTab !== 'systems'}
                  className={`col-start-1 row-start-1 p-5 sm:p-6 font-mono text-xs sm:text-[13px] leading-relaxed text-ink flex flex-col justify-center divide-y-2 divide-black/10 transition-opacity duration-150 ease-out motion-reduce:transition-none ${
                    activeTab === 'systems'
                      ? 'opacity-100 visible'
                      : 'opacity-0 invisible pointer-events-none select-none'
                  }`}
                >
                  <div className="pb-3 grid grid-cols-1 sm:grid-cols-[88px_1fr] gap-2 sm:gap-3 items-baseline">
                    <span className="inline-flex justify-center w-fit px-2 py-0.5 bg-neo-blue text-black border border-black text-[11px] font-bold uppercase">
                      LLM
                    </span>
                    <span>
                      4 fine-tuned Q4_K_M GGUF models (~800 tok/s, 5-tier failover).
                    </span>
                  </div>
                  <div className="py-3 grid grid-cols-1 sm:grid-cols-[88px_1fr] gap-2 sm:gap-3 items-baseline">
                    <span className="inline-flex justify-center w-fit px-2 py-0.5 bg-neo-yellow text-black border border-black text-[11px] font-bold uppercase">
                      RecSys
                    </span>
                    <span>
                      Two-stage XGBoost DLRM with 100% hard constraint grounding.
                    </span>
                  </div>
                  <div className="pt-3 grid grid-cols-1 sm:grid-cols-[88px_1fr] gap-2 sm:gap-3 items-baseline">
                    <span className="inline-flex justify-center w-fit px-2 py-0.5 bg-neo-green text-black border border-black text-[11px] font-bold uppercase">
                      Sync
                    </span>
                    <span>
                      Offline-first LWW sync across Kotlin Android &amp; PWA clients.
                    </span>
                  </div>
                </div>

                <div
                  id="dossier-panel-offclock"
                  role="tabpanel"
                  aria-hidden={activeTab !== 'offclock'}
                  className={`col-start-1 row-start-1 p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 content-center gap-3 font-mono text-xs leading-relaxed text-ink transition-opacity duration-150 ease-out motion-reduce:transition-none ${
                    activeTab === 'offclock'
                      ? 'opacity-100 visible'
                      : 'opacity-0 invisible pointer-events-none select-none'
                  }`}
                >
                  <div className="p-3 bg-canvas border-2 border-black">
                    <strong className="text-black">F1</strong> · Spa-Francorchamps loyalist (in my
                    logo!).
                  </div>
                  <div className="p-3 bg-canvas border-2 border-black">
                    <strong className="text-black">CP</strong> · Invariants &amp; deterministic
                    logic.
                  </div>
                  <div className="p-3 bg-canvas border-2 border-black">
                    <strong className="text-black">Cricket</strong> · Match-up &amp; win-prob
                    analytics.
                  </div>
                  <div className="p-3 bg-canvas border-2 border-black">
                    <strong className="text-black">Anime</strong> · Late-night watches &amp; UI
                    craft.
                  </div>
                </div>
              </div>
            </div>

            {/* 3 Equal-Height Color-Swatched Stat Plates */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white border-2 border-black border-t-[5px] border-t-neo-blue p-3.5 shadow-neo-sm">
                <div className="font-sans text-xl sm:text-2xl font-black text-ink leading-none mb-1 tabular-nums">
                  4 GGUF
                </div>
                <div className="font-mono text-[11px] font-bold uppercase text-gray-700">
                  Fine-Tuned Models
                </div>
              </div>
              <div className="bg-white border-2 border-black border-t-[5px] border-t-neo-yellow p-3.5 shadow-neo-sm">
                <div className="font-sans text-xl sm:text-2xl font-black text-ink leading-none mb-1 tabular-nums">
                  &lt;100ms
                </div>
                <div className="font-mono text-[11px] font-bold uppercase text-gray-700">
                  Target Latency
                </div>
              </div>
              <div className="bg-white border-2 border-black border-t-[5px] border-t-neo-green p-3.5 shadow-neo-sm">
                <div className="font-sans text-xl sm:text-2xl font-black text-ink leading-none mb-1 tabular-nums">
                  8+
                </div>
                <div className="font-mono text-[11px] font-bold uppercase text-gray-700">
                  Shipped Systems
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
