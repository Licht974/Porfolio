import { useEffect, useRef, useState } from "react";

const solvedPuzzle = [1, 2, 3, 4, 5, 6, 7, 8, 0];
const journalDays = [
  ["day1", "picture 1", "Nov 25"],
  ["day2", "picture 2", "Nov 26"],
  ["day3", "picture 3", "Nov 27"],
];
const sidebarItems = [
  { label: "Overview", href: "#home", icon: "overview" },
  { label: "Skills & projects", href: "#skills", icon: "skills" },
  { label: "Cebu journal", href: "#journal", icon: "journal" },
  { label: "Curriculum vitae", href: "#about", icon: "cv" },
  { label: "Contact", href: "#contact", icon: "contact" },
];

function SidebarIcon({ name }) {
  const paths = {
    overview: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5.5 9v11h13V9M9.5 20v-6h5v6" />
      </>
    ),
    skills: (
      <>
        <rect x="4" y="4" width="6" height="6" rx="1" />
        <rect x="14" y="4" width="6" height="6" rx="1" />
        <rect x="4" y="14" width="6" height="6" rx="1" />
        <rect x="14" y="14" width="6" height="6" rx="1" />
      </>
    ),
    journal: (
      <>
        <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v18H7.5A2.5 2.5 0 0 1 5 17.5z" />
        <path d="M5 17.5A2.5 2.5 0 0 1 7.5 15H20M9 7h7M9 10h7" />
      </>
    ),
    cv: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="10" r="2" />
        <path d="M5.5 16a3.5 3.5 0 0 1 7 0M15 9h3M15 13h3M15 17h3" />
      </>
    ),
    contact: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m4 7 8 6 8-6" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function createPuzzleBoard() {
  const board = [...solvedPuzzle];
  let previousEmpty = -1;

  for (let turn = 0; turn < 80; turn += 1) {
    const empty = board.indexOf(0);
    const row = Math.floor(empty / 3);
    const column = empty % 3;
    const movable = board
      .map((_, index) => index)
      .filter((index) => {
        const nextRow = Math.floor(index / 3);
        const nextColumn = index % 3;
        return index !== previousEmpty
          && Math.abs(row - nextRow) + Math.abs(column - nextColumn) === 1;
      });
    const tile = movable[Math.floor(Math.random() * movable.length)];
    [board[empty], board[tile]] = [board[tile], board[empty]];
    previousEmpty = empty;
  }

  if (board.every((tile, position) => tile === solvedPuzzle[position])) {
    [board[7], board[8]] = [board[8], board[7]];
  }

  return board;
}

