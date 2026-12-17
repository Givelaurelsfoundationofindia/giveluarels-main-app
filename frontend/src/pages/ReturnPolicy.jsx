// ReturnPolicy.js
import React from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { breadcrumbSchema } from '../seo/siteConfig';

const ReturnPolicy = () => {
  return (
    <div style={{ minHeight: "100vh", background: "#fff", paddingTop: "124px" }}>
      <Seo
        title="Return Policy — Give Laurels Foundation of India"
        description="Give Laurels Foundation of India's return policy for the GTST+ Scholarship Exam — a digital service with no physical goods, plus how cancellations and refunds are handled."
        path="/return-policy"
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Return Policy', path: '/return-policy' },
        ])}
      />
      {/* Banner */}
      <div
        className="banner"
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
        <h1 style={{ fontSize: "clamp(24px, 4vw, 42px)", margin: 0 }}>
          Return Policy
        </h1>
        <nav aria-label="breadcrumb">
          <span style={{ fontSize: "clamp(14px, 2vw, 22px)", fontWeight: "400" }}>
            <Link to="/" style={{ color: '#fff', textDecoration: 'none' }}>Home</Link> / Return Policy
          </span>
        </nav>
      </div>

      {/* Content */}
      <div
        style={{
          maxWidth: "1200px",
          margin: "clamp(30px, 5vh, 50px) auto",
          padding: "clamp(15px, 3vw, 40px)",
          lineHeight: "1.9",
          color: "#444",
          background: "#fff",
          borderRadius: "8px",
          boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
        }}
      >
        <div className="return-content">
          <h2 style={{ color: "#062B54", fontSize: "clamp(22px, 2.5vw, 28px)", marginBottom: "20px" }}>
            No Physical Goods, No Returns
          </h2>

          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "15px" }}>
            Give Laurels Foundation of India provides only online scholarship registration and
            examination services for the GTST+ Scholarship Exam - we do not sell, ship, or deliver
            any physical products or merchandise.
          </p>

          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "15px" }}>
            Because there is nothing physical to send back, the concepts of <strong>return</strong>,{" "}
            <strong>replacement</strong>, or <strong>exchange</strong> that typically apply to
            e-commerce purchases are <strong>not applicable</strong> to any service on this website,
            including exam registration, digital assessments, hall tickets, certificates, and
            scholarship disbursement.
          </p>

          <h2 style={{ color: "#062B54", fontSize: "clamp(20px, 2.2vw, 24px)", marginTop: "30px", marginBottom: "12px" }}>
            What About Cancellations or Refunds?
          </h2>
          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "15px" }}>
            If you wish to cancel your registration, you may do so at any time before completing
            payment simply by not proceeding to the payment step - no fee is charged until payment
            is made. Once a registration payment is successfully completed, it cannot be
            cancelled, but it may qualify for a refund in specific circumstances (such as a
            duplicate charge or a verified technical failure).
          </p>
          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "25px" }}>
            For details on when a payment is eligible for a refund, how to request one, and how
            long processing takes, please see our{" "}
            <Link to="/refund-policy" style={{ color: "#E91E63" }}>Refund Policy</Link>.
          </p>

          <div style={{
            marginTop: "40px",
            padding: "clamp(15px, 2vw, 20px)",
            background: "#f8f9fa",
            borderRadius: "8px",
            borderLeft: "4px solid #062B54"
          }}>
            <p style={{ margin: 0, fontSize: "clamp(13px, 1.1vw, 15px)", color: "#666" }}>
              <strong>Questions?</strong> If you have any questions about registration or
              cancellations, please contact us at{" "}
              <a href="mailto:support@givelaurelsfoundation.org" style={{ color: "#E91E63", textDecoration: "none" }}>
                support@givelaurelsfoundation.org
              </a>
            </p>
          </div>
        </div>
      </div>

      {/* Back to Home Link */}
      <div style={{ maxWidth: "1200px", margin: "0 auto 50px", padding: "0 20px", textAlign: "center" }}>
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
          .return-content {
            padding: 0 5px !important;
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

export default ReturnPolicy;
