// PrivacyPolicy.js
import React from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { breadcrumbSchema } from '../seo/siteConfig';

const PrivacyPolicy = () => {
  return (
    <div style={{ minHeight: "100vh", background: "#fff", paddingTop: "124px" }}>
      <Seo
        title="Privacy Policy — Give Laurels Foundation of India"
        description="How Give Laurels Foundation of India collects, uses, secures and shares information from GTST+ Scholarship Exam registrants and website visitors."
        path="/privacy-policy"
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Privacy Policy', path: '/privacy-policy' },
        ])}
      />

      {/* Banner */}
      <div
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
          Privacy Policy
        </h1>

        <nav aria-label="breadcrumb">
          <span style={{ fontSize: "clamp(16px, 2vw, 22px)", fontWeight: "400" }}>
            <Link to="/" style={{ color: '#fff', textDecoration: 'none' }}>Home</Link> / Privacy Policy
          </span>
        </nav>
      </div>

      {/* Content */}
      <div
        style={{
          maxWidth: "1200px",
          margin: "50px auto",
          padding: "clamp(15px, 3vw, 40px)",
          lineHeight: "2",
          color: "#444",
          background: "#fff",
          borderRadius: "8px",
          boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
        }}
      >
        <div className="privacy-content">
          <h2 style={{ color: "#062B54", fontSize: "clamp(22px, 2.5vw, 28px)", marginBottom: "20px" }}>
            1. Information We Collect
          </h2>

          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "15px" }}>
            We may collect:
          </p>
          <ul style={{ 
            paddingLeft: "clamp(20px, 3vw, 30px)", 
            marginBottom: "25px",
            fontSize: "clamp(14px, 1.2vw, 16px)" 
          }}>
            <li>Student Name</li>
            <li>Parent/Guardian Name</li>
            <li>Mobile Number</li>
            <li>Email Address</li>
            <li>School Name and Class</li>
            <li>Payment Transaction Details (excluding card and banking credentials)</li>
          </ul>

          <h2 style={{ color: "#062B54", fontSize: "clamp(22px, 2.5vw, 28px)", marginBottom: "20px", marginTop: "30px" }}>
            2. Purpose of Collection
          </h2>

          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "15px" }}>
            Your information is collected only for:
          </p>
          <ul style={{ 
            paddingLeft: "clamp(20px, 3vw, 30px)", 
            marginBottom: "25px",
            fontSize: "clamp(14px, 1.2vw, 16px)" 
          }}>
            <li>Scholarship registration</li>
            <li>Examination management</li>
            <li>Identity verification</li>
            <li>Communication regarding examination and scholarship</li>
            <li>Customer support</li>
          </ul>

          <h2 style={{ color: "#062B54", fontSize: "clamp(22px, 2.5vw, 28px)", marginBottom: "20px", marginTop: "30px" }}>
            3. Payment Security
          </h2>

          <ul style={{ 
            paddingLeft: "clamp(20px, 3vw, 30px)", 
            marginBottom: "25px",
            fontSize: "clamp(14px, 1.2vw, 16px)" 
          }}>
            <li>Payments are processed only through secure payment gateways.</li>
            <li>We do not store Card Number, CVV, UPI PIN, or Internet Banking Password.</li>
          </ul>

          <h2 style={{ color: "#062B54", fontSize: "clamp(22px, 2.5vw, 28px)", marginBottom: "20px", marginTop: "30px" }}>
            4. Data Security
          </h2>

          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "25px" }}>
            Reasonable technical and organizational security measures are implemented to protect 
            your personal information from unauthorized access, disclosure, or misuse.
          </p>

          <h2 style={{ color: "#062B54", fontSize: "clamp(22px, 2.5vw, 28px)", marginBottom: "20px", marginTop: "30px" }}>
            5. Information Sharing
          </h2>

          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "15px" }}>
            Personal information is shared only:
          </p>
          <ul style={{ 
            paddingLeft: "clamp(20px, 3vw, 30px)", 
            marginBottom: "15px",
            fontSize: "clamp(14px, 1.2vw, 16px)" 
          }}>
            <li>With authorized payment partners for payment processing.</li>
            <li>When required by law or government authorities.</li>
          </ul>

          <p style={{ 
            fontSize: "clamp(14px, 1.2vw, 16px)", 
            marginBottom: "25px",
            fontWeight: "600",
            color: "#062B54"
          }}>
            We do not sell or rent personal information to third parties.
          </p>

          <div style={{ 
            marginTop: "40px", 
            padding: "clamp(15px, 2vw, 20px)", 
            background: "#f8f9fa", 
            borderRadius: "8px",
            borderLeft: "4px solid #062B54"
          }}>
            <p style={{ margin: 0, fontSize: "clamp(13px, 1.1vw, 15px)", color: "#666" }}>
              <strong>Questions?</strong> If you have any questions about this Privacy Policy, 
              please contact us at <a href="mailto:support@givelaurelsfoundation.org" style={{ color: "#E91E63", textDecoration: "none" }}>
                support@givelaurelsfoundation.org
              </a>
            </p>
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
          
          .privacy-content {
            padding: 0 5px !important;
          }
          
          .privacy-content ul {
            padding-left: 20px !important;
          }
        }

        @media (max-width: 480px) {
          .banner {
            height: 120px !important;
            padding: 0 3% !important;
          }
          
          .banner h1 {
            font-size: 24px !important;
          }
          
          .banner h3 {
            font-size: 14px !important;
          }
          
          .privacy-content ul {
            padding-left: 15px !important;
          }
          
          .privacy-content li {
            font-size: 13px !important;
          }
        }

        @media (max-width: 360px) {
          .banner {
            height: 100px !important;
          }
          
          .banner h1 {
            font-size: 20px !important;
          }
          
          .banner h3 {
            font-size: 12px !important;
          }
        }
      `}</style>
    </div>
  );
};

export default PrivacyPolicy;