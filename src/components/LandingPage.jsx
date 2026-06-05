import React, { useState, useEffect } from 'react';
import { Shield, Radio, Activity, Cpu, ArrowDown, LogIn, BookOpen, Menu, X } from 'lucide-react';

// Custom Typewriter Effect Phrases
const phrasesId = [
  "Pemantauan Real-time Data",
  "Prediksi Kualitas Air",
  "Jadwal Otomatis Model Harian",
  "Insight Tindakan Smart Fisheries"
];

const phrasesEn = [
  "Real-time Data Monitoring",
  "Water Quality Forecasts",
  "Daily Automated Model Scheduler",
  "Smart Fisheries Actionable Insights"
];

export default function LandingPage({ onOpenLogin, language, setLanguage }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Hardware concurrency check & user agent audit for low-end devices
  const isLowEnd = typeof navigator !== 'undefined' && (
    navigator.hardwareConcurrency <= 4 ||
    (/Android|iPhone|iPad/i.test(navigator.userAgent) && window.innerWidth < 768)
  );

  const phrases = language === 'id' ? phrasesId : phrasesEn;

  const [currentPhraseIdx, setCurrentPhraseIdx] = useState(0);
  const [displayText, setDisplayText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [typingSpeed, setTypingSpeed] = useState(100);

  // Reset typewriter when language toggles to prevent out of bounds and mismatch bugs
  useEffect(() => {
    setDisplayText('');
    setIsDeleting(false);
    setCurrentPhraseIdx(0);
  }, [language]);

  useEffect(() => {
    if (phrases.length === 0) return;
    const activePhrase = phrases[currentPhraseIdx] || '';
    let timer;

    if (isDeleting) {
      setTypingSpeed(40);
      timer = setTimeout(() => {
        setDisplayText(activePhrase.substring(0, displayText.length - 1));
      }, typingSpeed);
    } else {
      setTypingSpeed(90);
      timer = setTimeout(() => {
        setDisplayText(activePhrase.substring(0, displayText.length + 1));
      }, typingSpeed);
    }

    if (!isDeleting && displayText === activePhrase) {
      timer = setTimeout(() => setIsDeleting(true), 2000);
    } else if (isDeleting && displayText === '') {
      setIsDeleting(false);
      setCurrentPhraseIdx((prev) => (prev + 1) % phrases.length);
    }

    return () => clearTimeout(timer);
  }, [displayText, isDeleting, currentPhraseIdx, phrases, typingSpeed]);

  const slides = [
    '/images/lab_member/1.webp',
    '/images/lab_member/2.webp',
    '/images/lab_member/3.webp',
    '/images/lab_member/4.webp',
    '/images/lab_member/5.webp',
    '/images/lab_member/6.webp',
    '/images/lab_member/7.webp',
    '/images/lab_member/9.webp',
    // '/images/lab_member/10.webp',
    '/images/lab_member/11.webp',
    '/images/lab_member/12.webp',
    // '/images/lab_member/13.webp',
    '/images/lab_member/14.webp',
    '/images/lab_member/15.webp',
    // '/images/lab_member/16.webp',
    // '/images/lab_member/17.webp'
  ];

  const [activeSlide, setActiveSlide] = useState(0);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = (e) => {
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    setTouchStart(clientX);
    setTouchEnd(clientX); // Initialize touchEnd to avoid click-trigger bug
    setIsDragging(true);
  };

  const handleDragMove = (e) => {
    if (!isDragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    setTouchEnd(clientX);
  };

  const handleDragEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);
    const diff = touchStart - touchEnd;
    const threshold = 50; // swipe threshold in pixels
    if (diff > threshold) {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    } else if (diff < -threshold) {
      setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length);
    }
  };

  useEffect(() => {
    const slideTimer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 3500);

    return () => clearInterval(slideTimer);
  }, [slides.length]);

  // Particle flow canvas effect
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let animationFrameId;

    const resizeCanvas = () => {
      if (canvas && canvas.parentElement) {
        canvas.width = canvas.parentElement.offsetWidth;
        canvas.height = canvas.parentElement.offsetHeight;
      }
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    class Particle {
      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.vx = Math.random() * 0.8 + 0.2;
        this.wobbleSpeed = Math.random() * 0.02 + 0.005;
        this.wobbleAmp = Math.random() * 0.5 + 0.2;
        this.wobblePhase = Math.random() * Math.PI * 2;
        this.radius = Math.random() * 2 + 1;
        this.color = Math.random() > 0.5 ? 'rgba(0, 242, 254, 0.4)' : 'rgba(0, 230, 118, 0.4)';
      }

      update() {
        this.x += this.vx;
        this.wobblePhase += this.wobbleSpeed;
        this.y += Math.sin(this.wobblePhase) * this.wobbleAmp;

        if (this.x > canvas.width) {
          this.x = 0;
          this.y = Math.random() * canvas.height;
        }
      }

      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
      }
    }

    const particleCount = Math.min(60, Math.floor(canvas.width / 25));
    const particles = Array.from({ length: particleCount }, () => new Particle());

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach(p => {
        p.update();
        p.draw();
      });

      ctx.strokeStyle = 'rgba(0, 242, 254, 0.08)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 100) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const scrollToAbout = () => {
    document.getElementById('about-us').scrollIntoView({ behavior: 'smooth' });
  };

  // Translation Dictionaries
  const t = {
    monitoringPortal: language === 'id' ? 'Portal Monitoring' : 'Monitoring Portal',
    smartProject: language === 'id' ? 'Proyek Smart Fisheries' : 'Smart Fisheries Project',
    heroTitle: language === 'id' ? (
      <>Riset Akuakultur Berbasis <br /><span style={{ color: 'var(--accent-cyan)' }}> Artificial Intelligence of Things</span></>
    ) : (
      <>Artificial Intelligence <br /><span style={{ color: 'var(--accent-cyan)' }}> of Things Based Aquaculture Research</span></>
    ),
    weProvide: language === 'id' ? 'Kami menyediakan ' : 'We provide ',
    enterDashboard: language === 'id' ? 'Masuk ke Dashboard' : 'Enter Dashboard',
    learnMore: language === 'id' ? 'Pelajari Selengkapnya' : 'Learn More',
    swipeDown: language === 'id' ? 'Gulir ke bawah untuk detail' : 'Swipe down for more details',
    sectionTitle: language === 'id' ? 'Modernisasi Manajemen Perikanan' : 'Modernizing Fisheries Management',
    sectionDesc: language === 'id'
      ? 'LivingLab Fisheries mengintegrasikan sensor fisik terdistribusi dengan algoritma kecerdasan buatan untuk menjaga stabilitas ekosistem kolam budidaya Anda secara optimal.'
      : 'LivingLab Fisheries integrates distributed physical sensors with artificial intelligence algorithms to optimally maintain the stability of your aquaculture pond ecosystem.',
    card1Title: language === 'id' ? 'Real-Time Data Sensor' : 'Real-Time Data Sensor',
    card1Desc: language === 'id'
      ? 'Sinkronisasi data langsung dari Spreadsheet sensor mengumpulkan parameter krusial seperti pH, suhu, dan TDS secara real-time tanpa penundaan.'
      : 'Direct data synchronization from the sensor spreadsheet collects crucial parameters such as pH, temperature, and TDS in real-time without delay.',
    card2Title: language === 'id' ? '3-Day Deep Predictive Model' : '3-Day Deep Predictive Model',
    card2Desc: language === 'id'
      ? 'Jaringan saraf tiruan mengevaluasi data deret waktu harian untuk memproyeksikan kondisi air 3 hari ke depan guna mendeteksi penurunan kualitas sebelum terjadi.'
      : 'Artificial neural networks evaluate daily time-series data to project water conditions 3 days ahead, detecting quality degradation before it occurs.',
    card3Title: language === 'id' ? 'Daily Scheduled Execution' : 'Daily Scheduled Execution',
    card3Desc: language === 'id'
      ? 'Scheduler otomatis bekerja sekali sehari di server latar belakang untuk memperbarui parameter model prediksi, memastikan keakuratan insight tetap segar.'
      : 'The automated scheduler runs once a day on the background server to update prediction model parameters, keeping insights fresh and accurate.',
    projectResearchTitle: language === 'id' ? 'Proyek Riset LivingLab Fisheries' : 'LivingLab Fisheries Research Project',
    projectDesc1: language === 'id'
      ? 'Proyek LivingLab Fisheries merupakan inisiatif riset kolaboratif yang menggabungkan kemajuan Internet of Things (IoT) dan Artificial Intelligence. Kami berfokus pada digitalisasi pemantauan tambak budidaya air tawar guna menekan tingkat mortalitas benih ikan akibat fluktuasi parameter air yang mendadak.'
      : 'The LivingLab Fisheries project is a collaborative research initiative combining advancements in the Internet of Things (IoT) and Artificial Intelligence. We focus on digitalizing freshwater aquaculture monitoring to reduce fish seed mortality rates caused by sudden fluctuations in water parameters.',
    projectDesc2: language === 'id'
      ? 'Melalui serangkaian sensor suhu, pH, dan TDS yang ditempatkan secara permanen pada Kolam Bioflok, data dikumpulkan secara berkala ke database spreadsheet. Model prediksi LSTM yang berjalan di belakang layar kemudian menganalisis anomali keasaman dan kepekatan padatan guna merekomendasikan tindakan preventif harian bagi pengelola kolam.'
      : 'Through a series of temperature, pH, and TDS sensors permanently deployed in Biofloc Pond, data is periodically collected into a spreadsheet database. The LSTM prediction model running behind the scenes then analyzes acidity and solids concentration anomalies to recommend daily preventive actions for pond managers.',
    footerText: language === 'id'
      ? `© ${new Date().getFullYear()} Proyek LivingLab Fisheries`
      : `© ${new Date().getFullYear()} LivingLab Fisheries Project`,
    developedBy: language === 'id'
      ? 'Dikembangkan oleh Peneliti dari Fakultas Teknik dan Kejuruan UNDIKSHA dan Kolaborator Dago Engineering'
      : 'Developed by Researchers from the Faculty of Engineering and Vocational Education UNDIKSHA and Dago Engineering Collaborator'
  };

  return (
    <div className="landing-container">
      {/* Background Orbs */}
      <div className="bg-orbs">
        <div className={`orb orb-1 ${isLowEnd ? 'orb-lite' : ''}`}></div>
        <div className={`orb orb-2 ${isLowEnd ? 'orb-lite' : ''}`}></div>
        <div className={`orb orb-3 ${isLowEnd ? 'orb-lite' : ''}`}></div>
      </div>

      {/* Navigation Header */}
      <header className="navbar">
        <div className="nav-logo" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <img src="/assets/logo/Logo Transparent.webp" alt="LivingLab Fisheries Logo" style={{ height: '32px', objectFit: 'contain' }} />
          <span>LivingLab Fisheries</span>
        </div>
        <div className={`nav-menu-wrap ${mobileMenuOpen ? 'active' : ''}`}>
          {/* Language Toggle Switch */}
          <div className="language-switch">
            <button
              className={`switch-option ${language === 'id' ? 'active' : ''}`}
              onClick={() => setLanguage('id')}
            >
              ID
            </button>
            <button
              className={`switch-option ${language === 'en' ? 'active' : ''}`}
              onClick={() => setLanguage('en')}
            >
              EN
            </button>
          </div>
          <button
            className="nav-link-btn"
            onClick={() => { window.location.hash = '#/about'; setMobileMenuOpen(false); }}
            style={{
              background: 'none',
              border: 'none',
              color: 'rgba(255,255,255,0.75)',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: '600',
              transition: 'color 0.2s',
              padding: '0.5rem 1rem',
              textAlign: 'left'
            }}
          >
            {language === 'id' ? 'Tentang Kami' : 'About Us'}
          </button>
          <button className="nav-btn" onClick={() => { onOpenLogin(); setMobileMenuOpen(false); }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <LogIn size={16} /> {t.monitoringPortal}
            </span>
          </button>
        </div>

        {/* Hamburger Toggle */}
        <button className="hamburger-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      {/* Hero Section */}
      <main className="hero" style={{ position: 'relative', overflow: 'hidden' }}>
        <canvas id="particle-canvas" className="particle-canvas" />
        <div className="hero-badge">
          <span className="status-pulse" style={{ backgroundColor: 'var(--accent-cyan)' }}></span>
          {t.smartProject}
        </div>
        <h1>
          {t.heroTitle}
        </h1>

        <div className="hero-type-wrap">
          <span>{t.weProvide}</span>
          <span className="typewriter-text">{displayText}</span>
        </div>

        <div className="cta-group">
          <button className="btn-primary" onClick={onOpenLogin}>
            <Shield size={20} /> {t.enterDashboard}
          </button>
          <button className="btn-secondary" onClick={scrollToAbout}>
            <BookOpen size={20} style={{ marginRight: '0.4rem', verticalAlign: 'middle', display: 'inline' }} />
            {t.learnMore}
          </button>
        </div>

        {/* Scrolling Indicator with separated positioning and animation divs */}
        <div className="scroll-indicator" onClick={scrollToAbout}>
          <div className="scroll-indicator-inner">
            <span>{t.swipeDown}</span>
            <ArrowDown size={18} />
          </div>
        </div>
      </main>

      {/* About Us Section */}
      <section id="about-us" className="about-section">
        <div className="section-header">
          <h2>{t.sectionTitle}</h2>
          <p>
            {t.sectionDesc}
          </p>
        </div>

        <div className="about-grid">
          {/* Card 1: Telemetry */}
          <div className="about-card glass-panel">
            <div className="card-icon-wrapper">
              <Radio size={24} />
            </div>
            <h3>{t.card1Title}</h3>
            <p>
              {t.card1Desc}
            </p>
          </div>

          {/* Card 2: AI Forecasting */}
          <div className="about-card glass-panel">
            <div className="card-icon-wrapper">
              <Cpu size={24} />
            </div>
            <h3>{t.card2Title}</h3>
            <p>
              {t.card2Desc}
            </p>
          </div>

          {/* Card 3: Scheduler */}
          <div className="about-card glass-panel">
            <div className="card-icon-wrapper">
              <Activity size={24} />
            </div>
            <h3>{t.card3Title}</h3>
            <p>
              {t.card3Desc}
            </p>
          </div>
        </div>

        {/* 2-Column Documentation Section without Slide Captions Overlay */}
        <div className="project-info-section">
          <div className="project-info-text">
            <h3>{t.projectResearchTitle}</h3>
            <p>
              {t.projectDesc1}
            </p>
            <p>
              {t.projectDesc2}
            </p>
          </div>

          <div className="project-slideshow-container">
            <div
              className="project-slideshow"
              onMouseDown={handleDragStart}
              onMouseMove={handleDragMove}
              onMouseUp={handleDragEnd}
              onMouseLeave={handleDragEnd}
              onTouchStart={handleDragStart}
              onTouchMove={handleDragMove}
              onTouchEnd={handleDragEnd}
              style={{ cursor: isDragging ? 'grabbing' : 'grab', userSelect: 'none' }}
            >
              {slides.map((src, index) => {
                const isNeighbour =
                  index === activeSlide ||
                  index === (activeSlide - 1 + slides.length) % slides.length ||
                  index === (activeSlide + 1) % slides.length;
                if (!isNeighbour) return null;
                return (
                  <img
                    key={index}
                    src={src}
                    alt={`Project slide ${index + 1}`}
                    className={`slide-img ${activeSlide === index ? 'active' : ''}`}
                    draggable="false"
                    loading="lazy"
                  />
                );
              })}

              <div className="slide-dots">
                {slides.map((_, index) => (
                  <span
                    key={index}
                    className={`slide-dot ${activeSlide === index ? 'active' : ''}`}
                    onClick={(e) => { e.stopPropagation(); setActiveSlide(index); }}
                  ></span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer>
        <p>{t.footerText}</p>
        <p style={{ marginTop: '0.35rem', fontSize: '0.8rem', color: 'rgba(255,255,255,0.45)', lineHeight: '1.4' }}>{t.developedBy}</p>
      </footer>
    </div>
  );
}