function readLeaderboard() {
  try {
    const saved = window.localStorage.getItem("cebu-puzzle-leaderboard");
    if (!saved) return [];
    const entries = JSON.parse(saved);
    if (!Array.isArray(entries)) throw new Error("Saved puzzle leaderboard is not a list");
    return entries
      .filter((entry) => entry && typeof entry.name === "string" && Number.isFinite(entry.score) && Number.isFinite(entry.moves))
      .sort((a, b) => b.score - a.score || a.moves - b.moves)
      .slice(0, 5);
  } catch (error) {
    console.error("Could not read puzzle leaderboard", error);
    return [];
  }
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isCompact, setIsCompact] = useState(() => window.matchMedia("(max-width: 760px)").matches);
  const [activeDay, setActiveDay] = useState("day1");
  const [pictures, setPictures] = useState({});
  const [photoStatus, setPhotoStatus] = useState("loading");
  const [lightbox, setLightbox] = useState(null);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const [puzzleBoard, setPuzzleBoard] = useState(solvedPuzzle);
  const [puzzleMoves, setPuzzleMoves] = useState(0);
  const [puzzleStarted, setPuzzleStarted] = useState(false);
  const [puzzleComplete, setPuzzleComplete] = useState(false);
  const [playerName, setPlayerName] = useState("PLAYER");
  const [leaderboard, setLeaderboard] = useState(readLeaderboard);
  const logoClicks = useRef(0);
  const journalTabRefs = useRef({});
  const lightboxRef = useRef(lightbox);
  const lightboxDialogRef = useRef(null);
  const gameDialogRef = useRef(null);
  const modalOpen = Boolean(lightbox) || gameOpen;

  lightboxRef.current = lightbox;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 760px)");
    const updateLayout = () => setIsCompact(mediaQuery.matches);
    mediaQuery.addEventListener("change", updateLayout);
    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  useEffect(() => {
    let active = true;

    fetch("/assets/photos/manifest.json")
      .then((response) => {
        if (!response.ok) throw new Error("Could not load photo manifest");
        return response.json();
      })
      .then((manifest) => {
        if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
          throw new Error("Photo manifest must be an object");
        }
        for (const [day, files] of Object.entries(manifest)) {
          if (!/^day\d+$/.test(day) || !Array.isArray(files)
            || files.some((filename) => typeof filename !== "string"
              || !filename || filename.includes("/") || filename.includes("\\"))) {
            throw new Error(`Invalid photo list for ${day}`);
          }
        }
        const uniqueManifest = Object.fromEntries(
          Object.entries(manifest).map(([day, files]) => [day, [...new Set(files)]]),
        );
        if (active) {
          setPictures(uniqueManifest);
          setPhotoStatus("ready");
        }
      })
      .catch((error) => {
        console.error("Could not load photo manifest", error);
        if (active) setPhotoStatus("error");
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    const dialog = lightbox ? lightboxDialogRef.current : gameDialogRef.current;
    const focusable = dialog?.querySelectorAll(
      'button:not(:disabled), input:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
    );
    focusable?.[0]?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setLightbox(null);
        setGameOpen(false);
        setLightboxZoomed(false);
      }
      if (lightboxRef.current && event.key === "ArrowLeft") moveLightbox(-1);
      if (lightboxRef.current && event.key === "ArrowRight") moveLightbox(1);
      if (event.key === "Tab" && dialog) {
        const dialogControls = dialog.querySelectorAll(
          'button:not(:disabled), input:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
        );
        const firstControl = dialogControls[0];
        const lastControl = dialogControls[dialogControls.length - 1];
        if (event.shiftKey && document.activeElement === firstControl) {
          event.preventDefault();
          lastControl?.focus();
        } else if (!event.shiftKey && document.activeElement === lastControl) {
          event.preventDefault();
          firstControl?.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [modalOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem("cebu-puzzle-leaderboard", JSON.stringify(leaderboard));
    } catch (error) {
      console.error("Could not save puzzle leaderboard", error);
    }
  }, [leaderboard]);

  function moveLightbox(direction) {
    setLightboxZoomed(false);
    setLightbox((current) => {
      if (!current) return current;
      const nextIndex = (current.index + direction + current.files.length) % current.files.length;
      return { ...current, index: nextIndex };
    });
  }

  function openLightbox(files, index, directory = "photos") {
    setLightboxZoomed(false);
    setLightbox({ files, index, directory });
  }

  function handleJournalTabKeyDown(event, index) {
    let nextIndex;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % journalDays.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + journalDays.length) % journalDays.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = journalDays.length - 1;
    else return;

    event.preventDefault();
    const nextDay = journalDays[nextIndex][0];
    setActiveDay(nextDay);
    journalTabRefs.current[nextDay]?.focus();
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  function toggleSidebar() {
    if (isCompact) setMenuOpen((open) => !open);
    else setSidebarCollapsed((collapsed) => !collapsed);
  }

  function handleBrandClick(event) {
    logoClicks.current += 1;
    if (logoClicks.current >= 5) {
      event.preventDefault();
      logoClicks.current = 0;
      setPuzzleBoard(solvedPuzzle);
      setPuzzleMoves(0);
      setPuzzleStarted(false);
      setPuzzleComplete(false);
      setGameOpen(true);
    }
  }

  function startPuzzle() {
    setPuzzleBoard(createPuzzleBoard());
    setPuzzleMoves(0);
    setPuzzleComplete(false);
    setPuzzleStarted(true);
  }

  function movePuzzleTile(index) {
    if (!puzzleStarted || puzzleComplete) return;
    const empty = puzzleBoard.indexOf(0);
    const row = Math.floor(index / 3);
    const column = index % 3;
    const emptyRow = Math.floor(empty / 3);
    const emptyColumn = empty % 3;
    if (Math.abs(row - emptyRow) + Math.abs(column - emptyColumn) !== 1) return;

    const nextBoard = [...puzzleBoard];
    [nextBoard[index], nextBoard[empty]] = [nextBoard[empty], nextBoard[index]];
    const nextMoves = puzzleMoves + 1;
    setPuzzleBoard(nextBoard);
    setPuzzleMoves(nextMoves);

    if (nextBoard.every((tile, position) => tile === solvedPuzzle[position])) {
      setPuzzleComplete(true);
      const score = Math.max(0, 1000 - nextMoves * 10);
      const result = {
        name: playerName.trim().slice(0, 12) || "PLAYER",
        score,
        moves: nextMoves,
      };
      setLeaderboard((current) => [...current, result]
        .sort((a, b) => b.score - a.score || a.moves - b.moves)
        .slice(0, 5));
    }
  }

  const marqueeItems = ["Mario Soft", "Cube Works", "Rivan", "Mata Mata", "Sansan", "Pagasa Visayas Planetarium"];
  const skills = [
    { name: "Networking", detail: "OSPFv2, EIGRP, VLANs, routing, switching, subnetting" },
    { name: "Programming", detail: "Python, Java, C++, scripting, OOP, automation" },
    { name: "Systems & Tools", detail: "Linux, Windows, Git, GitHub, Docker, databases, CLI" },
    { name: "Virtualization", detail: "Cisco IOS, EVE-NG, network simulation, troubleshooting" },
  ];
  const projects = [
    ["01", "Enterprise Network Topology", "Designed and configured a multi-router OSPFv2 and EVE-NG topology with dynamic routing, VLSM, and access control lists."],
    ["02", "Network Automation Scripting", "Built Python scripts with Netmiko and Paramiko to automate Cisco router configuration and backup tasks."],
    ["03", "Packet Analyzer Application", "Developed a cross-platform network utility for packet analysis and socket-based data transmission."],
    ["04", "Database-Driven Client Portal", "Created a Python and SQL-backed system for structured network inventory, metrics, and device logs."],
  ];
  return (
    <div className={`portfolio-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="portal-topbar">
        <a
          className="topbar-brand"
          href="#top"
          aria-label="Joshua Himaya portfolio home"
          onClick={(event) => {
            closeMenu();
            handleBrandClick(event);
          }}
        >
          <span className="topbar-monogram">JH</span>
          <span>JOSHUA HIMAYA</span>
        </a>
        <button
          className="menu-button"
          type="button"
          aria-label="Toggle sidebar navigation"
          aria-expanded={isCompact ? menuOpen : !sidebarCollapsed}
          aria-controls="portfolio-sidebar"
          onClick={toggleSidebar}
        >
          <span></span><span></span><span></span>
        </button>
        <p className="topbar-context">PERSONAL PORTFOLIO <span>/</span> 2026</p>
        <a className="topbar-action" href="#contact" onClick={closeMenu}>
          Contact <span aria-hidden="true">↗</span>
        </a>
        <a className="topbar-avatar" href="#about" aria-label="View curriculum vitae" onClick={closeMenu}>JH</a>
      </header>

      <div className="portal-layout">
        <aside
          className={`sidebar ${menuOpen ? "open" : ""}`}
          id="portfolio-sidebar"
          aria-label="Portfolio sidebar"
        >
          <div className="sidebar-profile">
            <div className="profile-avatar" aria-hidden="true">JH</div>
            <strong>Joshua L. Himaya</strong>
            <span>BSIT · 2026</span>
          </div>
          <p className="sidebar-section-label">Portfolio</p>
          <nav className="sidebar-nav" aria-label="Portfolio sections">
            {sidebarItems.map((item) => (
              <a className="sidebar-link" href={item.href} key={item.href} onClick={closeMenu}>
                <span className="sidebar-icon"><SidebarIcon name={item.icon} /></span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
          <div className="sidebar-footer">
            <span>Davao City, Philippines</span>
            <span>© 2026 Joshua</span>
          </div>
        </aside>
        {menuOpen && (
          <button
            className="sidebar-backdrop"
            type="button"
            aria-label="Close sidebar navigation"
            onClick={closeMenu}
          />
        )}

        <div className="portal-content">
          <section className="page-banner" id="top" aria-labelledby="page-title">
            <div className="page-banner-copy">
              <p>HOME <span>/</span> PORTFOLIO</p>
              <h1 id="page-title">Joshua L. Himaya</h1>
              <span>Network Engineer &amp; Software Developer</span>
            </div>
          </section>

          <main className="page-main" id="main-content">
        <section className="hero container" id="home">
          <div className="hero-copy">
            <p className="eyebrow reveal">Portfolio overview</p>
            <h2 className="reveal">Cebu tour<br /><span>adventure.</span></h2>
            <p className="hero-summary reveal">
              A memorable Cebu tour connecting us with innovative technology companies, real-world workplaces, and the people shaping the digital industry.
            </p>
            <a className="text-link reveal" href="#about">View my CV <span>↓</span></a>
          </div>
          <aside className="hero-highlight">
            <span className="highlight-kicker">Featured journal</span>
            <strong>Three days in Cebu</strong>
            <span>November 25 - 27</span>
            <a href="#journal">Explore the gallery <span aria-hidden="true">↗</span></a>
          </aside>
        </section>

        <section className="marquee" aria-label="Visited companies">
          <div className="marquee-track">
            {[...marqueeItems, ...marqueeItems].map((item, index) => (
              <span key={`${item}-${index}`} aria-hidden={index >= marqueeItems.length}>
                {item}
              </span>
            ))}
          </div>
        </section>

        <section className="skills-section container" id="skills">
          <div className="section-heading">
            <p className="eyebrow">Core skills</p>
            <p className="section-count">Professional capabilities</p>
          </div>
          <div className="skills-grid">
            {skills.map((skill, index) => (
              <article className="skill-card" key={skill.name}>
                <span className="skill-number">0{index + 1}</span>
                <h2>{skill.name}</h2>
                <p>{skill.detail}</p>
              </article>
            ))}
          </div>
          <div className="project-heading">
            <p className="eyebrow">Key projects</p>
          </div>
          <div className="project-list">
            {projects.map(([number, name, description]) => (
              <article className="project-row" key={name}>
                <span>{number}</span>
                <h3>{name}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="photo-journal" id="journal">
          <div className="container">
            <div className="section-heading journal-heading">
              <p className="eyebrow">Cebu Gallery</p>
              <p className="section-count">Three-day story</p>
            </div>
            <div className="journal-layout">
              <aside className="journal-sidebar">
                <p className="journal-sidebar-label">Journal days</p>
                <div className="day-tabs" role="tablist" aria-label="Photo journal days">
                  {journalDays.map(([day, label, date], index) => (
                    <button
                      key={day}
                      id={`journal-tab-${day}`}
                      className={`day-tab ${activeDay === day ? "active" : ""}`}
                      type="button"
                      role="tab"
                      tabIndex={activeDay === day ? 0 : -1}
                      aria-controls="journal-day-panel"
                      aria-selected={activeDay === day}
                      ref={(element) => { journalTabRefs.current[day] = element; }}
                      onKeyDown={(event) => handleJournalTabKeyDown(event, index)}
                      onClick={() => setActiveDay(day)}
                    >
                      <span className="day-tab-index">0{index + 1}</span>
                      <span className="day-tab-copy">
                        <strong>{label}</strong>
                        <small>{date}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </aside>
              <div
                className="day-panel active"
                id="journal-day-panel"
                role="tabpanel"
                aria-labelledby={`journal-tab-${activeDay}`}
                tabIndex={0}
              >
                {photoStatus === "loading" && (
                  <p className="journal-status" role="status">Loading journal photos…</p>
                )}
                {photoStatus === "error" && (
                  <p className="journal-status" role="alert">
                    The journal photos could not be loaded. Please refresh the page to try again.
                  </p>
                )}
                {photoStatus === "ready" && (pictures[activeDay] || []).length === 0 && (
                  <p className="journal-status">No photos are available for this day yet.</p>
                )}
                {photoStatus === "ready" && (
                  <div className="media-panel picture-panel active">
                    {(pictures[activeDay] || []).map((filename, index) => (
                      <figure className="picture-card" key={filename}>
                        <button
                          className="picture-trigger"
                          type="button"
                          aria-label={`View day ${activeDay.replace("day", "")}, picture ${index + 1}`}
                          onClick={() => openLightbox(pictures[activeDay], index)}
                        >
                          <img
                            src={`/assets/photos/${filename}`}
                            alt={`Day ${activeDay.replace("day", "")}, picture ${index + 1}`}
                            loading="lazy"
                          />
                        </button>
                        <figcaption>picture {index + 1}</figcaption>
                      </figure>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="about" id="about">
          <div className="container about-grid">
            <aside className="cv-aside">
              <p className="eyebrow">Curriculum Vitae</p>
              <h2>JOSHUA<br />L. HIMAYA</h2>
              <button className="cv-print" type="button" onClick={() => window.print()}>
                Print / Save PDF <span>↗</span>
              </button>
            </aside>
            <div className="cv-main">
              <section className="cv-section">
                <h3>Professional summary</h3>
                <p>IT graduate interested in software development and networking. Familiar with Python, Java, and C++.</p>
              </section>
              <section className="cv-section">
                <h3>Education</h3>
                <div className="cv-entry">
                  <strong>Bachelor of Science in Information Technology (BSIT)</strong>
                  <span>University of Southeastern Philippines, Davao City</span>
                  <span>Expected graduation: 2026</span>
                  <p>Focus: Enterprise Networking, Advanced Routing, Object-Oriented Programming, Systems Architecture</p>
                </div>
              </section>
              <section className="cv-section cv-contact-row">
                <div>
                  <h3>Location</h3>
                  <p>Davao City, Philippines</p>
                </div>
                <div>
                  <h3>Email</h3>
                  <p>joshua.himaya@hcdc.edu.ph</p>
                </div>
              </section>
            </div>
          </div>
        </section>

        <section className="contact" id="contact">
          <div className="container">
            <p className="eyebrow">Contact</p>
            <div className="contact-links">
              <a className="contact-link" href="tel:09951841181"><span>09951841181</span><span className="contact-arrow">↗</span></a>
              <a className="contact-link" href="mailto:joshua.himaya@hcdc.edu.ph"><span>joshua.himaya@hcdc.edu.ph</span><span className="contact-arrow">↗</span></a>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-grid">
          <p>© 2026 Joshua</p>
          <div className="socials">
            <a href="tel:09951841181" aria-label="Call Joshua">09951841181</a>
            <a href="mailto:joshuahimaya399@gmail.com" aria-label="Email Joshua">Email</a>
          </div>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
        </div>
      </div>

      {lightbox && (
        <div className="lightbox" ref={lightboxDialogRef} role="dialog" aria-modal="true" aria-label="Picture viewer" onClick={(event) => {
          if (event.target === event.currentTarget) setLightbox(null);
        }}>
          <button className="lightbox-close" type="button" aria-label="Close picture viewer" onClick={() => setLightbox(null)}>×</button>
          <button className="lightbox-arrow lightbox-prev" type="button" aria-label="Previous picture" onClick={() => moveLightbox(-1)}>‹</button>
          <div className="lightbox-stage">
            <button
              className="lightbox-image-button"
              type="button"
              aria-label={lightboxZoomed ? "Zoom out of picture" : "Zoom in on picture"}
              onClick={() => setLightboxZoomed((zoomed) => !zoomed)}
            >
              <img
                className={lightboxZoomed ? "zoomed" : ""}
                src={`/assets/${lightbox.directory ? `${lightbox.directory}/` : ""}${lightbox.files[lightbox.index]}`}
                alt={`Picture ${lightbox.index + 1}`}
              />
            </button>
          </div>
          <button className="lightbox-arrow lightbox-next" type="button" aria-label="Next picture" onClick={() => moveLightbox(1)}>›</button>
          <p className="lightbox-count">{lightbox.index + 1} / {lightbox.files.length}</p>
        </div>
      )}

      {gameOpen && (
        <div
          className="secret-game-overlay"
          ref={gameDialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="secret-game-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setGameOpen(false);
            }
          }}
        >
          <section className="secret-game">
            <button
              className="secret-game-close"
              type="button"
              aria-label="Close game"
              onClick={() => setGameOpen(false)}
            >×</button>
            <p className="eyebrow">Secret area / 001</p>
            <h2 id="secret-game-title">Cebu Pixel Puzzle</h2>
            <p className="secret-game-intro">Slide the numbered tiles into order. Move a tile beside the empty space to shift it.</p>
            <div className="puzzle-layout">
              <div className="puzzle-play">
                <div className="puzzle-stats" aria-live="polite">
                  <span>Moves <strong>{puzzleMoves}</strong></span>
                  <span>Score <strong>{Math.max(0, 1000 - puzzleMoves * 10)}</strong></span>
                </div>
                <div className="puzzle-board" role="group" aria-label="Sliding number puzzle">
                  {puzzleBoard.map((tile, index) => (
                    <button
                      className={`puzzle-tile ${tile === 0 ? "puzzle-empty" : ""}`}
                      key={index}
                      type="button"
                      disabled={!puzzleStarted || puzzleComplete || tile === 0}
                      aria-label={tile === 0 ? "Empty space" : `Move tile ${tile}`}
                      onClick={() => movePuzzleTile(index)}
                    >
                      {tile === 0 ? "" : tile}
                    </button>
                  ))}
                </div>
                <label className="player-name-label" htmlFor="puzzle-player-name">Player name</label>
                <input
                  className="player-name-input"
                  id="puzzle-player-name"
                  maxLength="12"
                  value={playerName}
                  onChange={(event) => setPlayerName(event.target.value.toUpperCase())}
                />
                <button className="game-start-button" type="button" onClick={startPuzzle}>
                  {puzzleComplete ? "Play again" : puzzleStarted ? "Restart puzzle" : "Start puzzle"}
                  <span>↗</span>
                </button>
                {puzzleComplete && <p className="game-result">Puzzle solved! Score: {Math.max(0, 1000 - puzzleMoves * 10)}</p>}
              </div>
              <aside className="puzzle-leaderboard" aria-label="Puzzle leaderboard">
                <h3>Leaderboard <span>TOP 5</span></h3>
                {leaderboard.length ? (
                  <ol>
                    {leaderboard.map((entry, index) => (
                      <li key={`${entry.name}-${entry.score}-${entry.moves}-${index}`}>
                        <span className="leader-rank">0{index + 1}</span>
                        <span className="leader-name">{entry.name}</span>
                        <span className="leader-score">{entry.score}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="leaderboard-empty">No scores yet.<br />Be the first to solve it!</p>
                )}
                <p className="leaderboard-note">Scores are saved on this device.</p>
              </aside>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

