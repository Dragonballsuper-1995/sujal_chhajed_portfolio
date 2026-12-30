import React, { useState } from 'react';
import { Github, ExternalLink, Zap } from 'lucide-react';
import { Project } from '../types';
import CanvasRevealEffect from './ui/CanvasRevealEffect';
import { useRecruiter, RoleFilter } from '../context/RecruiterContext';

export const isProjectMatchingRole = (project: Project, role: RoleFilter): boolean => {
  if (role === 'all') return true;
  const category = (project.category || '').toLowerCase();
  const title = (project.title || '').toLowerCase();
  const tags = (project.tags || []).map(t => t.toLowerCase());

  if (role === 'ai-ml') {
    return (
      category.includes('ai') ||
      category.includes('ml') ||
      title.includes('phonos') ||
      title.includes('metagen') ||
      title.includes('alphagaze') ||
      title.includes('anomlogbert') ||
      title.includes('proctoring') ||
      tags.some(t =>
        t.includes('bert') ||
        t.includes('xgboost') ||
        t.includes('transformers') ||
        t.includes('pytorch') ||
        t.includes('llama') ||
        t.includes('hugging') ||
        t.includes('scikit') ||
        t.includes('gemini')
      )
    );
  }

  if (role === 'fullstack') {
    return (
      category.includes('fullstack') ||
      category.includes('full-stack') ||
      category.includes('web') ||
      title.includes('loopa') ||
      title.includes('urban escapade') ||
      title.includes('proctoring') ||
      tags.some(t =>
        t.includes('react') ||
        t.includes('next') ||
        t.includes('fastapi') ||
        t.includes('kotlin') ||
        t.includes('supabase') ||
        t.includes('html') ||
        t.includes('css') ||
        t.includes('node')
      )
    );
  }

  if (role === 'data-eng') {
    return (
      category.includes('data') ||
      title.includes('fpl') ||
      title.includes('phonos') ||
      title.includes('alphagaze') ||
      tags.some(t =>
        t.includes('xgboost') ||
        t.includes('pandas') ||
        t.includes('actions') ||
        t.includes('prophet') ||
        t.includes('python') ||
        t.includes('sql')
      )
    );
  }

  return true;
};

const hexToRgb = (hex: string): number[] => {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) || 0;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 0;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 0;
  return [r, g, b];
};

