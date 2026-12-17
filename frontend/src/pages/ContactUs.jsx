// ContactUs.js
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../services/axiosConfig';
import Seo from '../components/Seo';
import { breadcrumbSchema } from '../seo/siteConfig';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const ContactUs = () => {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [status, setStatus] = useState({ sending: false, note: '', ok: false });

  const handleSubmit = async (e) => {
    e.preventDefault();

    const name = form.name.trim();
    const email = form.email.trim();
    const message = form.message.trim();
    if (name.length < 2) {
      setStatus({ sending: false, note: 'Please enter your name.', ok: false });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      setStatus({ sending: false, note: 'Please enter a valid email address.', ok: false });
      return;
    }
    if (message.length < 5) {
      setStatus({ sending: false, note: 'Please enter a message (at least 5 characters).', ok: false });
      return;
    }

    setStatus({ sending: true, note: '', ok: false });
    try {
      const res = await axiosInstance.post('/contact', { ...form, source: 'contact-page' });
      setStatus({ sending: false, note: res.data.message || 'Message sent — thank you!', ok: true });
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setStatus({
        sending: false,
        note: err.response?.data?.message || 'Could not send your message. Please try again.',
        ok: false,
      });
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    marginBottom: '10px',
    border: '1.5px solid #dde3ea',
    borderRadius: '6px',
    fontSize: '14px',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  };

  return (
    <div style={{ minHeight: "100vh", background: "#fff", paddingTop: "124px" }}>
      <Seo
        title="Contact Us — Give Laurels Foundation of India"
        description="Get in touch with Give Laurels Foundation of India — phone, email, registered office address and working hours, or send us a message directly."
        path="/contact-us"
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Contact Us', path: '/contact-us' },
        ])}
      />

      {/* Banner */}
      <div
        className="banner"
        style={{
          background: "linear-gradient(135deg, #062B54 0%, #0B6B3A 100%)",
          height: "220px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 8%",
          color: "#fff",
          flexWrap: "wrap",
          gap: "10px"
        }}
      >
        <h1 style={{ fontSize: "clamp(28px, 4vw, 42px)" }}>
          Contact Us
        </h1>

        {/* Was an <h3> - a breadcrumb isn't a heading, and having it skip
            straight from h1 to h3 with no h2 in between broke the page's
            heading hierarchy. */}
        <nav aria-label="breadcrumb">
          <span style={{ fontSize: "clamp(16px, 2vw, 22px)", fontWeight: "400" }}>
            <Link to="/" style={{ color: '#fff', textDecoration: 'none' }}>Home</Link> / Contact Us
          </span>
        </nav>
      </div>

      {/* Content */}
      <div
        style={{
          maxWidth: "1200px",
          margin: "50px auto",
          padding: "20px",
          lineHeight: "2",
          color: "#444",
          background: "#fff",
          borderRadius: "8px",
          boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
        }}
      >
        <h2 style={{ color: "#062B54", fontSize: "clamp(24px, 3vw, 28px)", marginBottom: "20px" }}>
          Give Laurels Foundation
        </h2>

        <div className="contact-grid" style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "40px",
          marginTop: "20px"
        }}>
          {/* Left Column - Contact Information */}
          <div>
            <h3 style={{ color: "#E91E63", fontSize: "clamp(18px, 2vw, 22px)", marginBottom: "15px" }}>
              Contact Information
            </h3>
            
            <div style={{ marginBottom: "20px" }}>
              <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "8px" }}>
                <i className="fas fa-phone" style={{ color: '#0B6B3A', marginRight: '10px', width: '20px' }}></i> 
                <strong>Phone:</strong>
              </p>
              <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "5px", paddingLeft: "30px" }}>
                <a href="tel:+919347823942" style={{ color: "#062B54", textDecoration: "none" }}>+91 9347823942</a>
              </p>
              <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "5px", paddingLeft: "30px" }}>
                <a href="tel:+919347823943" style={{ color: "#062B54", textDecoration: "none" }}>+91 9347823943</a>
              </p>
              <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "5px", paddingLeft: "30px" }}>
                <a href="tel:+919347813943" style={{ color: "#062B54", textDecoration: "none" }}>+91 9347813943</a>
              </p>
            </div>

            <div style={{ marginBottom: "20px" }}>
              <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "8px" }}>
                <i className="fas fa-envelope" style={{ color: '#0B6B3A', marginRight: '10px', width: '20px' }}></i> 
                <strong>Email:</strong>
              </p>
              <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", paddingLeft: "30px" }}>
                <a href="mailto:info@givelaurelsfoundation.com" style={{ color: "#E91E63", textDecoration: "none" }}>
                  info@givelaurelsfoundation.com
                </a>
              </p>
              <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", paddingLeft: "30px" }}>
                <a href="mailto:support@givelaurelsfoundation.org" style={{ color: "#E91E63", textDecoration: "none" }}>
                  support@givelaurelsfoundation.org
                </a>
              </p>
            </div>

            <div style={{ marginBottom: "20px" }}>
              <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "8px" }}>
                <i className="fas fa-globe" style={{ color: '#0B6B3A', marginRight: '10px', width: '20px' }}></i> 
                <strong>Website:</strong>
              </p>
              <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", paddingLeft: "30px" }}>
                <a href="https://www.givelaurelsfoundation.com" target="_blank" rel="noopener noreferrer" style={{ color: "#E91E63", textDecoration: "none" }}>
                  www.givelaurelsfoundation.com
                </a>
              </p>
            </div>

            <h3 style={{ color: "#E91E63", fontSize: "clamp(18px, 2vw, 22px)", marginTop: "30px", marginBottom: "15px" }}>
              Working Hours
            </h3>
            <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "5px" }}>
              <i className="fas fa-clock" style={{ color: '#0B6B3A', marginRight: '10px', width: '20px' }}></i>
              <strong>Monday – Saturday</strong>
            </p>
            <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", paddingLeft: "30px", marginBottom: "5px" }}>
              9:30 AM – 6:00 PM
            </p>
            <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", paddingLeft: "30px", color: "#888" }}>
              (Sunday Closed)
            </p>
          </div>

          {/* Right Column - Address & Map */}
          <div>
            <h3 style={{ color: "#E91E63", fontSize: "clamp(18px, 2vw, 22px)", marginBottom: "15px" }}>
              Registered Office Address
            </h3>
            
            <div style={{ 
              padding: "20px", 
              background: "#f8f9fa", 
              borderRadius: "8px",
              borderLeft: "4px solid #E91E63",
              marginBottom: "20px"
            }}>
              <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", margin: "5px 0", lineHeight: "1.8" }}>
                <i className="fas fa-map-marker-alt" style={{ color: '#E91E63', marginRight: '10px', fontSize: '18px' }}></i>
                # 306, 3rd Floor SPACE TREE, UNITON I HUB,<br />
                HUDA TECHNO ENCLAVE, BESIDE RAIDURG METRO STATION,<br />
                HI TECH CITY, MADHAPUR, HYDERABAD - 500 081
              </p>
            </div>

            <div style={{ 
              marginTop: "30px",
              padding: "20px",
              background: "#f8f9fa",
              borderRadius: "8px",
              borderLeft: "4px solid #062B54"
            }}>
              <h4 style={{ color: "#062B54", fontSize: "clamp(16px, 1.5vw, 18px)", marginBottom: "10px" }}>
                <i className="fas fa-envelope" style={{ color: '#E91E63', marginRight: '10px' }}></i>
                Send Us a Message
              </h4>
              <p style={{ fontSize: "clamp(13px, 1.1vw, 15px)", color: "#666", marginBottom: "15px" }}>
                For any queries, feedback, or support, fill in the form below — your
                message goes straight to our team.
              </p>
              <form onSubmit={handleSubmit} style={{ marginBottom: "18px" }}>
                <input style={inputStyle} type="text" placeholder="Your name" required value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <input style={inputStyle} type="email" placeholder="Your email" required value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <input style={inputStyle} type="text" placeholder="Subject" value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                <textarea style={{ ...inputStyle, resize: "vertical" }} rows="4" placeholder="Your message" required value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}></textarea>
                <button type="submit" disabled={status.sending} style={{
                  background: "#E91E63", color: "#fff", padding: "10px 25px", borderRadius: "5px",
                  border: "none", fontWeight: "600", cursor: "pointer", fontSize: "14px",
                  opacity: status.sending ? 0.6 : 1,
                }}>
                  {status.sending ? "Sending…" : "Send Message"}
                </button>
                {status.note && (
                  <p style={{ marginTop: "10px", fontSize: "13px", color: status.ok ? "#0B6B3A" : "#c0392b" }}>
                    {status.note}
                  </p>
                )}
              </form>
              <div style={{ display: "flex", gap: "15px", flexWrap: "wrap" }}>
                <a 
                  href="mailto:info@givelaurelsfoundation.com" 
                  style={{
                    background: "#E91E63",
                    color: "#fff",
                    padding: "10px 25px",
                    borderRadius: "5px",
                    textDecoration: "none",
                    fontWeight: "600",
                    display: "inline-block",
                    transition: "background 0.3s",
                    fontSize: "clamp(12px, 1vw, 14px)"
                  }}
                  onMouseEnter={(e) => e.target.style.background = "#c2185b"}
                  onMouseLeave={(e) => e.target.style.background = "#E91E63"}
                >
                  Email Us
                </a>
                <a 
                  href="tel:+919347823942" 
                  style={{
                    background: "#062B54",
                    color: "#fff",
                    padding: "10px 25px",
                    borderRadius: "5px",
                    textDecoration: "none",
                    fontWeight: "600",
                    display: "inline-block",
                    transition: "background 0.3s",
                    fontSize: "clamp(12px, 1vw, 14px)"
                  }}
                  onMouseEnter={(e) => e.target.style.background = "#0B6B3A"}
                  onMouseLeave={(e) => e.target.style.background = "#062B54"}
                >
                  Call Us
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Map Section - Optional */}
        <div style={{ marginTop: "50px" }}>
          <h3 style={{ color: "#062B54", fontSize: "clamp(18px, 2vw, 22px)", marginBottom: "15px", textAlign: "center" }}>
            Find Us On Map
          </h3>
          <div className="map-container" style={{
            borderRadius: "8px",
            overflow: "hidden",
            boxShadow: "0 2px 10px rgba(0,0,0,0.1)"
          }}>
            <iframe
              title="Give Laurels Foundation Location"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3806.563681377346!2d78.3895796!3d17.4418287!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bcb93dd8d8e8a1f%3A0x3a8f7a5b9e4f8d1!2sMadhapur%2C%20Hyderabad%2C%20Telangana%20500081!5e0!3m2!1sen!2sin!4v1700000000000"
              width="100%"
              height="350"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            ></iframe>
          </div>
        </div>

        {/* Get in Touch Section */}
        <div className="get-in-touch" style={{
          marginTop: "50px",
          padding: "30px",
          background: "linear-gradient(135deg, #062B54 0%, #0B6B3A 100%)",
          borderRadius: "8px",
          color: "#fff",
          textAlign: "center"
        }}>
          <h2 style={{ fontSize: "clamp(22px, 3vw, 28px)", marginBottom: "15px" }}>
            Get in Touch
          </h2>
          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "20px", opacity: 0.9 }}>
            We'd love to hear from you! Whether you have a question about the GTST+
            examination, need support, or want to provide feedback, we're here to help.
          </p>
          <div className="get-in-touch-icons" style={{
            display: "flex",
            justifyContent: "center",
            gap: "30px",
            flexWrap: "wrap"
          }}>
            <div>
              <i className="fas fa-phone" style={{ fontSize: "24px", color: "#E91E63" }}></i>
              <p style={{ marginTop: "10px", fontSize: "clamp(12px, 1vw, 14px)" }}>
                <a href="tel:+919347823942" style={{ color: "#fff", textDecoration: "none" }}>
                  +91 9347823942
                </a>
              </p>
            </div>
            <div>
              <i className="fas fa-envelope" style={{ fontSize: "24px", color: "#E91E63" }}></i>
              <p style={{ marginTop: "10px", fontSize: "clamp(12px, 1vw, 14px)" }}>
                <a href="mailto:info@givelaurelsfoundation.com" style={{ color: "#fff", textDecoration: "none" }}>
                  info@givelaurelsfoundation.com
                </a>
              </p>
            </div>
            <div>
              <i className="fas fa-map-marker-alt" style={{ fontSize: "24px", color: "#E91E63" }}></i>
              <p style={{ marginTop: "10px", fontSize: "clamp(12px, 1vw, 14px)", opacity: 0.9 }}>
                Hyderabad, India
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Back to Home Link */}
      <div style={{ 
        maxWidth: "1200px", 
        margin: "0 auto 50px", 
        padding: "0 20px",
        textAlign: "center"
      }}>
        <Link 
          to="/" 
          style={{
            color: "#062B54",
            textDecoration: "none",
            fontWeight: "600",
            transition: "color 0.3s",
            fontSize: "clamp(14px, 1.2vw, 16px)"
          }}
          onMouseEnter={(e) => e.target.style.color = "#E91E63"}
          onMouseLeave={(e) => e.target.style.color = "#062B54"}
        >
          ← Back to Home
        </Link>
      </div>

      {/* Responsive Styles */}
      <style>{`
        @media (max-width: 992px) {
          .banner {
            height: 180px !important;
            padding: 0 5% !important;
          }
        }

        @media (max-width: 768px) {
          .banner {
            height: 150px !important;
            padding: 0 4% !important;
            flex-direction: column !important;
            justify-content: center !important;
            text-align: center !important;
          }
          
          .contact-grid {
            grid-template-columns: 1fr !important;
            gap: 30px !important;
          }
          
          .map-container {
            height: 250px !important;
          }
        }

        @media (max-width: 480px) {
          .banner {
            height: 120px !important;
            padding: 0 3% !important;
          }
          
          .contact-grid {
            gap: 20px !important;
          }
          
          .map-container {
            height: 200px !important;
          }
          
          .get-in-touch {
            padding: 20px !important;
          }
          
          .get-in-touch-icons {
            gap: 20px !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ContactUs;