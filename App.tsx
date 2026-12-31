
import React, { useState, useEffect, useCallback, useRef, Suspense, lazy } from 'react';

import ScrollToTopButton from './components/ScrollToTopButton';
import ToastNotification from './components/ToastNotification';
import Header from './components/Header';
import HeroAboutStage from './components/HeroAboutStage';
import Skills from './components/Skills';
import ProjectsSection from './components/ProjectsSection';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';
import ResumeModal from './components/ResumeModal';
import CustomCursor from './components/CustomCursor';
import Preloader from './components/Preloader';
import { Sheet, SheetContent } from './components/ui/Sheet';
import BackgroundGrid from './components/BackgroundGrid';
import DevToolsGreeting from './components/DevToolsGreeting';
import ClickRipple from './components/ClickRipple';
// Lazy loaded components (not needed for initial visual render)
const ProjectCaseStudy = lazy(() => import('./components/ProjectCaseStudy'));

import { useScrollSpy } from './hooks';
import { NavSection, Project } from './types';
import { RecruiterProvider } from './context/RecruiterContext';


const pathToSection = (path: string): NavSection | null => {
  const clean = path.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!clean || clean === 'home' || clean === 'hero') return NavSection.HERO;
  if (clean === 'about') return NavSection.ABOUT;
  if (clean === 'skills') return NavSection.SKILLS;
  if (clean === 'projects') return NavSection.PROJECTS;
  if (clean === 'contact') return NavSection.CONTACT;
  return null;
};

const sectionToPath = (section: NavSection): string => {
  if (section === NavSection.HERO) return '/';
  return `/${section}`;
};

