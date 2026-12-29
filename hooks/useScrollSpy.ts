import { useState, useEffect } from 'react';
import { NavSection } from '../types';

/**
 * Custom hook for tracking which section is currently visible in the viewport.
 * Updates as user scrolls through the page.
 */
export const useScrollSpy = () => {
    const [activeSection, setActiveSection] = useState<NavSection>(NavSection.HERO);

    useEffect(() => {
        let ticking = false;
        const sections = Object.values(NavSection);

        let viewportHeight = window.innerHeight;
        let docHeight = document.documentElement.scrollHeight;
        let contactTop: number | null = null;
        let sectionMetrics: { id: NavSection; top: number; height: number }[] = [];
        let lastActive: NavSection = NavSection.HERO;

        const measure = () => {
            viewportHeight = window.innerHeight;
            docHeight = document.documentElement.scrollHeight;

            const contactEl = document.getElementById(NavSection.CONTACT);
            contactTop = contactEl ? contactEl.offsetTop : null;

            const nextMetrics: { id: NavSection; top: number; height: number }[] = [];
            for (const sectionId of sections) {
                const el = document.getElementById(sectionId);
                if (el) {
                    nextMetrics.push({
                        id: sectionId as NavSection,
                        top: el.offsetTop,
                        height: el.offsetHeight,
                    });
                }
            }
            sectionMetrics = nextMetrics;
        };

        const updateActiveSection = () => {
            const scrollY = window.scrollY;
            const triggerPoint = scrollY + viewportHeight * 0.35;

            let active: NavSection = NavSection.HERO;

            if (scrollY + viewportHeight >= docHeight - 100) {
                active = NavSection.CONTACT;
            } else if (contactTop !== null && triggerPoint >= contactTop) {
                active = NavSection.CONTACT;
            } else {
                for (const metric of sectionMetrics) {
                    if (triggerPoint >= metric.top && triggerPoint < metric.top + metric.height) {
                        active = metric.id;
                        break;
                    }
                }
            }

            if (active !== lastActive) {
                lastActive = active;
                setActiveSection(active);
            }
        };

        const onScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    updateActiveSection();
                    ticking = false;
                });
                ticking = true;
            }
        };

        const onResize = () => {
            measure();
            updateActiveSection();
        };

        const ro = new ResizeObserver(onResize);
        ro.observe(document.documentElement);

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize, { passive: true });
        measure();
        updateActiveSection();

        return () => {
            ro.disconnect();
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onResize);
        };
    }, []);

    return activeSection;
};

export default useScrollSpy;
