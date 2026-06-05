import React, { useState } from 'react';
import { ArrowLeft, Globe, Mail, BookOpen, Layers, Users, Shield, User } from 'lucide-react';

function MentorAvatar({ src, alt }) {
  const [isError, setIsError] = useState(false);
  
  if (isError || !src) {
    return (
      <div className="mentor-avatar-placeholder">
        <User size={32} style={{ color: 'rgba(255,255,255,0.25)' }} />
      </div>
    );
  }
  
  return (
    <img
      src={src}
      alt={alt}
      className="team-avatar"
      loading="lazy"
      onError={() => setIsError(true)}
    />
  );
}

export default function AboutPage({ onBack, language, setLanguage }) {
  const slides = [
    { src: '/images/member/1_pak_windu.webp', name: 'Ir. Made Windu Antara Kesiman, S.T., M.Sc., Ph.D.', role: 'Principal Researcher', link: 'https://dosen.undiksha.ac.id/profile/198211112008121001' },
    { src: '/images/member/2_pak_saindra.webp', name: 'Dr. Gede Saindra Santyadiputra, S.T., M.Cs.', role: 'Co-Principal Researcher', link: 'https://dosen.undiksha.ac.id/profile/santyadiputra' },
    { src: '/images/member/3_pak_krishna.webp', name: 'Dr. Bagus Gede Krishna Yudistira, M.Kom.', role: 'Co-Principal Researcher', link: 'https://dosen.undiksha.ac.id/profile/krishna' },
    { src: '/images/member/4_defry.webp', name: 'Gede Defry Widhi Adnyana', role: 'AI & IoT Field Engineer', link: 'https://www.linkedin.com/in/gede-defry-widhi-adnyana-57b4b037a/' },
    { src: '/images/member/5_wiswa.webp', name: 'Wiswa Nath', role: 'AI & IoT Field Engineer', link: 'https://www.linkedin.com/in/wiswa-nath-7b9459331/' },
    { src: '/images/member/6_cindy.webp', name: 'Cindy Hapsari', role: 'AI & Web Developer', link: 'https://www.linkedin.com/in/cindy-hapsari-7399b325a/' },
    { src: '/images/member/7_agus.webp', name: 'I Putu Agus Wiadnyana', role: 'Network & Electrical Engineer', link: 'None' },
    { src: '/images/member/8_romyadhy.webp', name: 'I Putu Romyadhy Mahaputra', role: 'AI & IoT Field Engineer', link: 'https://www.linkedin.com/in/romyadhy/' },
    { src: '/images/member/9_diani.webp', name: 'Ni Komang Diani', role: 'AI Vision Developer', link: 'None' },
    { src: '/images/member/10_bayu.webp', name: 'Kadek Bayu Prianka', role: 'AI Vision Developer', link: 'None' },
    { src: '/images/member/11_danishwara.webp', name: 'I Gede Danishwara Mahaputra', role: 'Network Engineer', link: 'None' },
    { src: '/images/member/12_ketut.webp', name: 'I Ketut Semestawan', role: 'AI Developer', link: 'None' },
    { src: '/images/member/13_arifa.webp', name: 'Made Arifa Jingga Jayendra', role: 'AI Vision Developer', link: 'None' },
    { src: '/images/member/14_juli.webp', name: 'Kadek Juli Widiasari', role: 'AI & IoT Field Engineer', link: 'None' },
    { src: '/images/member/15_miranda.webp', name: 'Miranda Sinaga', role: 'IoT Field Engineer', link: 'None' },
    { src: '/images/member/16_iswara.webp', name: 'I Wayan Iswara Pranidana', role: 'AI Researcher', link: 'None' },
    { src: '/images/member/17_hendra.webp', name: 'I Kadek Hendra Permana', role: 'AI Vision Developer', link: 'None' },
    { src: '/images/member/18_ayu.webp', name: 'Ni Putu Ayu Kusuma Dewi', role: 'IoT & Web Developer', link: 'https://www.linkedin.com/in/ni-putu-ayu-kusuma-dewi-442393229/' },
    { src: '/images/member/19_yuantia.webp', name: 'Ni Putu Yuantia Andini', role: 'IoT & Web Developer', link: 'None' },
    { src: '/images/member/20_kristian.webp', name: 'I Made Kristian Adinata', role: 'Network Engineer', link: 'None' },
    { src: '/images/member/21_randika.webp', name: 'Made Randika', role: 'Data Engineer', link: 'https://www.linkedin.com/in/made-randika-262021334/' },
    { src: '/images/member/22_putu_dian.webp', name: 'Putu Dian Suarmiriadi', role: 'Project Manager', link: 'https://www.linkedin.com/in/putu-dian-suarmiriadi-701b19333/' },
    { src: '/images/member/23_ryandika.webp', name: 'I Gede Ryandika Pramudia Wardana', role: 'AI Developer', link: 'None' }
  ];

  const mentors = [
    {src: '/images/member/mentor_ari.webp', name: 'Komang Ari Widani', roleId: 'Manager Cabang Singaraja', roleEn: 'Manager Singaraja Branch', link: 'None'},
    {src: '/images/member/mentor_zasya.webp', name: 'Putu Zasya Eka Satya Nugraha', roleId: 'Mentor AI dan Teknikal', roleEn: 'Technical and AI Advisor', link: 'https://www.linkedin.com/in/zasya-satya/'},
    {src: '/images/member/mentor_jafar.webp', name: 'Jafar Shiddiq', roleId: 'Mentor Industri', roleEn: 'Industry Expert', link: 'https://www.linkedin.com/in/jafar-shiddiq/'}
  ];

  const t = {
    title: language === 'id' ? 'Tentang Kami' : 'About Us',
    subtitle: language === 'id'
      ? 'Inisiasi digitalisasi tambak budidaya terintegrasi IoT dan Artificial Intelligence'
      : 'Digitalizing aquaculture ponds integrated with IoT and Artificial Intelligence',
    backBtn: language === 'id' ? 'Kembali ke Beranda' : 'Back to Home',
    backgroundTitle: language === 'id' ? 'Latar Belakang & Tujuan' : 'Background & Objectives',
    backgroundDesc1: language === 'id'
      ? 'Proyek LivingLab Fisheries merupakan inisiatif riset kolaboratif yang menggabungkan kemajuan Internet of Things (IoT) dan Artificial Intelligence. Kami berfokus pada digitalisasi pemantauan tambak budidaya air tawar (Kolam Bioflok) Undiksha guna menekan tingkat mortalitas benih ikan akibat fluktuasi parameter air yang mendadak.'
      : 'The LivingLab Fisheries project is a collaborative research initiative combining advancements in the Internet of Things (IoT) and Artificial Intelligence. We focus on digitalizing freshwater aquaculture monitoring (Undiksha Biofloc Ponds) to reduce fish seed mortality rates caused by sudden fluctuations in water parameters.',
    backgroundDesc2: language === 'id'
      ? 'Dengan menempatkan sensor suhu, pH, dan TDS secara permanen di Kolam Bioflok, data dikumpulkan berkala ke spreadsheet awan. Model AI di backend menganalisis anomali keasaman dan padatan terlarut untuk memberikan saran mitigasi preventif harian kepada pengelola kolam.'
      : 'By permanently deploying temperature, pH, and TDS sensors in Biofloc Pond, data is periodically collected into a cloud spreadsheet. The AI model in the backend analyzes acidity and dissolved solids anomalies to provide daily preventive mitigation advice to pond managers.',
    architectureTitle: language === 'id' ? 'Arsitektur Aliran Sistem' : 'System Flow Architecture',
    methodologyTitle: language === 'id' ? 'Metodologi & Pipeline Model AI' : 'Methodology & AI Model Pipeline',
    methodologyDesc: language === 'id'
      ? 'Data yang dikumpulkan oleh sensor terlebih dahulu diringkas untuk mengurangi fluktuasi atau gangguan pembacaan sesaat. Selanjutnya, sistem kecerdasan buatan menganalisis pola perubahan suhu, pH, dan TDS berdasarkan data terbaru untuk memprediksi kondisi kualitas air hingga 3 hari ke depan. Hasil prediksi ini membantu pengguna mengidentifikasi potensi penurunan kualitas air lebih awal sehingga tindakan pencegahan dapat dilakukan sebelum kondisi menjadi kritis.'
      : 'Sensor data is first processed to reduce short-term fluctuations and measurement noise. The artificial intelligence system then analyzes recent patterns in temperature, pH, and TDS to predict water quality conditions up to 3 days ahead. These predictions help users identify potential water quality deterioration early, allowing preventive actions to be taken before critical conditions occur.',
    teamTitle: language === 'id' ? 'Tim Riset LivingLab' : 'LivingLab Research Team',
    collabTitle: language === 'id' ? 'Kolaborator dan Mentor' : 'Collaborators & Mentors',
    contactTitle: language === 'id' ? 'Kontak Institusi dan Kolaborator' : 'Institution and Collaborator Contacts',
  };

  return (
    <div className="about-container">
      {/* Background Orbs */}
      <div className="bg-orbs">
        <div className="orb orb-1"></div>
        <div className="orb orb-2"></div>
        <div className="orb orb-3"></div>
      </div>

      <header className="about-header-nav">
        <button className="btn-back" onClick={onBack}>
          <ArrowLeft size={16} />
          {t.backBtn}
        </button>

        {/* Language switch */}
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
      </header>

      <main className="about-content-wrap">
        <section className="about-hero-section">
          <div className="about-hero-title-container">
            <img src="/assets/logo/logo_undiksha.webp" alt="Logo UNDIKSHA" className="about-hero-logo" />
            <div className="about-hero-text">
              <h1>{t.title}</h1>
              <p>{t.subtitle}</p>
            </div>
            <img src="/assets/logo/logo_dago_engineering.webp" alt="Logo Dago Engineering" className="about-hero-logo" />
          </div>
        </section>

        <div className="about-grid-two">
          <div className="about-card-large glass-panel">
            <h2>
              <BookOpen size={18} style={{ marginRight: '0.5rem', display: 'inline', verticalAlign: 'middle' }} />
              {t.backgroundTitle}
            </h2>
            <p>{t.backgroundDesc1}</p>
            <p>{t.backgroundDesc2}</p>
          </div>

          <div className="about-card-large glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h2>
              <Layers size={18} style={{ marginRight: '0.5rem', display: 'inline', verticalAlign: 'middle' }} />
              {t.architectureTitle}
            </h2>

            <div className="architecture-box">
              <div className="arch-step">
                <span className="status-pulse" style={{ backgroundColor: 'var(--accent-cyan)' }}></span>
                <span>Sensor Fisik IoT (Suhu, pH, TDS)</span>
              </div>
              <div className="arch-arrow">▼</div>
              <div className="arch-step">
                <span className="status-pulse" style={{ backgroundColor: 'var(--accent-cyan)' }}></span>
                <span>Mikrokontroler ESP32 &amp; Gateway WiFi</span>
              </div>
              <div className="arch-arrow">▼</div>
              <div className="arch-step">
                <span className="status-pulse" style={{ backgroundColor: 'var(--accent-cyan)' }}></span>
                <span>Google Sheets Cloud Cache</span>
              </div>
              <div className="arch-arrow">▼</div>
              <div className="arch-step">
                <span className="status-pulse" style={{ backgroundColor: 'var(--accent-cyan)' }}></span>
                <span>FastAPI Backend API Router</span>
              </div>
              <div className="arch-arrow">▼</div>
              <div className="arch-step">
                <span className="status-pulse" style={{ backgroundColor: 'var(--accent-cyan)' }}></span>
                <span>Model Prediksi LSTM Server</span>
              </div>
              <div className="arch-arrow">▼</div>
              <div className="arch-step">
                <span className="status-pulse" style={{ backgroundColor: 'var(--accent-green)' }}></span>
                <span>Dashboard Mitigasi Real-Time</span>
              </div>
            </div>
          </div>
        </div>

        <div className="about-card-large glass-panel" style={{ marginBottom: '4rem' }}>
          <h2>
            <Shield size={18} style={{ marginRight: '0.5rem', display: 'inline', verticalAlign: 'middle' }} />
            {t.methodologyTitle}
          </h2>
          <p>{t.methodologyDesc}</p>
        </div>

        <section className="about-card-large glass-panel" style={{ marginBottom: '4rem' }}>
          <h2>
            <Users size={18} style={{ marginRight: '0.5rem', display: 'inline', verticalAlign: 'middle' }} />
            {t.teamTitle}
          </h2>

          <div className="team-section-container">
            {/* Card pertama: Dosen Pembimbing */}
            <div className="team-sub-card glass-panel">
              <h3 className="team-sub-title">
                {language === 'id' ? 'Dosen Pembimbing' : 'Research Advisors'}
              </h3>
              <div className="team-grid lecturers-grid">
                {slides.slice(0, 3).map((m, idx) => {
                  const hasLink = m.link && m.link !== 'None';
                  const CardElement = hasLink ? 'a' : 'div';
                  const cardProps = hasLink ? { href: m.link, target: "_blank", rel: "noopener noreferrer" } : {};
                  return (
                    <CardElement key={idx} className={`team-member-card lecturer-card ${hasLink ? 'clickable' : ''}`} {...cardProps}>
                      <img src={m.src} alt={m.name} className="team-avatar" loading="lazy" />
                      <div className="team-name">{m.name}</div>
                      <div className="team-role">{m.role}</div>
                    </CardElement>
                  );
                })}
              </div>
            </div>

            {/* Card kedua: Anggota Mahasiswa */}
            <div className="team-sub-card glass-panel">
              <h3 className="team-sub-title">
                {language === 'id' ? 'Anggota Mahasiswa & Peneliti' : 'Student Members & Researchers'}
              </h3>
              <div className="team-grid">
                {slides.slice(3).map((m, idx) => {
                  const hasLink = m.link && m.link !== 'None';
                  const CardElement = hasLink ? 'a' : 'div';
                  const cardProps = hasLink ? { href: m.link, target: "_blank", rel: "noopener noreferrer" } : {};
                  return (
                    <CardElement key={idx} className={`team-member-card ${hasLink ? 'clickable' : ''}`} {...cardProps}>
                      <img src={m.src} alt={m.name} className="team-avatar" loading="lazy" />
                      <div className="team-name">{m.name}</div>
                      <div className="team-role">{m.role}</div>
                    </CardElement>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="about-card-large glass-panel" style={{ marginBottom: '4rem' }}>
          <h2>
            <Users size={18} style={{ marginRight: '0.5rem', display: 'inline', verticalAlign: 'middle' }} />
            {t.collabTitle}
          </h2>
          <div className="collaborator-mentor-section">
            {/* Left side: Dago Engineering logo */}
            <div className="logo-collab-wrapper">
              <a href="https://dagoeng.co.id/" target="_blank" rel="noopener noreferrer" className="logo-collab-card glass-panel">
                <img src="/assets/logo/logo_dago_engineering.webp" alt="Dago Engineering Logo" className="logo-collab-img" />
                <div className="logo-collab-info">
                  <div className="logo-collab-title">Dago Engineering</div>
                  <div className="logo-collab-subtitle">
                    {language === 'id' ? 'Mitra Kolaborator Industri' : 'Industrial Collaborator Partner'}
                  </div>
                </div>
              </a>
            </div>

            {/* Right side: 3 cards for mentors */}
            <div className="mentor-grid">
              {mentors.map((m, idx) => {
                const hasLink = m.link && m.link !== 'None';
                const CardElement = hasLink ? 'a' : 'div';
                const cardProps = hasLink ? { href: m.link, target: "_blank", rel: "noopener noreferrer", style: { textDecoration: 'none' } } : {};
                return (
                  <CardElement key={idx} className={`mentor-card glass-panel ${hasLink ? 'clickable' : ''}`} {...cardProps}>
                    <MentorAvatar src={m.src} alt={m.name} />
                    <div className="team-name">{m.name}</div>
                    <div className="team-role">
                      {language === 'id' ? m.roleId : m.roleEn}
                    </div>
                  </CardElement>
                );
              })}
            </div>
          </div>
        </section>

        <footer className="about-card-large glass-panel" style={{ marginBottom: '2rem', padding: '2rem' }}>
          <h2>
            <Globe size={18} style={{ marginRight: '0.5rem', display: 'inline', verticalAlign: 'middle' }} />
            {t.contactTitle}
          </h2>
          
          <div className="contact-grid">
            {/* Left Card: Universitas & Peneliti */}
            <div className="contact-card glass-panel">
              <h3 className="contact-card-title">
                {language === 'id' ? 'Lokasi Universitas & Peneliti' : 'University & Researcher Location'}
              </h3>
              <div className="map-container">
                <iframe
                  src="https://maps.google.com/maps?q=Universitas%20Pendidikan%20Ganesha%20Jalan%20Udayana%20No.11%20Singaraja&t=&z=15&ie=UTF8&iwloc=&output=embed"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Undiksha Singaraja Map"
                ></iframe>
              </div>
              <div className="contact-details">
                <div className="contact-address">
                  <strong>Universitas Pendidikan Ganesha (UNDIKSHA)</strong>
                  <p>Jalan Udayana No.11 Singaraja - Bali 81116</p>
                </div>
                <div className="contact-links-list">
                  <a href="mailto:livinglab@undiksha.ac.id" className="about-contact-link">
                    <Mail size={14} /> livinglab@undiksha.ac.id
                  </a>
                  <a href="https://ftk.undiksha.ac.id" target="_blank" rel="noopener noreferrer" className="about-contact-link">
                    <Globe size={14} /> ftk.undiksha.ac.id
                  </a>
                </div>
              </div>
            </div>

            {/* Right Card: Kolaborator */}
            <div className="contact-card glass-panel">
              <h3 className="contact-card-title">
                {language === 'id' ? 'Lokasi Kolaborator' : 'Collaborator Location'}
              </h3>
              <div className="map-container">
                <iframe
                  src="https://maps.google.com/maps?q=Dago%20Engineering,%20Jl.%20Bukit%20Dago%20Selatan%20No.29,%20Dago,%20Kec.%20Coblong,%20Kota%20Bandung,%20Jawa%20Barat%2040135&t=&z=16&ie=UTF8&iwloc=&output=embed"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Dago Engineering Map"
                ></iframe>
              </div>
              <div className="contact-details">
                <div className="contact-address">
                  <strong>PT Dago Engineering</strong>
                  <p>Bukit Dago Selatan Street No.29, Dago, District Coblong, Bandung City, West Java 40135</p>
                </div>
                <div className="contact-links-list">
                  <a href="mailto:office@dagoeng.co.id" className="about-contact-link">
                    <Mail size={14} /> office@dagoeng.co.id
                  </a>
                  <a href="https://dagoeng.co.id/" target="_blank" rel="noopener noreferrer" className="about-contact-link">
                    <Globe size={14} /> dagoeng.co.id
                  </a>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