const AppContent: React.FC = () => {
  const [isResumeOpen, setIsResumeOpen] = useState(false);

  // Sheet state for Project Case Study
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  // Custom hook for scroll spy + optimistic nav target during kinetic glide
  const scrollSpySection = useScrollSpy();
  const [navTarget, setNavTarget] = useState<NavSection | null>(null);
  const glideRafRef = useRef<number | null>(null);
  const activeSection = navTarget ?? scrollSpySection;
  const [toast, setToast] = useState({ message: '', visible: false, type: 'success' as 'success' | 'error' });

  const cancelGlide = useCallback(() => {
    if (glideRafRef.current !== null) {
      window.cancelAnimationFrame(glideRafRef.current);
      glideRafRef.current = null;
    }
    setNavTarget(null);
  }, []);

  const scrollToSection = useCallback((id: NavSection, updateHistory = true, smooth = true) => {
    cancelGlide();

    const getTargetY = (): number => {
      if (id === NavSection.HERO) return 0;
      const divider = document.querySelector(`[data-section-divider="${id}"]`);
      const target = divider ?? document.getElementById(id);
      if (!target) return 0;
      return Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY - 64));
    };

    const targetY = getTargetY();
    const startY = window.scrollY;
    const distance = Math.abs(targetY - startY);
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const triggerDividerHighlight = () => {
      if (id !== NavSection.HERO) {
        window.dispatchEvent(
          new CustomEvent('sujal:divider-highlight', { detail: { sectionId: id } })
        );
      }
    };

    if (!smooth || prefersReduced || distance < 4) {
      window.scrollTo(0, targetY);
      if (smooth) triggerDividerHighlight();
    } else {
      setNavTarget(id);
      const duration = Math.min(820, Math.max(420, distance * 0.28 + 320));
      const startTime = performance.now();

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 3.2);
        window.scrollTo(0, Math.round(startY + (targetY - startY) * eased));

        if (t < 1) {
          glideRafRef.current = window.requestAnimationFrame(step);
        } else {
          glideRafRef.current = null;
          setNavTarget(null);
          triggerDividerHighlight();
        }
      };

      glideRafRef.current = window.requestAnimationFrame(step);
    }

    if (updateHistory) {
      const targetPath = sectionToPath(id);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ section: id }, '', targetPath);
      }
    }
  }, [cancelGlide]);

  // Interrupt kinetic glide immediately if the user manually scrolls
  useEffect(() => {
    const onUserScrollIntent = () => {
      if (glideRafRef.current !== null) cancelGlide();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
        onUserScrollIntent();
      }
    };
    window.addEventListener('wheel', onUserScrollIntent, { passive: true });
    window.addEventListener('touchstart', onUserScrollIntent, { passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });
    return () => {
      window.removeEventListener('wheel', onUserScrollIntent);
      window.removeEventListener('touchstart', onUserScrollIntent);
      window.removeEventListener('keydown', onKeyDown);
      if (glideRafRef.current !== null) {
        window.cancelAnimationFrame(glideRafRef.current);
      }
    };
  }, [cancelGlide]);

  // On page load or refresh: if URL has a section path (/about, /skills), jump to it directly
  useEffect(() => {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }

    const initialSection = pathToSection(window.location.pathname);
    if (initialSection && initialSection !== NavSection.HERO) {
      // Allow DOM to settle before jumping
      const timer = setTimeout(() => {
        scrollToSection(initialSection, false, false);
      }, 60);
      return () => clearTimeout(timer);
    } else {
      window.scrollTo(0, 0);
    }
  }, [scrollToSection]);

  // Handle browser back and forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const section = pathToSection(window.location.pathname);
      if (section) {
        scrollToSection(section, false, true);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [scrollToSection]);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, visible: true, type });
  }, []);

  const handleCloseToast = useCallback(() => {
    setToast(prev => ({ ...prev, visible: false }));
  }, []);

  const copyToClipboard = useCallback((text: string, type: string) => {
    navigator.clipboard.writeText(text);
    showToast(
      type.includes('email')
        ? "Email ID Copied!"
        : "Phone Copied!",
      'success'
    );
  }, [showToast]);

  const openResumeModal = useCallback(() => {
    setIsResumeOpen(true);
  }, []);

  const closeResumeModal = useCallback(() => {
    setIsResumeOpen(false);
  }, []);

  // Handle opening project details
  const handleProjectClick = useCallback((project: Project) => {
    setSelectedProject(project);
  }, []);

  // Body scroll lock for modals (never clear scroll lock while Preloader is active)
  useEffect(() => {
    if (selectedProject || isResumeOpen) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else if (document.documentElement.dataset.preloading !== 'true') {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
  }, [selectedProject, isResumeOpen]);

  return (
    <>
      <Preloader targetLogoId="nav-sujal-wordmark" />

      {/* Desktop Custom Crosshair & Ring Follower Cursor */}
      <CustomCursor />

      {/* Mouse Click Ripple Shockwave Effect (Finalized: Dead Space + Matrix Wave) */}
      <ClickRipple />

      {/* Main content */}
      <main className="min-h-svh flex flex-col font-sans bg-transparent text-ink relative">
        {/* DevTools Console Greeting (invisible, fires once on mount) */}
        <DevToolsGreeting />

        {/* Persistent Canvas Interactive ASCII Matrix */}
        <BackgroundGrid />

        <Header
          activeSection={activeSection}
          scrollToSection={scrollToSection}
          openResumeModal={openResumeModal}
        />

        <HeroAboutStage
          photoColorMode="photo-rgb"
          scrollToSection={scrollToSection}
          openResumeModal={openResumeModal}
        />
        <Skills />
        <ProjectsSection
          onProjectClick={handleProjectClick}
        />

        <ContactSection
          copyToClipboard={copyToClipboard}
        />

        <Footer
          scrollToSection={scrollToSection}
          openResumeModal={openResumeModal}
        />

        {/* In-Portfolio Resume Modal/Sheet */}
        <ResumeModal
          isOpen={isResumeOpen}
          onClose={closeResumeModal}
        />

        {/* Project Case Study Sheet */}
        <Sheet open={!!selectedProject} onOpenChange={(open) => !open && setSelectedProject(null)}>
          <SheetContent className="w-full sm:max-w-3xl p-0 border-l border-ink overflow-y-auto">
            {selectedProject && (
              <Suspense fallback={<div className="flex items-center justify-center h-full p-10"><span className="animate-pulse">Loading project details...</span></div>}>
                <ProjectCaseStudy project={selectedProject} />
              </Suspense>
            )}
          </SheetContent>
        </Sheet>

        <ScrollToTopButton />

        <ToastNotification
          message={toast.message}
          isVisible={toast.visible}
          onClose={handleCloseToast}
          type={toast.type}
        />
      </main>
    </>
  );
};

const App: React.FC = () => {
  return (
    <RecruiterProvider>
      <AppContent />
    </RecruiterProvider>
  );
};

export default App;
