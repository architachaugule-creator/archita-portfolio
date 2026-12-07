import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ArrowDown, ArrowRight, Eye, EyeOff} from 'lucide-react';
import {motion} from 'motion/react';
import {
  ABOUT_PORTRAIT_SLOT,
  DISCIPLINE_SECTIONS,
  PORTFOLIO_PROJECTS,
  type DisciplineId,
  type DisciplineSection,
} from './data/portfolioData';
import {
  clearAllArtworks,
  loadAllArtworks,
  removeArtwork,
  saveMediaFile,
  type StoredArtwork,
} from './utils/imageStore';
import {ArtworkSlot} from './components/ArtworkSlot';
import {Navbar} from './components/Navbar';
import {ProjectCard} from './components/ProjectCard';
import {ProjectDetailPage} from './components/ProjectDetailPage';
import {ContactSection} from './components/ContactSection';

export default function App() {
  const [artworks, setArtworks] = useState<Record<string, StoredArtwork>>({});
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#project/')) {
      const id = window.location.hash.replace('#project/', '');
      return PORTFOLIO_PROJECTS.some((p) => p.id === id) ? id : null;
    }
    return null;
  });
  const [activeDisciplineFilter, setActiveDisciplineFilter] = useState<'all' | DisciplineId>('all');
  const [showUploadControls, setShowUploadControls] = useState(true);
  const [activeNavSection, setActiveNavSection] = useState('home');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    loadAllArtworks().then(setArtworks);
  }, []);

  // Sync browser back/forward navigation with project detail route hash
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#project/')) {
        const id = hash.replace('#project/', '');
        if (PORTFOLIO_PROJECTS.some((p) => p.id === id)) {
          setSelectedProjectId(id);
          window.scrollTo({top: 0, behavior: 'auto'});
          return;
        }
      }
      setSelectedProjectId(null);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const showToast = useCallback((msg: string) => {
    setFeedbackMessage(msg);
    window.setTimeout(() => {
      setFeedbackMessage((current) => (current === msg ? null : current));
    }, 3200);
  }, []);

  const handleUploadArtwork = useCallback(
    async (slotId: string, file: File) => {
      try {
        const saved = await saveMediaFile(slotId, file);
        setArtworks((prev) => ({...prev, [slotId]: saved}));
        showToast(`Uploaded "${file.name}"`);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to upload file.';
        showToast(message);
      }
    },
    [showToast]
  );

  const handleResetArtwork = useCallback(
    async (slotId: string) => {
      await removeArtwork(slotId);
      setArtworks((prev) => {
        const next = {...prev};
        delete next[slotId];
        return next;
      });
      showToast('Restored artwork placeholder.');
    },
    [showToast]
  );

  const handleResetAllArtworks = useCallback(async () => {
    await clearAllArtworks();
    setArtworks({});
    showToast('All slots restored to placeholder plates.');
  }, [showToast]);

  const openProject = useCallback((projectId: string) => {
    setSelectedProjectId(projectId);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `#project/${projectId}`);
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  }, []);

  const backToProjects = useCallback(() => {
    const previousProject = PORTFOLIO_PROJECTS.find((p) => p.id === selectedProjectId);
    setSelectedProjectId(null);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '#portfolio');
      window.setTimeout(() => {
        const targetId = previousProject ? previousProject.disciplineId : 'portfolio';
        const el = document.getElementById(targetId) || document.getElementById('portfolio');
        el?.scrollIntoView({behavior: 'smooth', block: 'start'});
      }, 60);
    }
  }, [selectedProjectId]);

  const scrollToSection = useCallback(
    (sectionId: string) => {
      setActiveNavSection(sectionId);
      if (selectedProjectId !== null) {
        setSelectedProjectId(null);
        window.history.pushState(null, '', `#${sectionId}`);
        window.setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({behavior: 'smooth', block: 'start'});
        }, 80);
      } else {
        document.getElementById(sectionId)?.scrollIntoView({behavior: 'smooth', block: 'start'});
      }
    },
    [selectedProjectId]
  );

  const handleSelectDisciplineFromMenu = useCallback(
    (disciplineId: DisciplineId) => {
      setActiveDisciplineFilter('all');
      setSelectedProjectId(null);
      setActiveNavSection('portfolio');
      window.history.pushState(null, '', `#${disciplineId}`);
      window.setTimeout(() => {
        document.getElementById(disciplineId)?.scrollIntoView({behavior: 'smooth', block: 'start'});
      }, 80);
    },
    []
  );

  const selectedProjectIndex = useMemo(
    () => PORTFOLIO_PROJECTS.findIndex((p) => p.id === selectedProjectId),
    [selectedProjectId]
  );

  const selectedProject = selectedProjectIndex >= 0 ? PORTFOLIO_PROJECTS[selectedProjectIndex] : null;
  const previousProject =
    selectedProjectIndex > 0 ? PORTFOLIO_PROJECTS[selectedProjectIndex - 1] : null;
  const nextProject =
    selectedProjectIndex >= 0 && selectedProjectIndex < PORTFOLIO_PROJECTS.length - 1
      ? PORTFOLIO_PROJECTS[selectedProjectIndex + 1]
      : null;

  const visibleDisciplines = useMemo(() => {
    if (activeDisciplineFilter === 'all') return DISCIPLINE_SECTIONS;
    return DISCIPLINE_SECTIONS.filter((d) => d.id === activeDisciplineFilter);
  }, [activeDisciplineFilter]);

  const uploadedCount = Object.keys(artworks).length;

  const getSectionGridClass = (section: DisciplineSection, count: number): string => {
    if (section.id === 'movie-posters' || (section.id === 'art-illustrations' && count === 3)) {
      return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8';
    }
    if (section.id === 'branding' || section.id === 'product-design') {
      return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8';
    }
    return 'grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10';
  };

  return (
    <div className="min-h-screen bg-[#120b0d] text-[#f4e9e7] flex flex-col">
      <Navbar
        activeSection={selectedProject ? 'portfolio' : activeNavSection}
        onNavigateHome={() => {
          setSelectedProjectId(null);
          setActiveNavSection('home');
          window.history.pushState(null, '', '#home');
          window.scrollTo({top: 0, behavior: 'smooth'});
        }}
        onNavigateSection={scrollToSection}
        onSelectDiscipline={handleSelectDisciplineFromMenu}
      />

      {/* Subtle upload feedback notification */}
      {feedbackMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-5 py-3 bg-[#4b0718] border border-[#b92548] text-xs font-body-arial text-[#f4e9e7] shadow-xl"
        >
          {feedbackMessage}
        </div>
      )}

      {selectedProject ? (
        <ProjectDetailPage
          project={selectedProject}
          artworks={artworks}
          previousProject={previousProject}
          nextProject={nextProject}
          onBackToProjects={backToProjects}
          onOpenProject={openProject}
          onUpload={handleUploadArtwork}
          onReset={handleResetArtwork}
        />
      ) : (
        <main className="flex-1">
          {/* 1. HOME / HERO SECTION */}
          <section
            id="home"
            className="relative overflow-hidden border-b border-[#4b0718]/80"
            style={{
              backgroundImage:
                'radial-gradient(circle at 82% 24%, rgba(75, 7, 24, 0.45), transparent 52%), radial-gradient(circle at 12% 84%, rgba(137, 15, 43, 0.2), transparent 45%)',
            }}
          >
            <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20 lg:py-24 bg-[#fff0f3]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                {/* Hero Left: Editorial Typographic Lockup */}
                <motion.div
                  initial={{opacity: 0, y: 18}}
                  animate={{opacity: 1, y: 0}}
                  transition={{duration: 0.65, ease: [0.16, 1, 0.3, 1]}}
                  className="lg:col-span-12 flex flex-col justify-between py-2"
                >
                  <div>
                    <p className="text-xs sm:text-sm tracking-[0.14em] uppercase text-[#d6aaa5] font-body-arial mb-6">
                      Graphic Designer | Visual Artist | Creative Thinker
                    </p>

                    <h1 className="font-[Georgia,serif] text-5xl sm:text-6xl lg:text-[4.75rem] xl:text-[5.5rem] leading-[0.98] tracking-[-0.02em] text-[#000000]">
                      ARCHITA
                      <br />
                      CHAUGULE
                    </h1>

                    <p className="mt-7 text-base sm:text-lg text-[#d50054] font-body-arial leading-relaxed max-w-xl">
                      Crafting evocative brand identities, expressive typography, theatrical movie posters, illustrated worlds, and moving stories shaped with precision and emotion.
                    </p>

                    <div className="mt-9 flex flex-wrap items-center gap-5">
                      <button
                        type="button"
                        onClick={() => scrollToSection('portfolio')}
                        className="inline-flex items-center gap-3 px-7 py-3.5 bg-[#b92548] hover:bg-[#890f2b] text-white text-xs sm:text-sm font-body-arial font-medium tracking-[0.08em] transition-colors duration-200 cursor-pointer"
                      >
                        <span>Explore My Work</span>
                        <ArrowDown className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => scrollToSection('about')}
                        className="inline-flex items-center gap-2 py-3 text-xs sm:text-sm font-body-arial tracking-[0.06em] text-[#d6aaa5] hover:text-white border-b border-[#890f2b] hover:border-[#b92548] transition-colors cursor-pointer"
                      >
                        <span className="text-[#d50054]">About Me</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#d50054]" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Hero Bottom Editorial Anchor Index */}
                  <div className="mt-12 pt-6 border-t border-[#4b0718]/80 grid grid-cols-2 sm:grid-cols-3 gap-6 font-body-arial">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.12em] text-[#d50054]">
                        Disciplines
                      </p>
                      <p className="mt-1 text-sm text-[#000000] tabular-nums">
                        08 Creative Practices
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.12em] text-[#d50054]">
                        Curated Works
                      </p>
                      <p className="mt-1 text-sm text-[#000000] tabular-nums">
                        {PORTFOLIO_PROJECTS.length} Selected Case Studies
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-[11px] uppercase tracking-[0.12em] text-[#d50054]">
                        Availability
                      </p>
                      <p className="mt-1 text-sm text-[#000000]">
                        Commissions & Internships
                      </p>
                    </div>
                  </div>
                </motion.div>

              </div>
            </div>

            {/* Subtle Editorial Marquee Divider */}
            <div className="border-t border-[#4b0718]/80 bg-[#170c0f] py-3 overflow-hidden">
              <div className="flex whitespace-nowrap animate-marquee text-xs tracking-[0.16em] uppercase text-[#d6aaa5]/80 font-body-arial">
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex items-center gap-6 pr-6">
                    <span>Branding & Graphic Design</span>
                    <span className="text-[#b92548]" aria-hidden="true">·</span>
                    <span>Product Design & Lookbooks</span>
                    <span className="text-[#b92548]" aria-hidden="true">·</span>
                    <span>Movie Posters</span>
                    <span className="text-[#b92548]" aria-hidden="true">·</span>
                    <span>Typography</span>
                    <span className="text-[#b92548]" aria-hidden="true">·</span>
                    <span>Web Design</span>
                    <span className="text-[#b92548]" aria-hidden="true">·</span>
                    <span>Animation</span>
                    <span className="text-[#b92548]" aria-hidden="true">·</span>
                    <span>Character Design</span>
                    <span className="text-[#b92548]" aria-hidden="true">·</span>
                    <span>Art, Sketches & Illustrations</span>
                    <span className="text-[#b92548]" aria-hidden="true">·</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 2. ABOUT ME SECTION */}
          <section id="about" className="py-20 sm:py-28 border-b border-[#4b0718]/80 bg-[#590d22]">
            <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
                {/* Artist Portrait Placeholder */}
                <div className="lg:col-span-5">
                  <div className="p-3 bg-[#170c0f] border border-[#4b0718]">
                    <ArtworkSlot
                      slotId={ABOUT_PORTRAIT_SLOT.slotId}
                      label={ABOUT_PORTRAIT_SLOT.label}
                      code={ABOUT_PORTRAIT_SLOT.code}
                      dimensions={ABOUT_PORTRAIT_SLOT.dimensions}
                      motif="portrait"
                      aspectClass="aspect-[4/5]"
                      artwork={artworks[ABOUT_PORTRAIT_SLOT.slotId]}
                      onUpload={handleUploadArtwork}
                      onReset={handleResetArtwork}
                      showUploadControls={showUploadControls}
                    />
                  </div>
                </div>

                {/* Artist Bio & Practice */}
                <div className="lg:col-span-7 space-y-7">
                  <div>
                    <p className="text-xs tracking-[0.16em] uppercase text-[#b92548] font-body-arial mb-3">
                      00 · About Me
                    </p>
                    <h2 className="font-display-pearl text-3xl sm:text-5xl text-[#f4e9e7] leading-[1.1]">
                      Visual Storytelling Across Print, Screen & Motion
                    </h2>
                  </div>

                  <p className="text-lg sm:text-xl text-[#f4e9e7] font-body-arial leading-relaxed">
                    I am a graphic design student interested in branding, illustration, animation, visual communication, typography and digital design.
                  </p>

                  <p className="text-sm sm:text-base text-[#d6aaa5] font-body-arial leading-relaxed max-w-2xl">
                    My creative practice begins in physical sketchbooks and ends in deliberate, contemporary design systems—whether shaping a tactile book jacket, composing theatrical key art for film, designing character lineups, or choreographing frame-by-frame motion.
                  </p>

                  <div className="pt-6 border-t border-[#4b0718] grid grid-cols-1 sm:grid-cols-2 gap-8 font-body-arial">
                    <div>
                      <h3 className="text-xs uppercase tracking-[0.14em] text-[#b92548] mb-2.5">
                        Core Design Interests
                      </h3>
                      <p className="text-sm text-[#d6aaa5] leading-relaxed">
                        Brand Identity · Visual Communication · Experimental Typography · Editorial Layout · Illustration & Animation
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xs uppercase tracking-[0.14em] text-[#b92548] mb-2.5">
                        Studio Tools
                      </h3>
                      <p className="text-sm text-[#d6aaa5] leading-relaxed">
                        Illustrator · InDesign · Photoshop · Figma · After Effects · Premiere Pro · HTML/CSS
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* DISCIPLINES INDEX & FILTER TOOLBAR */}
          <section id="disciplines-index" className="py-12 sm:py-16 bg-[#170c0f] border-b border-[#4b0718]/80">
            <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
                <div>
                  <p className="text-xs tracking-[0.16em] uppercase text-[#b92548] font-body-arial mb-2">
                    Portfolio Index
                  </p>
                  <h2 className="font-display-pearl text-3xl sm:text-4xl text-[#f4e9e7]">
                    Eight Creative Disciplines
                  </h2>
                </div>

                {/* Studio Upload Controls Toggle (placed in workspace toolbar, never header) */}
                <div className="flex flex-wrap items-center gap-3 font-body-arial">
                  <button
                    type="button"
                    onClick={() => setShowUploadControls((prev) => !prev)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs border border-[#4b0718] hover:border-[#b92548] bg-[#120b0d] text-[#d6aaa5] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {showUploadControls ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-[#b92548]" aria-hidden="true" />
                        Hide Upload Buttons
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-[#b92548]" aria-hidden="true" />
                        Show Upload Buttons
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Functional Discipline Filter Tabs */}
              <div
                role="tablist"
                aria-label="Filter portfolio by discipline"
                className="flex flex-wrap items-center gap-2 font-body-arial"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeDisciplineFilter === 'all'}
                  onClick={() => {
                    setActiveDisciplineFilter('all');
                    scrollToSection('portfolio');
                  }}
                  className={`px-4 py-2 text-xs tracking-[0.04em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeDisciplineFilter === 'all'
                      ? 'bg-[#b92548] text-white'
                      : 'bg-[#120b0d] border border-[#4b0718] text-[#d6aaa5] hover:text-white hover:border-[#890f2b]'
                  }`}
                >
                  All Disciplines ({PORTFOLIO_PROJECTS.length})
                </button>
                {DISCIPLINE_SECTIONS.map((disc) => (
                  <button
                    key={disc.id}
                    type="button"
                    role="tab"
                    aria-selected={activeDisciplineFilter === disc.id}
                    onClick={() => {
                      setActiveDisciplineFilter(disc.id);
                      window.setTimeout(() => {
                        document.getElementById('portfolio')?.scrollIntoView({behavior: 'smooth'});
                      }, 40);
                    }}
                    className={`px-4 py-2 text-xs tracking-[0.04em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeDisciplineFilter === disc.id
                        ? 'bg-[#b92548] text-white'
                        : 'bg-[#120b0d] border border-[#4b0718] text-[#d6aaa5] hover:text-white hover:border-[#890f2b]'
                    }`}
                  >
                    <span className="tabular-nums opacity-75 mr-1.5">{disc.number}</span>
                    {disc.shortLabel}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 3–10. ALL PORTFOLIO DISCIPLINE SECTIONS */}
          <div id="portfolio" className="divide-y divide-[#4b0718]/75">
            {visibleDisciplines.map((section) => {
              const sectionProjects = PORTFOLIO_PROJECTS.filter(
                (project) => project.disciplineId === section.id
              );

              return (
                <section
                  key={section.id}
                  id={section.id}
                  className={`py-16 sm:py-24 scroll-mt-16 ${
                    section.id === 'product-design' || section.id === 'character-design'
                      ? 'bg-[#fff0f3]'
                      : section.id === 'typography' || section.id === 'animation'
                        ? 'bg-[#590d22]'
                        : ''
                  }`}
                >
                  <div
                    className={`max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 ${
                      section.id === 'typography' || section.id === 'animation'
                        ? 'bg-[#590d22]'
                        : section.id === 'character-design'
                          ? 'bg-[#fff0f3]'
                          : ''
                    }`}
                  >
                    {/* Editorial Section Header */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end mb-10 sm:mb-12">
                      <div className="lg:col-span-7">
                        <p
                          className={`text-xs tracking-[0.14em] uppercase font-body-arial mb-2.5 tabular-nums ${
                            section.id === 'typography'
                              ? 'text-[#c85472]'
                              : section.id === 'animation'
                                ? 'text-[#ffe5ea]'
                                : 'text-[#b92548]'
                          }`}
                        >
                          Discipline {section.number} · {section.subtitle}
                        </p>
                        <h2
                          className={`font-display-pearl text-3xl sm:text-4xl lg:text-5xl leading-[1.08] ${
                            section.id === 'product-design' || section.id === 'character-design'
                              ? 'text-[#000000]'
                              : 'text-[#f4e9e7]'
                          }`}
                        >
                          {section.title}
                        </h2>
                      </div>
                      <div className="lg:col-span-5">
                        <p
                          className={`text-sm sm:text-base font-body-arial leading-relaxed ${
                            section.id === 'product-design'
                              ? 'text-[#9e3d5e]'
                              : section.id === 'character-design'
                                ? 'text-[#a21d3a]'
                                : 'text-[#d6aaa5]/90'
                          }`}
                        >
                          {section.description}
                        </p>
                      </div>
                    </div>

                    {/* Curated Project Grid */}
                    <div className={getSectionGridClass(section, sectionProjects.length)}>
                      {sectionProjects.map((project, idx) => (
                        <ProjectCard
                          key={`${project.id}-${project.plateNumber}-${idx}`}
                          project={project}
                          artwork={artworks[project.coverSlotId]}
                          onOpenProject={openProject}
                          onUpload={handleUploadArtwork}
                          onReset={handleResetArtwork}
                          showUploadControls={showUploadControls}
                          featured={sectionProjects.length === 2 && idx === 0 && section.id === 'typography'}
                        />
                      ))}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>

          {/* 11. CONTACT SECTION */}
          <ContactSection
            uploadedCount={uploadedCount}
            onResetAllArtworks={handleResetAllArtworks}
          />
        </main>
      )}

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#4b0718] bg-[#a4133c] py-8 font-body-arial">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#d6aaa5]/75">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display-pearl text-sm text-[#ffffff] tracking-[0.06em]">
              ARCHITA CHAUGULE
            </span>
            <span aria-hidden="true">·</span>
            <span>Graphic Designer & Visual Artist</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => scrollToSection('home')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Back to Top
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('portfolio')}
              className="text-[#ebebeb] hover:text-white transition-colors cursor-pointer"
            >
              Portfolio
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="text-[#ffffff] hover:text-white transition-colors cursor-pointer"
            >
              Contact
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