interface ProjectCardProps {
  project: Project;
  onCaseStudy: (project: Project) => void;
  variant?: 'flagship' | 'archive';
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project, onCaseStudy, variant = 'flagship' }) => {
  const [isHovered, setIsHovered] = useState(false);
  const { isRecruiterMode, roleFilter } = useRecruiter();

  const rgbColor = hexToRgb(project.accentColor || '#FFDE59');
  const isRoleMatch = roleFilter === 'all' || isProjectMatchingRole(project, roleFilter);

  // ── ARCHIVE TIER VARIANT (Ultra-compact white card; full details in case study) ──
  if (variant === 'archive') {
    const handleArchiveActivate = () => {
      if (project.caseStudy) {
        onCaseStudy(project);
      }
    };

    return (
      <div
        role={project.caseStudy ? 'button' : undefined}
        tabIndex={project.caseStudy ? 0 : undefined}
        onClick={handleArchiveActivate}
        onKeyDown={(e) => {
          if (project.caseStudy && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            handleArchiveActivate();
          }
        }}
        className={`group p-5 bg-white border-2 border-black shadow-neo-sm hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-neo transition-[transform,box-shadow,opacity] duration-150 flex flex-col justify-between h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 ${
          project.caseStudy ? 'cursor-pointer' : ''
        } ${
          roleFilter !== 'all' && !isRoleMatch
            ? 'opacity-40 grayscale contrast-75 hover:opacity-100 hover:grayscale-0'
            : ''
        } ${
          roleFilter !== 'all' && isRoleMatch ? 'ring-2 ring-neo-yellow' : ''
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-sans text-base sm:text-lg font-black uppercase leading-snug text-black break-words min-w-0 flex-1 group-hover:underline underline-offset-2">
              {project.title}
            </h3>
            <span
              className="w-3 h-3 border border-black shrink-0 mt-1"
              style={{ backgroundColor: project.accentColor }}
              aria-hidden="true"
            />
          </div>

          <p className="font-mono text-xs text-gray-700 leading-relaxed line-clamp-2 mt-2">
            {project.description}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-black/15 flex items-center justify-between gap-2 font-mono text-[11px]">
          <span className="text-muted font-bold truncate min-w-0">
            {project.primaryMetric || project.category}
          </span>
          {project.caseStudy && (
            <span className="font-black text-black underline underline-offset-2 shrink-0 group-hover:text-neo-pink transition-colors duration-150">
              Inspect ↗
            </span>
          )}
        </div>
      </div>
    );
  }

  // ── FLAGSHIP TIER VARIANT (Compact header strip + dot-grid hover) ──
  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => {
        if (project.caseStudy) {
          onCaseStudy(project);
        }
      }}
      className={`relative group flex flex-col overflow-hidden bg-white border-[3px] border-black shadow-neo
        hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-neo-lg transition-[transform,box-shadow,opacity,filter] duration-150 h-full ${
          project.caseStudy ? 'cursor-pointer' : ''
        } ${
          roleFilter !== 'all' && !isRoleMatch
            ? 'opacity-40 grayscale contrast-75 hover:opacity-100 hover:grayscale-0'
            : ''
        } ${
          roleFilter !== 'all' && isRoleMatch ? 'ring-4 ring-neo-yellow' : ''
        }`}
    >
      {/* Interactive Dotted Canvas Reveal Mesh (Only active on hover) */}
      <div className="absolute inset-0 z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none mix-blend-multiply">
        <CanvasRevealEffect
          animationSpeed={3.5}
          containerClassName="bg-transparent"
          colors={[rgbColor, [0, 0, 0]]}
          opacities={[0.2, 0.2, 0.3, 0.5, 0.7, 0.9, 1]}
          dotSize={3}
          enabled={isHovered}
        />
      </div>

      {/* Header Strip */}
      <div
        className="relative z-10 px-4 py-2 border-b-2 border-black flex items-center justify-between gap-2 font-mono text-[11px] font-black uppercase text-black"
        style={{ backgroundColor: project.accentColor }}
      >
        <span className="shrink-0">{project.category}</span>
        {project.primaryMetric && (
          <span className="truncate min-w-0 text-right">{project.primaryMetric}</span>
        )}
      </div>

      {/* Body */}
      <div className="p-5 flex flex-col flex-1 relative z-10">
        {roleFilter !== 'all' && isRoleMatch && (
          <span className="self-start mb-2 font-mono text-[10px] font-black uppercase px-2 py-0.5 bg-black text-neo-yellow border border-black">
            ★ Match
          </span>
        )}

        <h3 className="font-sans text-xl sm:text-2xl font-black text-black uppercase tracking-tight leading-tight group-hover:underline underline-offset-4 break-words min-w-0">
          {project.title}
        </h3>

        {project.tagline && (
          <p className="font-mono text-xs font-semibold text-muted line-clamp-1 mt-1">
            {project.tagline}
          </p>
        )}

        <p className="font-mono text-xs sm:text-[13px] text-gray-800 leading-relaxed line-clamp-3 mt-3">
          {project.description}
        </p>

        {/* Max 3 Tags (all in Recruiter Mode) */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {(isRecruiterMode ? project.tags : project.tags.slice(0, 3)).map((tag) => (
            <span
              key={tag}
              className="font-mono text-[10px] font-bold px-2 py-0.5 bg-canvas text-black border border-black/40"
            >
              {tag}
            </span>
          ))}
          {!isRecruiterMode && project.tags.length > 3 && (
            <span className="font-mono text-[10px] font-bold px-1 py-0.5 text-muted self-center">
              +{project.tags.length - 3}
            </span>
          )}
        </div>

        {/* Compact Recruiter Mode Architecture & Metrics Block */}
        {isRecruiterMode && project.caseStudy && (
          <div className="mt-4 p-3 bg-canvas border-2 border-black shadow-neo-sm space-y-2.5">
            <div className="flex items-center justify-between border-b border-black/20 pb-1.5 gap-2">
              <span className="font-mono text-[10px] font-black uppercase text-black flex items-center gap-1">
                <Zap size={12} className="fill-black shrink-0" />
                Architecture Brief
              </span>
              <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 bg-black text-white uppercase">
                In-Line
              </span>
            </div>

            {project.caseStudy.architecture && project.caseStudy.architecture.length > 0 && (
              <div className="space-y-1">
                {project.caseStudy.architecture.map((arch, idx) => (
                  <div key={idx} className="bg-white px-2 py-1.5 border border-black/25 text-[10px] font-mono leading-snug">
                    <span className="font-black text-black">{arch.step}: {arch.title}</span>
                    <p className="text-gray-700 mt-0.5">{arch.detail}</p>
                  </div>
                ))}
              </div>
            )}

            {project.caseStudy.metrics && project.caseStudy.metrics.length > 0 && (
              <div className="pt-2 border-t border-black/15 grid grid-cols-2 gap-1.5">
                {project.caseStudy.metrics.map((m, idx) => (
                  <div key={idx} className="bg-white p-1.5 border border-black/25 text-center font-mono min-w-0">
                    <div className="text-[9px] text-muted font-bold truncate">{m.label}</div>
                    <div className="text-[11px] font-black text-black truncate">{m.value}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Slim Footer Row */}
        <div className="mt-auto pt-4 flex items-center justify-between gap-2">
          {project.caseStudy ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCaseStudy(project);
              }}
              className="bg-black text-neo-yellow hover:bg-neo-yellow hover:text-black border-2 border-black px-3 py-1.5 font-mono text-xs font-black uppercase inline-flex items-center gap-1.5 transition-[color,background-color,box-shadow,transform] duration-150 cursor-pointer active:translate-x-0.5 active:translate-y-0.5"
            >
              <span>Case Study ↗</span>
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-1.5">
            {project.link && (
              <a
                href={project.link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Open ${project.title} live demo`}
                title="Live Demo"
                className="p-2 bg-white text-black border-2 border-black hover:bg-neo-yellow transition-[color,background-color,transform] duration-150 inline-flex items-center justify-center"
              >
                <ExternalLink size={14} />
              </a>
            )}
            {project.github && (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`View ${project.title} source on GitHub`}
                title="GitHub"
                className="p-2 bg-white text-black border-2 border-black hover:bg-neo-yellow transition-[color,background-color,transform] duration-150 inline-flex items-center justify-center"
              >
                <Github size={14} />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default React.memo(ProjectCard);