// About.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../App.css';
import Seo from '../components/Seo';
import { breadcrumbSchema } from '../seo/siteConfig';

const About = () => {
  // Counter animation for stats
  const [counters, setCounters] = useState({
    schools: 0,
    students: 0,
    scholarship: 0,
    states: 0
  });

  const [selectedCard, setSelectedCard] = useState(null);

  useEffect(() => {
    const animateCounter = (target, key, duration = 2000) => {
      const steps = 60;
      const increment = target / steps;
      let current = 0;
      let step = 0;
      const timer = setInterval(() => {
        step++;
        current += increment;
        if (step >= steps) {
          setCounters(prev => ({ ...prev, [key]: target }));
          clearInterval(timer);
        } else {
          setCounters(prev => ({ ...prev, [key]: Math.floor(current) }));
        }
      }, duration / steps);
    };

    animateCounter(500, 'schools', 1500);
    animateCounter(50000, 'students', 2000);
    animateCounter(10000000, 'scholarship', 2000);
    animateCounter(5, 'states', 1000);
  }, []);

  // Format scholarship amount
  const formatScholarship = (amount) => {
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}+ Cr`;
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}+ L`;
    return `₹${amount}`;
  };

  const scholarshipBenefits = [
    { icon: '/images/award-upto.png', title: 'Awards', desc: 'up to ₹1,00,000' },
    { icon: '/images/merit-certificate.png', title: 'Merit Certificates', desc: 'National-level recognition' },
    { icon: '/images/Nation-level-ranking.png', title: 'National-Level Ranking', desc: 'Compete with top-performing students.' },
    { icon: '/images/Acedemic-recognition.png', title: 'Academic Recognition', desc: 'Receive certification from Give Laurels Foundation.' },
    { icon: '/images/performance-analysis.png', title: 'Performance Analysis Report', desc: 'Receive detailed performance insights.' }
  ];

  const whyChooseItems = [
    { icon: '/images/National-Level-Test.jpeg', title: 'National-Level Test', desc: 'Compete with students across multiple states.' },
    { icon: '/images/scholoarship.png', title: 'Scholarships', desc: 'Awards of up to ₹1,00,000.' },
    { icon: '/images/digitalassessment.jpeg', title: 'Digital Assessment', desc: 'Secure online examination system.' },
    { icon: '/images/National-Level-ranking3.jpeg', title: 'National-Level Ranking', desc: 'Certificates recognized by educational institutions.' },
    { icon: '/images/performance-analytics.png', title: 'Performance Analysis', desc: 'Detailed performance analytics and insights.' },
    { icon: '/images/Digital-Certificates.png', title: 'Digital Certificates', desc: 'Instant digital certificates and rank letters.' },
    { icon: '/images/Careerguidance.png', title: 'Career Guidance', desc: 'Expert guidance for a brighter future.' },
    { icon: '/images/Skilldevelopment.png', title: 'Skill Development', desc: 'Enhances logical reasoning and problem-solving skills.' }
  ];

  const parentTrustItems = [
    'NCERT Based Questions',
    'Transparent Evaluation',
    'Merit-Based Scholarships',
    'Online Secure Platform',
    'State- and South India-Level Rankings',
    'Concept-Based Learning',
    'Expert-Designed Question Papers',
    'Detailed Performance Reports'
  ];

  return (
    <div className="about-page">
      <Seo
        title="About Us — Give Laurels Foundation of India"
        description="Learn about Give Laurels Foundation of India's mission, vision and core values — the organization behind the GTST+ national scholarship exam for Classes 6–9."
        path="/about"
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'About Us', path: '/about' },
        ])}
      />
      {/* About Hero Section with Background Image */}
      <section
        className="hero-about"
        style={{
          // '/images/banner_about2.png' doesn't exist in the deployed build
          // (found during the SEO audit - a broken hero background). Using
          // an existing on-brand image as a stopgap; replace with the
          // intended creative when available.
          backgroundImage: `url('/ABOUT_US.png')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center -10px',
          backgroundRepeat: 'no-repeat',
          position: 'relative'
        }}
      >
        {/* Dark overlay for better text readability (optional) */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1
        }}></div>

        <img loading="lazy" src="/gtst_logo.png" alt="GTST+ Logo" className="about-logo-left" />

        <h1 style={{ position: 'relative', zIndex: 2 }}>About <span>Give Laurels</span> Foundation of India</h1>
        <p style={{ position: 'relative', zIndex: 2 }}>Empowering Students Today,<br />Shaping Tomorrow's Leaders</p>

        <svg className="hero-wave" viewBox="0 0 1440 100" preserveAspectRatio="none" style={{ position: 'absolute', bottom: 0, left: 0, zIndex: 2 }}>
          <path fill="#ffffff" d="M0,100 C360,20 1080,20 1440,100 L1440,120 L0,120 Z" />
        </svg>
      </section>

      {/* Rest of your component remains the same */}
      <div className="container">
        {/* Stats Section */}
        <div className="stats-grid">
          <div className="stat-card">
            <img loading="lazy" src="/images/school-participating.png" alt="Schools Participating" style={{ height: "70px" }}/>
            <h3>{counters.schools}+</h3>
            <p>Schools Participating</p>
          </div>
          <div className="stat-card">
            <img loading="lazy" src="/images/student.png" alt="Students Expected" style={{ height: "70px" }} />
            <h3>{counters.students.toLocaleString()}+</h3>
            <p>Students Expected</p>
          </div>
          <div className="stat-card">
            <img loading="lazy" src="/images/scholoarship.png" alt="Scholarship Pool" style={{ height: "70px" }}/>
            <h3>{formatScholarship(counters.scholarship)}</h3>
            <p>Scholarship Pool</p>
          </div>
          <div className="stat-card">
            <img loading="lazy" src="/images/states.png" alt="States Coverage" style={{ height: "70px" }} />
            <h3>{counters.states}+</h3>
            <p>States Coverage</p>
          </div>
          <div className="stat-card">
            <img loading="lazy" src="/images/National-level.png" alt="National Recognition" style={{ height: "70px" }} />
            <h3>National</h3>
            <p>Level Recognition</p>
          </div>
        </div>

        {/* Mission, Vision, Commitment Cards in One Row */}
        <div className="mission-grid">
          {/* Mission Card */}
          <div className="mission-card">
            <div className="mission-header">
              <div className="mission-icon">
                <img loading="lazy"
                  src="/images/our-Mission.png"
                  alt="Our Mission"
                  style={{ height: "70px" }}
                />
              </div>
            </div>

            <span className="mission-tag">Our Mission</span>

            <p className="mission-short">
              We help students discover their abilities through aptitude-based
              assessments, logical reasoning, and academic excellence.
            </p>

            <button
              className="show-more-btn"
              onClick={() => setSelectedCard(selectedCard === 0 ? null : 0)}
            >
              {selectedCard === 0 ? "Show Less →" : "Show More →"}
            </button>
          </div>

          {/* Vision Card */}
          <div className="mission-card">
            <div className="mission-header">
              <div className="mission-icon">
                <img loading="lazy"
                  src="/images/our-vision.png"
                  alt="Our Vision"
                  style={{ height: "70px" }}
                />
              </div>
            </div>

            <span className="mission-tag">Our Vision</span>

            <p className="mission-short">
              Our vision is to inspire young minds with confidence, creativity,
              critical thinking, and lifelong learning.
            </p>

            <button
              className="show-more-btn"
              onClick={() => setSelectedCard(selectedCard === 1 ? null : 1)}
            >
              {selectedCard === 1 ? "Show Less →" : "Show More →"}
            </button>
          </div>

          {/* Commitment Card */}
          <div className="mission-card">
            <div className="mission-header">
              <div className="mission-icon">
                <img loading="lazy"
                  src="/images/our-commitment.png"
                  alt="Our Commitment"
                  style={{ height: "70px", borderRadius: "50%" }}
                />
              </div>
            </div>

            <span className="mission-tag">Our Commitment</span>

            <p className="mission-short">
              We are committed to providing equal opportunities and recognizing
              academic excellence through merit-based scholarship programs.
            </p>

            <button
              className="show-more-btn"
              onClick={() => setSelectedCard(selectedCard === 2 ? null : 2)}
            >
              {selectedCard === 2 ? "Show Less →" : "Show More →"}
            </button>
          </div>
        </div>

        {/* Details Card - appears below all three cards */}
        {selectedCard !== null && (
          <div className="mission-details-card">
            {selectedCard === 0 && (
              <>
                <h2>Our Mission</h2>
                <p>
                  We help students discover their abilities through aptitude-based
                  assessments, logical reasoning, and academic excellence.
                </p>
                <ul>
                  <li>Identify and develop students' potential beyond regular classroom learning.</li>
                  <li>Strengthen logical reasoning, analytical thinking and decision-making.</li>
                  <li>Encourage healthy academic competition.</li>
                  <li>Provide aptitude-based assessments.</li>
                  <li>Build a strong foundation for competitive examinations.</li>
                </ul>
              </>
            )}

            {selectedCard === 1 && (
              <>
                <h2>Our Vision</h2>
                <p>
                  Our vision is to inspire young minds with confidence, creativity,
                  critical thinking, and lifelong learning.
                </p>
                <ul>
                  <li>Create confident, curious, and analytical thinkers.</li>
                  <li>Develop logical reasoning and creativity.</li>
                  <li>Promote problem-solving skills.</li>
                  <li>Encourage lifelong learning.</li>
                  <li>Prepare students for academics and future careers.</li>
                </ul>
              </>
            )}

            {selectedCard === 2 && (
              <>
                <h2>Our Commitment</h2>
                <p>
                  We are committed to providing equal opportunities through transparent,
                  merit-based scholarship programs.
                </p>
                <ul>
                  <li>Transparent and merit-based scholarship programs.</li>
                  <li>Equal opportunities for every student.</li>
                  <li>Recognize academic excellence.</li>
                  <li>Support educational and career growth.</li>
                  <li>Empower students to achieve their full potential.</li>
                </ul>
              </>
            )}
          </div>
        )}

        {/* Core Values Section */}
        <div className="section-title">
          <h2>Our Core Values</h2>
          <div className="underline"></div>
        </div>
        <div className="values-grid">
          <div className="value-card"><img loading="lazy" src="/images/Excellence.jpg" alt="Excellence" style={{ height: "70px" }} /><h4>Excellence</h4><p>Striving for the highest quality in education.</p></div>
          <div className="value-card"><img loading="lazy" src="/images/Integrity.jpg" alt="Integrity" style={{ height: "70px" }} /><h4>Integrity</h4><p>Transparent and fair operations</p></div>
          <div className="value-card"><img loading="lazy" src="/images/Innovation.jpg" alt="Innovation" style={{ height: "70px" }} /><h4>Innovation</h4><p>Embracing modern assessment methods</p></div>
          <div className="value-card"><img loading="lazy" src="/images/Inclusivity.jpg" alt="Inclusivity" style={{ height: "70px" }} /><h4>Inclusivity</h4><p>Welcoming students from all backgrounds</p></div>
        </div>

        <div className="student-journey-fullwidth">
          <div className="section-title">
            <h2>The Student Journey</h2>
            <div className="underline"></div>
          </div>
          <div className="student-journey-image-wrapper">
            <img loading="lazy" 
              src="/images/student-journey.png" 
              alt="Student Journey - Registration to Scholarship Award" 
              className="student-journey-fullwidth-img"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = 'https://placehold.co/1920x500?text=Student+Journey+Infographic';
              }}
            />
          </div>
        </div>
      
        {/* Scholarship Benefits Section - Single Row */}
        <div className="section-title">
          <h2>Scholarship Benefits</h2>
          <div className="underline"></div>
        </div>
        <div className="benefits-grid-single-row">
          {scholarshipBenefits.map((benefit, index) => (
            <div key={index} className="benefit-card-single">
              <img loading="lazy" src={benefit.icon} alt={benefit.title} className="benefit-icon" />
              <h4>{benefit.title}</h4>
              <p style={{ color: "#7f8c8d" }}>{benefit.desc}</p>
            </div>
          ))}
        </div>

        {/* Why Choose GTST+ Section */}
        <div className="section-title">
          <h2>Why Choose GTST+?</h2>
          <div className="underline"></div>
        </div>
        <div className="why-gtst-grid">
          {whyChooseItems.map((item, index) => (
            <div key={index} className="why-card">
              <div className="why-icon">
                <img loading="lazy" 
                  src={item.icon} 
                  alt={item.title} 
                  style={{ height: "70px" }}
                  className="why-icon-img"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = `https://placehold.co/80x80?text=${item.title.substring(0, 3)}`;
                  }}
                />
              </div>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Why Parents Trust Us Section */}
        <div className="section-title">
          <h2>Why Parents Trust Us</h2>
          <div className="underline"></div>
        </div>
        <div className="trust-grid">
          {parentTrustItems.map((item, index) => (
            <div key={index} className="trust-item">
              <i className="fas fa-check-circle"></i>
              <span>{item}</span>
            </div>
          ))}
        </div>

        {/* CTA Section */}
        <div className="cta-box-about">
          <h3>Ready to Showcase Your Talent?</h3>
          <p>Join thousands of students competing for scholarships and national recognition.</p>
          <Link to="/register" className="btn-register-about">Register Now →</Link>
         
        </div>
      </div>
    </div>
  );
};

export default About;