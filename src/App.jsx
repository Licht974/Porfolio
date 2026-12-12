import { useEffect, useState } from "react";

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDay, setActiveDay] = useState("day1");
  const [pictures, setPictures] = useState({});
  const [lightbox, setLightbox] = useState(null);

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
    if (!lightbox) return undefined;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setLightbox(null);
      if (event.key === "ArrowLeft") moveLightbox(-1);
      if (event.key === "ArrowRight") moveLightbox(1);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightbox]);

  function moveLightbox(direction) {
    setLightbox((current) => {
      if (!current) return current;
      const nextIndex = (current.index + direction + current.files.length) % current.files.length;
      return { ...current, index: nextIndex };
    });
  }

  function openLightbox(files, index, directory = "photos") {
    setLightbox({ files, index, directory });
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  const marqueeItems = ["Mario Soft", "Cube Works", "Rivan", "Mata Mata", "Sansan", "Pagasa Visayas Planetarium"];

  return (
    <>
      <header className="nav-wrap">
        <nav className="nav container" aria-label="Main navigation">
          <a className="brand" href="#top" aria-label="Back to top" onClick={closeMenu}>JOSHUA HIMAYA</a>
          <button
            className="menu-button"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="nav-links"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span></span><span></span><span className="sr-only">Toggle menu</span>
          </button>
          <div className={`nav-links ${menuOpen ? "open" : ""}`} id="nav-links">
            <a href="#work" onClick={closeMenu}>Work</a>
            <a href="#journal" onClick={closeMenu}>Journal</a>
            <a href="#about" onClick={closeMenu}>About</a>
            <a href="#contact" onClick={closeMenu}>Contact</a>
          </div>
        </nav>
      </header>

      <main id="top">
        <section className="hero container">
          <div className="hero-copy">
            <p className="eyebrow reveal">Portfolio / 2026</p>
            <h1 className="reveal">Cebu tour<br /><span>adventure.</span></h1>
            <p className="hero-summary reveal">
              Explore IT-related companies, innovative technologies, and real workplace experiences that prepare us for the digital industry.
            </p>
          </div>
          <div className="hero-art reveal" aria-label="Abstract monochrome composition">
            <div className="art-frame">
              <img src="/assets/hero.jpg" alt="Cebu tour and IT study tour experience" />
              <p>CEBU TOUR<br />IT INDUSTRIAL VISIT</p>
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

        <section className="work container" id="work">
          <div className="section-heading">
            <p className="eyebrow">Selected work</p>
            <p className="section-count">01 - 04</p>
          </div>
          <div className="project-grid">
            <ProjectWide
              index="picture 1"
              name="Certificate of Completion"
              description="Educational tour / Certificate"
              year="2026"
              onImageClick={() => openLightbox(["certificate.png"], 0, "")}
            />
            <ProjectPhoto
              index="picture 2"
              src="/assets/joshua-portrait.webp"
              alt="Team C faculty teacher"
              name="Team C Faculty Teacher"
              description="Cebu IT Tour / Faculty"
              year="2026"
              imageClass="image-portrait"
              onImageClick={() => openLightbox(["joshua-portrait.webp"], 0, "")}
            />
            <ProjectPhoto
              index="picture 3"
              src="/assets/joshua-tour.jpg"
              alt="Team C faculty teacher at the Cebu IT tour"
              name="Team C Faculty Teacher"
              description="Cebu IT Tour / Faculty"
              year="2026"
              imageClass="image-tour"
              onImageClick={() => openLightbox(["joshua-tour.jpg"], 0, "")}
            />
            <article className="project project-wide">
              <button
                className="project-image-trigger"
                type="button"
                aria-label="View Team C and Team D tour photo"
                onClick={() => openLightbox(["team-c.jpg"], 0, "")}
              >
                <div className="project-image image-forma">
                  <span className="project-index">04</span>
                </div>
              </button>
              <ProjectMeta name="TEAM C &amp; TEAM D" description="Cebu IT tour" year="2026" />
            </article>
          </div>
        </section>

        <section className="photo-journal" id="journal">
          <div className="container">
            <div className="section-heading journal-heading">
              <p className="eyebrow">Photo journal</p>
              <p className="section-count">Three-day story</p>
            </div>
            <div className="day-tabs" role="tablist" aria-label="Photo journal days">
              {[
                ["day1", "picture 1", "Nov 25"],
                ["day2", "picture 2", "Nov 26"],
                ["day3", "picture 3", "Nov 27"],
              ].map(([day, label, date]) => (
                <button
                  key={day}
                  className={`day-tab ${activeDay === day ? "active" : ""}`}
                  type="button"
                  role="tab"
                  aria-selected={activeDay === day}
                  onClick={() => setActiveDay(day)}
                >
                  {label} <span>{date}</span>
                </button>
              ))}
            </div>
            <div className="day-panel active" role="tabpanel">
              <div className="media-panel picture-panel active">
                {(pictures[activeDay] || []).map((filename, index) => (
                  <figure className="picture-card" key={filename}>
                    <img
                      src={`/assets/photos/${filename}`}
                      alt={`Day ${activeDay.replace("day", "")} picture ${index + 1}`}
                      loading="lazy"
                      onClick={() => openLightbox(pictures[activeDay], index)}
                    />
                    <figcaption>picture {index + 1}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="about" id="about">
          <div className="container about-grid">
            <p className="eyebrow">About the tour</p>
            <div className="about-copy">
              <h2>We explored technology, industry, and innovation through real-world experiences.</h2>
              <div className="about-details">
                <p>Our Cebu IT tour connected students with leading technology companies and professionals. We gained practical insight into software development, digital operations, and the people behind today's technology.</p>
                <div className="stats">
                  <div><strong>3</strong><span>Days of experience</span></div>
                  <div><strong>5</strong><span>Companies visited</span></div>
                </div>
              </div>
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
              alt={`Picture ${lightbox.index + 1}`}
              onClick={(event) => event.currentTarget.classList.toggle("zoomed")}
            />
          </div>
          <button className="lightbox-arrow lightbox-next" type="button" aria-label="Next picture" onClick={() => moveLightbox(1)}>›</button>
          <p className="lightbox-count">{lightbox.index + 1} / {lightbox.files.length}</p>
        </div>
      )}
    </>
  );
}

function ProjectMeta({ name, description, year }) {
  return (
    <div className="project-meta">
      <h2>{name}</h2>
      <p>{description}</p>
      <span>{year}</span>
    </div>
  );
}

function ProjectWide({ index, name, description, year, onImageClick }) {
  return (
    <article className="project project-wide">
      <button className="project-image-trigger" type="button" aria-label={`Zoom in on ${name}`} onClick={onImageClick}>
        <div className="project-image image-certificate">
          <span className="project-index">{index}</span>
          <img src="/assets/certificate.png" alt="Joshua L. Himaya Certificate of Completion" />
        </div>
      </button>
      <ProjectMeta name={name} description={description} year={year} />
    </article>
  );
}

function ProjectPhoto({ index, src, alt, name, description, year, imageClass, onImageClick }) {
  return (
    <article className="project">
      <button className="project-image-trigger" type="button" aria-label={`Zoom in on ${name}`} onClick={onImageClick}>
        <div className={`project-image ${imageClass}`}>
          <span className="project-index">{index}</span>
          <img src={src} alt={alt} />
        </div>
      </button>
      <ProjectMeta name={name} description={description} year={year} />
    </article>
  );
}
