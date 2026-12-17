// TermsConditions.js
import React from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { breadcrumbSchema } from '../seo/siteConfig';

const TermsConditions = () => {
  return (
    <div style={{ minHeight: "100vh", background: "#fff", paddingTop: "124px" }}>
      <Seo
        title="Terms & Conditions — Give Laurels Foundation of India"
        description="Terms and conditions governing use of the Give Laurels Foundation of India website and GTST+ Scholarship Exam registration."
        path="/terms-and-conditions"
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Terms & Conditions', path: '/terms-and-conditions' },
        ])}
      />

      {/* Banner */}
      <div
        style={{
          background: "linear-gradient(135deg, #062B54 0%, #0B6B3A 100%)",
          height: "clamp(120px, 25vh, 220px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 clamp(15px, 5%, 8%)",
          color: "#fff",
          flexWrap: "wrap",
          gap: "10px"
        }}
      >
        <h1 style={{ 
          fontSize: "clamp(24px, 4vw, 42px)",
          margin: 0
        }}>
          Terms & Conditions
        </h1>

        <nav aria-label="breadcrumb" style={{
          fontSize: "clamp(14px, 2vw, 22px)",
          fontWeight: "400",
          margin: 0
        }}>
          <Link to="/" style={{ color: '#fff', textDecoration: 'none' }}>Home</Link> / Terms & Conditions
        </nav>
      </div>

      {/* Content */}
      <div
        style={{
          maxWidth: "1200px",
          margin: "clamp(30px, 5vh, 50px) auto",
          padding: "clamp(15px, 3vw, 40px)",
          lineHeight: "2",
          color: "#444",
          background: "#fff",
          borderRadius: "8px",
          boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
        }}
      >
        <div className="terms-content">
          <p style={{ 
            fontSize: "clamp(12px, 1vw, 14px)", 
            color: "#888", 
            marginBottom: "20px" 
          }}>
            <strong>Effective Date:</strong> January 2026
          </p>

          <h2 style={{ 
            color: "#062B54", 
            fontSize: "clamp(22px, 2.5vw, 28px)", 
            marginBottom: "20px" 
          }}>
            1. Acceptance of Terms
          </h2>

          <ul style={{ 
            paddingLeft: "clamp(20px, 3vw, 30px)", 
            marginBottom: "25px",
            fontSize: "clamp(14px, 1.2vw, 16px)" 
          }}>
            <li>
              By accessing or using the GTST+ Scholarship Examination website operated by 
              Give Laurels Foundation, you agree to be bound by these Terms & Conditions.
            </li>
            <li>
              Give Laurels Foundation reserves the right to modify these Terms & Conditions 
              at any time. Updated terms will be published on this website.
            </li>
          </ul>

          <h2 style={{ 
            color: "#062B54", 
            fontSize: "clamp(22px, 2.5vw, 28px)", 
            marginBottom: "20px", 
            marginTop: "30px" 
          }}>
            2. Eligibility & Registration
          </h2>

          <ul style={{ 
            paddingLeft: "clamp(20px, 3vw, 30px)", 
            marginBottom: "25px",
            fontSize: "clamp(14px, 1.2vw, 16px)" 
          }}>
            <li>
              The GTST+ Scholarship Examination is open only to students studying in 
              Classes 6, 7, 8, and 9.
            </li>
            <li>Registration is considered complete only after successful payment and verification.</li>
            <li>The applicant is responsible for providing accurate and complete information.</li>
            <li>
              False, incomplete, duplicate, or misleading registrations may be rejected 
              without prior notice.
            </li>
          </ul>

          <h2 style={{ 
            color: "#062B54", 
            fontSize: "clamp(22px, 2.5vw, 28px)", 
            marginBottom: "20px", 
            marginTop: "30px" 
          }}>
            3. Payment
          </h2>

          <ul style={{ 
            paddingLeft: "clamp(20px, 3vw, 30px)", 
            marginBottom: "25px",
            fontSize: "clamp(14px, 1.2vw, 16px)" 
          }}>
            <li>
              <strong>Government School Registration Fee:</strong> ₹99
            </li>
            <li>
              <strong>Private School Registration Fee:</strong> ₹299
            </li>
            <li>All payments are processed through secure payment gateways.</li>
            <li>
              Give Laurels Foundation does not store debit card, credit card, CVV, UPI PIN, 
              or Internet Banking credentials.
            </li>
          </ul>

          <h2 style={{ 
            color: "#062B54", 
            fontSize: "clamp(22px, 2.5vw, 28px)", 
            marginBottom: "20px", 
            marginTop: "30px" 
          }}>
            4. Examination Rules
          </h2>

          <ul style={{ 
            paddingLeft: "clamp(20px, 3vw, 30px)", 
            marginBottom: "25px",
            fontSize: "clamp(14px, 1.2vw, 16px)" 
          }}>
            <li>Students must follow all examination instructions and guidelines.</li>
            <li>
              Any form of cheating, impersonation, misconduct, or malpractice will result 
              in immediate disqualification.
            </li>
            <li>
              The Foundation reserves the right to verify the eligibility and identity of 
              applicants.
            </li>
          </ul>

          <h2 style={{ 
            color: "#062B54", 
            fontSize: "clamp(22px, 2.5vw, 28px)", 
            marginBottom: "20px", 
            marginTop: "30px" 
          }}>
            5. Refund & Cancellation
          </h2>

          <p style={{ 
            fontSize: "clamp(14px, 1.2vw, 16px)", 
            marginBottom: "15px" 
          }}>
            <strong>Refunds will be provided only in the following cases:</strong>
          </p>
          <ul style={{ 
            paddingLeft: "clamp(20px, 3vw, 30px)", 
            marginBottom: "15px",
            fontSize: "clamp(14px, 1.2vw, 16px)" 
          }}>
            <li>Duplicate payment.</li>
            <li>Payment deducted but registration was unsuccessful.</li>
            <li>Examination cancelled by Give Laurels Foundation.</li>
          </ul>

          <p style={{ 
            fontSize: "clamp(14px, 1.2vw, 16px)", 
            marginBottom: "15px", 
            marginTop: "15px" 
          }}>
            <strong>Refunds will NOT be provided if:</strong>
          </p>
          <ul style={{ 
            paddingLeft: "clamp(20px, 3vw, 30px)", 
            marginBottom: "15px",
            fontSize: "clamp(14px, 1.2vw, 16px)" 
          }}>
            <li>Registration has been successfully completed.</li>
            <li>Incorrect information was submitted by the applicant.</li>
            <li>The student is absent from the examination.</li>
          </ul>

          <p style={{ 
            fontSize: "clamp(14px, 1.2vw, 16px)", 
            marginBottom: "25px" 
          }}>
            Approved refunds will be processed within <strong>7–10 working days</strong>.
          </p>

          <h2 style={{ 
            color: "#062B54", 
            fontSize: "clamp(22px, 2.5vw, 28px)", 
            marginBottom: "20px", 
            marginTop: "30px" 
          }}>
            6. Intellectual Property
          </h2>

          <p style={{ 
            fontSize: "clamp(14px, 1.2vw, 16px)", 
            marginBottom: "25px" 
          }}>
            All content, logos, examination materials, text, graphics, and website content 
            are the property of Give Laurels Foundation. Unauthorized copying, reproduction, 
            or distribution is prohibited.
          </p>

          <h2 style={{ 
            color: "#062B54", 
            fontSize: "clamp(22px, 2.5vw, 28px)", 
            marginBottom: "20px", 
            marginTop: "30px" 
          }}>
            7. Limitation of Liability
          </h2>

          <p style={{ 
            fontSize: "clamp(14px, 1.2vw, 16px)", 
            marginBottom: "25px" 
          }}>
            Give Laurels Foundation shall not be liable for any loss or delay caused by 
            internet issues, technical failures, power interruptions, natural disasters, 
            government restrictions, or other circumstances beyond its reasonable control.
          </p>

          <h2 style={{ 
            color: "#062B54", 
            fontSize: "clamp(22px, 2.5vw, 28px)", 
            marginBottom: "20px", 
            marginTop: "30px" 
          }}>
            8. Governing Law
          </h2>

          <p style={{ 
            fontSize: "clamp(14px, 1.2vw, 16px)", 
            marginBottom: "25px" 
          }}>
            These Terms & Conditions shall be governed by the laws of India. Any disputes 
            shall be subject to the jurisdiction of the competent courts where the registered 
            office of Give Laurels Foundation is located.
          </p>

          <div style={{ 
            marginTop: "40px", 
            padding: "clamp(15px, 2vw, 20px)", 
            background: "#f8f9fa", 
            borderRadius: "8px",
            borderLeft: "4px solid #062B54"
          }}>
            <p style={{ 
              margin: 0, 
              fontSize: "clamp(13px, 1.1vw, 15px)", 
              color: "#666" 
            }}>
              <strong>Questions?</strong> For any questions about these Terms & Conditions, 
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
        @media (max-width: 768px) {
          .banner {
            flex-direction: column !important;
            justify-content: center !important;
            text-align: center !important;
            height: clamp(100px, 20vh, 150px) !important;
          }
          
          .terms-content {
            padding: 0 5px !important;
          }
          
          .terms-content ul {
            padding-left: 20px !important;
          }
        }

        @media (max-width: 480px) {
          .banner {
            height: clamp(80px, 18vh, 120px) !important;
          }
          
          .banner h1 {
            font-size: 20px !important;
          }
          
          .banner h3 {
            font-size: 12px !important;
          }
          
          .terms-content ul {
            padding-left: 15px !important;
          }
          
          .terms-content li {
            font-size: 13px !important;
          }
        }

        @media (max-width: 360px) {
          .banner {
            height: clamp(70px, 15vh, 100px) !important;
          }
          
          .banner h1 {
            font-size: 17px !important;
          }
          
          .banner h3 {
            font-size: 10px !important;
          }
        }
      `}</style>
    </div>
  );
};

export default TermsConditions;