// RefundPolicy.js
import React from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { breadcrumbSchema } from '../seo/siteConfig';

const RefundPolicy = () => {
  return (
    <div style={{ minHeight: "100vh", background: "#fff", paddingTop: "124px" }}>
      <Seo
        title="Refund Policy — Give Laurels Foundation of India"
        description="Refund eligibility, non-refundable circumstances, how to request a refund and processing timelines for GTST+ Scholarship Exam registration fees."
        path="/refund-policy"
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Refund Policy', path: '/refund-policy' },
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
          Refund Policy
        </h1>
        <nav aria-label="breadcrumb">
          <span style={{ fontSize: "clamp(14px, 2vw, 22px)", fontWeight: "400" }}>
            <Link to="/" style={{ color: '#fff', textDecoration: 'none' }}>Home</Link> / Refund Policy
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
        <div className="refund-content">
          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "25px" }}>
            This Refund Policy applies to registration fees paid for the GTST+ Scholarship Exam
            conducted by Give Laurels Foundation of India. By completing registration and payment,
            you agree to the terms below.
          </p>

          <h2 style={{ color: "#062B54", fontSize: "clamp(20px, 2.2vw, 24px)", marginTop: "10px", marginBottom: "12px" }}>
            1. Eligibility for Refunds
          </h2>
          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "10px" }}>
            A refund will be considered only in the following circumstances:
          </p>
          <ul style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "20px", paddingLeft: "22px" }}>
            <li>The registration fee was deducted more than once for the same application (duplicate payment).</li>
            <li>Payment was deducted from your account but the registration was not confirmed, due to a verified technical or payment-gateway failure.</li>
            <li>The GTST+ Scholarship Exam is cancelled outright by Give Laurels Foundation of India (as opposed to postponed or rescheduled).</li>
          </ul>

          <h2 style={{ color: "#062B54", fontSize: "clamp(20px, 2.2vw, 24px)", marginTop: "10px", marginBottom: "12px" }}>
            2. Non-Refundable Circumstances
          </h2>
          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "10px" }}>
            As stated in our Terms &amp; Conditions, the registration fee (₹99 for Government
            school students, ₹299 for Private school students) is <strong>non-refundable</strong> once
            registration is successfully confirmed, including in cases where:
          </p>
          <ul style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "20px", paddingLeft: "22px" }}>
            <li>The student changes their mind after successfully registering.</li>
            <li>Incorrect information was submitted by the student or parent/guardian during registration.</li>
            <li>The student does not appear for the examination on the scheduled date.</li>
            <li>The registration is disqualified due to false or unverifiable information.</li>
            <li>The exam is postponed or rescheduled rather than cancelled - registration remains valid for the rescheduled date.</li>
          </ul>

          <h2 style={{ color: "#062B54", fontSize: "clamp(20px, 2.2vw, 24px)", marginTop: "10px", marginBottom: "12px" }}>
            3. How to Request a Refund
          </h2>
          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "20px" }}>
            If your situation matches one of the eligible cases above, submit a request within{" "}
            <strong>7 days</strong> of the payment date via our{" "}
            <Link to="/contact-us" style={{ color: "#E91E63" }}>Contact Us</Link> page or by emailing{" "}
            <a href="mailto:support@givelaurelsfoundation.org" style={{ color: "#E91E63" }}>
              support@givelaurelsfoundation.org
            </a>. Please include your Registration ID, the Aadhaar/mobile number used at registration,
            the transaction ID, and a brief description of the issue.
          </p>

          <h2 style={{ color: "#062B54", fontSize: "clamp(20px, 2.2vw, 24px)", marginTop: "10px", marginBottom: "12px" }}>
            4. Processing Timeline
          </h2>
          <p style={{ fontSize: "clamp(14px, 1.2vw, 16px)", marginBottom: "20px" }}>
            Eligible refund requests are reviewed within <strong>3–5 business days</strong>. Once
            approved, the amount is credited back to the original payment method within{" "}
            <strong>7–10 business days</strong>, subject to your bank or payment provider's own
            processing timelines. You will be notified by email/SMS once a decision is made.
          </p>

          <div style={{
            marginTop: "40px",
            padding: "clamp(15px, 2vw, 20px)",
            background: "#f8f9fa",
            borderRadius: "8px",
            borderLeft: "4px solid #062B54"
          }}>
            <p style={{ margin: 0, fontSize: "clamp(13px, 1.1vw, 15px)", color: "#666" }}>
              <strong>Questions?</strong> If you have any questions about a payment or refund,
              please contact us at{" "}
              <a href="mailto:support@givelaurelsfoundation.org" style={{ color: "#E91E63", textDecoration: "none" }}>
                support@givelaurelsfoundation.org
              </a>. For our policy on cancellations, see the{" "}
              <Link to="/return-policy" style={{ color: "#E91E63" }}>Return Policy</Link>.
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
          .refund-content {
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

export default RefundPolicy;
