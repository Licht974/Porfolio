import { useEffect, useRef, useState } from "react";

const solvedPuzzle = [1, 2, 3, 4, 5, 6, 7, 8, 0];
const journalSections = [
  { id: "day1", label: "picture 1", date: "Nov 25", marker: "01" },
  { id: "day2", label: "picture 2", date: "Nov 26", marker: "02" },
  { id: "day3", label: "picture 3", date: "Nov 27", marker: "03" },
  { id: "fieldNotes", label: "Field Notes", date: "Internship", marker: "N", isNotes: true },
];
const fieldNoteNames = [
  "Mario Soft",
  "Cube Works",
  "Rivan",
  "Mata Mata",
  "Sansan",
  "Pagasa Visayas Planetarium",
];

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
  const [activeDay, setActiveDay] = useState("day1");
  const [pictures, setPictures] = useState({});
  const [lightbox, setLightbox] = useState(null);
  const [gameOpen, setGameOpen] = useState(false);
  const [puzzleBoard, setPuzzleBoard] = useState(solvedPuzzle);
  const [puzzleMoves, setPuzzleMoves] = useState(0);
  const [puzzleStarted, setPuzzleStarted] = useState(false);
  const [puzzleComplete, setPuzzleComplete] = useState(false);
  const [playerName, setPlayerName] = useState("PLAYER");
  const [leaderboard, setLeaderboard] = useState(readLeaderboard);
  const logoClicks = useRef(0);

  useEffect(() => {
    fetch("/assets/photos/manifest.json")
      .then((response) => {
        if (!response.ok) throw new Error("Could not load photo manifest");
        return response.json();
      })
      .then((manifest) => {
        const uniqueManifest = Object.fromEntries(
          Object.entries(manifest).map(([day, files]) => [day, [...new Set(files)]]),
        );
        setPictures(uniqueManifest);
      })
      .catch((error) => console.error(error));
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
    if (!lightbox && !gameOpen) return undefined;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setLightbox(null);
        setGameOpen(false);
      }
      if (lightbox && event.key === "ArrowLeft") moveLightbox(-1);
      if (lightbox && event.key === "ArrowRight") moveLightbox(1);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightbox, gameOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem("cebu-puzzle-leaderboard", JSON.stringify(leaderboard));
    } catch (error) {
      console.error("Could not save puzzle leaderboard", error);
    }
  }, [leaderboard]);

  function moveLightbox(direction) {
    setLightbox((current) => {
      if (!current) return current;
      const nextIndex = (current.index + direction + current.files.length) % current.files.length;
      return {
        ...current,
        index: nextIndex,
        title: current.title ? fieldNoteNames[nextIndex] || current.title : "",
      };
    });
  }

  function openLightbox(files, index, directory = "photos", title = "") {
    setLightbox({ files, index, directory, title });
  }

  function closeMenu() {
    setMenuOpen(false);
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
    <>
      <header className="nav-wrap">
        <nav className="nav container" aria-label="Main navigation">
          <a className="brand" href="#top" aria-label="Back to top" onClick={(event) => {
            closeMenu();
            handleBrandClick(event);
          }}>JOSHUA HIMAYA</a>
          <button
            className="menu-button"
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            aria-controls="nav-links"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span></span><span></span><span className="sr-only">Toggle navigation</span>
          </button>
          <div className={`nav-links ${menuOpen ? "open" : ""}`} id="nav-links">
            <a href="#home" onClick={closeMenu}>Home</a>
            <a href="#skills" onClick={closeMenu}>Skills</a>
            <a href="#journal" onClick={closeMenu}>Cebu Gallery</a>
            <a href="#about" onClick={closeMenu}>About</a>
            <a href="#contact" onClick={closeMenu}>Contact</a>
          </div>
        </nav>
      </header>

      <main id="top">
        <section className="hero container" id="home">
          <div className="hero-copy">
            <p className="eyebrow reveal">Network Engineer &amp; Software Developer</p>
            <h1 className="reveal">Cebu tour<br /><span>adventure.</span></h1>
            <p className="hero-summary reveal">
              A memorable Cebu tour connecting us with innovative technology companies, real-world workplaces, and the people shaping the digital industry.
            </p>
            <a className="text-link reveal" href="#about">View my CV <span>↓</span></a>
          </div>
          <div className="hero-art reveal" aria-label="Cebu tour experience">
            <div className="art-frame">
              <img src="/assets/hero.jpg" alt="Cebu tour and IT study tour experience" />
              <p>DAVAO CITY, PHILIPPINES<br />PORTFOLIO / 2026</p>
            </div>
          </div>
        </section>

        <section className="marquee" aria-label="Visited companies">
          <div className="marquee-track">
            {[...marqueeItems, ...marqueeItems].map((item, index) => (
              <span key={`${item}-${index}`}>{item}</span>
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
              <p className="section-count">3 days + field notes</p>
            </div>
            <div className="journal-layout">
              <aside className="journal-sidebar">
                <p className="journal-sidebar-label">Journal sections</p>
                <div className="day-tabs" role="tablist" aria-label="Photo journal sections">
                  {journalSections.map(({ id: day, label, date, marker, isNotes }) => (
                    <button
                      key={day}
                      id={`journal-tab-${day}`}
                      className={`day-tab ${activeDay === day ? "active" : ""} ${isNotes ? "notes-tab" : ""}`}
                      type="button"
                      role="tab"
                      aria-controls="journal-day-panel"
                      aria-selected={activeDay === day}
                      onClick={() => setActiveDay(day)}
                    >
                      <span className="day-tab-index">{marker}</span>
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
                <div className="media-panel picture-panel active">
                  {(pictures[activeDay] || []).map((filename, index) => (
                    <figure className="picture-card" key={filename}>
                      <img
                        src={`/assets/photos/${filename}`}
                        alt={activeDay === "fieldNotes" ? fieldNoteNames[index] : `Day ${activeDay.replace("day", "")} picture ${index + 1}`}
                        loading="lazy"
                        onClick={() => openLightbox(
                          pictures[activeDay],
                          index,
                          "photos",
                          activeDay === "fieldNotes" ? fieldNoteNames[index] : "",
                        )}
                      />
                      <figcaption>{activeDay === "fieldNotes" ? fieldNoteNames[index] : `picture ${index + 1}`}</figcaption>
                    </figure>
                  ))}
                </div>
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

      {lightbox && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Picture viewer" onClick={(event) => {
          if (event.target === event.currentTarget) setLightbox(null);
        }}>
          <button className="lightbox-close" type="button" aria-label="Close picture viewer" onClick={() => setLightbox(null)}>×</button>
          <button className="lightbox-arrow lightbox-prev" type="button" aria-label="Previous picture" onClick={() => moveLightbox(-1)}>‹</button>
          <div className="lightbox-stage">
            <img
              src={`/assets/${lightbox.directory ? `${lightbox.directory}/` : ""}${lightbox.files[lightbox.index]}`}
              alt={lightbox.title || `Picture ${lightbox.index + 1}`}
              onClick={(event) => event.currentTarget.classList.toggle("zoomed")}
            />
          </div>
          <button className="lightbox-arrow lightbox-next" type="button" aria-label="Next picture" onClick={() => moveLightbox(1)}>›</button>
          <p className="lightbox-count">
            {lightbox.title ? `${lightbox.title} - ` : ""}{lightbox.index + 1} / {lightbox.files.length}
          </p>
        </div>
      )}

      {gameOpen && (
        <div
          className="secret-game-overlay"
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
    </>
  );
}

