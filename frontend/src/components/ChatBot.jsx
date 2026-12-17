import React, { useState, useEffect, useRef } from 'react';
import { EXAM_SCHEDULE } from '../config/examSchedule';

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  // Date.now() can collide if two messages get created within the same
  // millisecond (fast double-send) - a monotonic counter can't.
  const nextMessageIdRef = useRef(2);

  // Check if mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Initial greeting message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: 1,
          text: "👋 Welcome to GTST+ Assistant!\n\nI can help you with:\n\n✅ Registration Process\n✅ Exam Dates & Pattern\n✅ Eligibility Criteria (Class 6-9)\n✅ Scholarship Details (Up to ₹1,00,000)\n✅ Fee Information (₹99/₹299)\n✅ Hall Ticket Download\n✅ Results & Certificates\n✅ Payment Issues\n✅ Technical Support\n\nWhat would you like to know?",
          sender: 'bot',
          timestamp: new Date()
        }
      ]);
    }
  }, [messages.length]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Close chat when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (chatContainerRef.current && !chatContainerRef.current.contains(event.target) && isOpen) {
        if (!event.target.closest('.chat-toggle-btn')) {
          setIsOpen(false);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // FAQ Responses (EXACT CONTENT PRESERVED)
  const faqResponses = {
    'how to register': "📝 How to Register for GTST+ 2026:\n\nStep-by-Step Process:\n1️⃣ Click 'Register Now' button on homepage\n2️⃣ Fill student basic details (Name, DOB, Class)\n3️⃣ Enter parent/guardian information\n4️⃣ Provide school name and address\n5️⃣ Select your state and district\n6️⃣ Upload passport size photo (max 2MB)\n7️⃣ Upload Aadhaar card (front & back)\n8️⃣ Accept Terms & Conditions\n9️⃣ Verify OTP sent to your email\n🔟 Complete payment (₹99/₹299)\n1️⃣1️⃣ Download Hall Ticket\n\n⏱️ Total time: 5-7 minutes\n📧 OTP sent to EMAIL, not SMS",
    
    'registration fee': "💰 Registration Fee Structure:\n\nGovernment School Students:\n• Exam Fee: ₹99 (Inclusive of GST)\n• Special concession for government schools\n\nPrivate School Students:\n• Exam Fee: ₹299 (Inclusive of GST)\n\nPayment Methods Accepted:\n✅ Credit Card\n✅ Debit Card\n✅ UPI (Google Pay, PhonePe, Paytm)\n✅ Net Banking\n✅ Wallet (Paytm, Amazon Pay)\n\n⚠️ Fee is non-refundable under normal circumstances",
    
    'last date': `⏰ Important Deadlines:\n\n📌 Registration Deadline: ${EXAM_SCHEDULE.registrationCloses} (11:59 PM)\n📌 Mock Exam 1: ${EXAM_SCHEDULE.mockExam1}\n📌 Final Exam: ${EXAM_SCHEDULE.finalExam}\n📌 Exam Time: 10:00 AM - 11:00 AM\n📌 Result Declaration: Within 30 days after exam\n\n⚠️ Don't wait until last moment! Register early to avoid technical issues.`,
    
    'hall ticket': "🎫 How to Download Hall Ticket:\n\nStep-by-Step Process:\n\n1️⃣ Go to Exam Details page\n2️⃣ Click on 'Download Admit Card' button\n3️⃣ You will be redirected to Hall Ticket Login page\n4️⃣ Enter your credentials:\n   • Registration ID (e.g., TG26ADB600001)\n   • Mobile Number (10-digit registered mobile)\n   • Date of Birth (YYYY-MM-DD format)\n5️⃣ Click 'Download Hall Ticket' button\n6️⃣ Your hall ticket will be displayed\n7️⃣ Click 'Download PDF' to save your hall ticket\n\nImportant Notes:\n✅ Hall ticket is available only for successfully registered and paid students\n✅ Payment status must be 'SUCCESSFUL'\n✅ Registration ID is sent to your registered email after payment\n✅ Keep your hall ticket safe for exam day\n✅ Hall ticket contains your exam link and credentials\n\nTroubleshooting:\n❌ Can't login? Check your Registration ID, Mobile, DOB\n❌ Payment pending? Complete payment first\n❌ Forgot Registration ID? Check your email or call support\n\n📞 Need help? Call +91 9347823942",
    
    'exam pattern': `📊 GTST+ Exam Pattern 2026:\n\nExam Schedule:\n📅 Mock Exam 1: ${EXAM_SCHEDULE.mockExam1}\n📅 Final Exam: ${EXAM_SCHEDULE.finalExam}\n⏰ Time: 10:00 AM - 11:00 AM\n⏱️ Duration: 60 Minutes\n📝 Total Questions: 120 MCQs\n⭐ Maximum Marks: 120\n\nSubject-wise Distribution:\n• Mathematics: 30 Questions (30 Marks)\n• Science: 30 Questions (30 Marks)\n• English: 30 Questions (30 Marks)\n• Reasoning: 30 Questions (30 Marks)\n\nMarking Scheme:\n✅ +1 Mark for each correct answer\n❌ No negative marking\n\nSyllabus: Based on NCERT curriculum for respective classes (6, 7, 8, 9)`,
    
    'eligibility': "✅ Eligibility Criteria:\n\nClass Requirements:\n• Currently studying in Class 6, 7, 8, or 9\n\nNationality:\n• Indian citizen\n\nMedium:\n• English medium (Primary)\n\nDocuments Required:\n• Recent passport size photograph\n• Aadhaar card (for verification)\n• School ID card (optional)\n\nNote: Students from both Government and Private schools can apply.\n\nScholarship Awards:\n🏆 South India Level: Up to ₹1,00,000\n🏆 State Level: Up to ₹50,000\n🏆 District Level: Up to ₹25,000\n\nAll participants receive e-certificate!",
    
    'scholarship': "🏆 Scholarship Awards:\n\nPrize Structure:\n\nSouth India Level (Top 10):\n🥇 1st Prize: ₹1,00,000 + Trophy + Certificate\n🥈 2nd Prize: ₹75,000 + Trophy + Certificate\n🥉 3rd Prize: ₹50,000 + Trophy + Certificate\n🏅 4th-10th: ₹25,000 + Certificate\n\nState Level (Top 5 per state):\n• 1st: ₹50,000 + Trophy + Certificate\n• 2nd: ₹30,000 + Certificate\n• 3rd-5th: ₹15,000 + Certificate\n\nDistrict Level (Top 3 per district):\n• 1st: ₹25,000 + Certificate\n• 2nd: ₹15,000 + Certificate\n• 3rd: ₹10,000 + Certificate\n\nAll Participants:\n🎓 E-Certificate of Participation\n\n⚠️ Scholarships awarded based on merit and exam performance!",
    
    'payment failed': "⚠️ Payment Failed? Here's what to do:\n\nCommon Issues & Solutions:\n\n1️⃣ Insufficient Balance\n   → Ensure sufficient funds in account\n\n2️⃣ Bank Server Error\n   → Wait 5 minutes and try again\n   → Use alternate payment method\n\n3️⃣ OTP Timeout\n   → Request new OTP\n   → Complete within 60 seconds\n\n4️⃣ Technical Glitch\n   → Clear browser cache\n   → Try incognito/private mode\n   → Use different browser\n\nWhat happens if payment fails?\n✅ Money will be refunded within 7-10 days\n✅ Registration not completed until payment success\n✅ You can retry payment immediately\n\nNeed help? Contact support:\n📞 +91 9347823942\n✉️ info@givelaurelsfoundation.com",
    
    'technical support': "💻 Technical Support:\n\nSystem Requirements:\n🌐 Browser: Chrome, Firefox, Edge (latest version)\n📱 Device: Desktop, Laptop, Tablet, or Smartphone\n🔌 Internet: Stable connection (WiFi/4G/5G)\n🎥 Camera: Functional webcam (for proctoring)\n\nCommon Issues:\n• Page not loading? Clear cache & cookies\n• Camera not working? Check browser permissions\n• Slow loading? Use wired connection\n• OTP not received? Check spam folder\n\nExam Day Tips:\n✅ Login 15 minutes before exam\n✅ Don't refresh during exam\n✅ Don't switch tabs (monitored)\n✅ Keep mobile nearby for OTP\n\n📞 24/7 Support: +91 9347823942\n✉️ Email: support@gtstscholarship.com",
    
    'contact': "📞 Contact Information:\n\nGive Laurels Foundation of India\n\n📍 Office Address:\n#306, SPACE TREE, HUDA TECHNO ENCLAVE,\nBESIDE RAIDURG METRO STATION,\nHI TECH CITY, MADHAPUR,\nHYDERABAD - 500 081\n\n📞 Phone Support:\n• +91 9347823942\n• +91 9347823943\n\n✉️ Email:\n• info@givelaurelsfoundation.com\n• support@gtstscholarship.com\n\n⏰ Support Hours:\nMonday - Saturday: 10:00 AM - 6:00 PM\nSunday: Closed\n\n🌐 Website: www.gtstscholarship.com",
    
    'default': "Thank you for reaching out! I'm here to help with:\n\n📝 Registration - Process, fees, documents\n✅ Eligibility - Class 6-9 details\n📅 Exam - Date, pattern, syllabus\n🎫 Hall Ticket - Download instructions\n🏆 Scholarships - Amounts up to ₹1,00,000\n💰 Payments - Methods, failures, refunds\n💻 Technical - Browser, camera, support\n📞 Contact - Phone, email, address\n\nTry asking:\n• 'How to register for GTST+?'\n• 'How to download hall ticket?'\n• 'What is the exam pattern?'\n• 'Am I eligible for Class 8?'\n• 'Scholarship details please'\n• 'Payment failed what to do?'\n\nOr call +91 9347823942 for immediate assistance!",
    
    'greeting': "👋 Hello! Welcome to GTST+ Scholarship 2026!\n\nI'm your virtual assistant. Here's what I can help with:\n\n✅ Registration Process (Step-by-step)\n✅ Eligibility (Class 6-9 details)\n✅ Exam Pattern & Syllabus\n✅ Scholarships (Up to ₹1,00,000)\n✅ Hall Ticket Download (Step-by-step guide)\n✅ Fee & Payment (₹99/₹299)\n✅ Technical Support\n✅ Contact Information\n\nPopular Questions:\n• How to register?\n• How to download hall ticket?\n• What is last date?\n• Exam pattern please\n• Scholarship amount?\n• Payment failed\n\nWhat would you like to know today? 🎓",
    
    'thank you': `You're welcome! 🤗\n\nIs there anything else I can help with?\n\n📌 Quick Reminders:\n• Registration deadline: ${EXAM_SCHEDULE.registrationCloses}\n• Mock Exam 1: ${EXAM_SCHEDULE.mockExam1}\n• Final Exam: ${EXAM_SCHEDULE.finalExam}\n• Scholarship up to ₹1,00,000\n• Download hall ticket after payment\n\n📞 Need more help? Call +91 9347823942\n\nGood luck with your exam preparation! 🎓\n\nKeep learning, keep growing! 🌟`
  };

  // Keyword mapping
  const keywordMap = {
    'register': 'how to register',
    'registration': 'how to register',
    'apply': 'how to register',
    'fee': 'registration fee',
    'cost': 'registration fee',
    'price': 'registration fee',
    'last date': 'last date',
    'deadline': 'last date',
    'hall ticket': 'hall ticket',
    'admit card': 'hall ticket',
    'download hall ticket': 'hall ticket',
    'how to download': 'hall ticket',
    'get hall ticket': 'hall ticket',
    'exam pattern': 'exam pattern',
    'pattern': 'exam pattern',
    'syllabus': 'exam pattern',
    'eligibility': 'eligibility',
    'eligible': 'eligibility',
    'scholarship': 'scholarship',
    'prize': 'scholarship',
    'award': 'scholarship',
    'payment failed': 'payment failed',
    'payment issue': 'payment failed',
    'technical': 'technical support',
    'camera': 'technical support',
    'browser': 'technical support',
    'contact': 'contact',
    'phone': 'contact',
    'email': 'contact',
    'address': 'contact',
    'help': 'default',
    'support': 'default'
  };

  const getResponse = (message) => {
    const lowerMsg = message.toLowerCase();
    
    if (lowerMsg.match(/^(hi|hello|hey|namaste|good morning|good afternoon|good evening|hola)/)) {
      return faqResponses.greeting;
    }
    
    if (lowerMsg.match(/thank|thanks|ty|tq|thank you|thx|thankyou/)) {
      return faqResponses['thank you'];
    }
    
    if (lowerMsg.includes('hall ticket') || lowerMsg.includes('admit card') || 
        (lowerMsg.includes('download') && lowerMsg.includes('ticket')) ||
        (lowerMsg.includes('how') && lowerMsg.includes('download'))) {
      return faqResponses['hall ticket'];
    }
    
    for (const [keyword, responseKey] of Object.entries(keywordMap)) {
      if (lowerMsg.includes(keyword)) {
        return faqResponses[responseKey] || faqResponses.default;
      }
    }
    
    return faqResponses.default;
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;
    
    const userMessage = {
      id: nextMessageIdRef.current++,
      text: inputMessage,
      sender: 'user',
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');

    setIsTyping(true);

    setTimeout(() => {
      const botResponse = getResponse(userMessage.text);
      const botMessage = {
        id: nextMessageIdRef.current++,
        text: botResponse,
        sender: 'bot',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);
      setIsTyping(false);
    }, 400);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (timestamp) => {
    return timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const quickActionChips = [
    { label: '📝 Registration', action: 'Registration' },
    { label: '🎫 Hall Ticket', action: 'Hall Ticket' },
    { label: '✅ Eligibility', action: 'Eligibility' },
    { label: '📊 Exam Pattern', action: 'Exam Pattern' },
    { label: '🏆 Scholarship', action: 'Scholarship' },
    { label: '💰 Fee Details', action: 'Registration Fee' },
    { label: '📞 Contact Us', action: 'Contact' },
    { label: '💻 Tech Support', action: 'Technical Support' }
  ];

  return (
    <>
      {/* FLOATING ACTION TOGGLE BUTTON */}
      <button
        className="chat-toggle-btn"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle GTST+ Support Assistant"
        style={{
          position: 'fixed',
          bottom: isMobile ? '76px' : '28px',
          right: isMobile ? '16px' : '28px',
          width: '58px',
          height: '58px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
          border: '2px solid rgba(255, 255, 255, 0.4)',
          cursor: 'pointer',
          boxShadow: '0 10px 30px rgba(37, 99, 235, 0.45), 0 2px 8px rgba(0,0,0,0.15)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
        }}
      >
        {isOpen ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        ) : (
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
            <span style={{
              position: 'absolute',
              top: '-6px',
              right: '-6px',
              width: '12px',
              height: '12px',
              backgroundColor: '#10b981',
              borderRadius: '50%',
              border: '2px solid #ffffff'
            }} />
          </div>
        )}
      </button>

      {/* ULTRA MODERN CHAT WINDOW */}
      {isOpen && (
        <div 
          ref={chatContainerRef}
          className="chat-window-glass"
          style={{
            position: 'fixed',
            bottom: isMobile ? '138px' : '96px',
            right: isMobile ? '12px' : '28px',
            width: isMobile ? 'calc(100vw - 24px)' : '380px',
            maxWidth: '400px',
            height: isMobile ? '480px' : '560px',
            maxHeight: 'calc(100vh - 120px)',
            background: '#ffffff',
            borderRadius: '24px',
            boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.28), 0 0 1px 1px rgba(0,0,0,0.05)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            zIndex: 1000,
            animation: 'chatSlideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
            fontFamily: "'Outfit', 'Plus Jakarta Sans', system-ui, sans-serif"
          }}
        >
          {/* HEADER SECTION */}
          <div style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
            color: '#ffffff',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.15)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                position: 'relative',
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
              }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="10" rx="2" />
                  <circle cx="12" cy="5" r="2" />
                  <path d="M12 7v4" />
                  <line x1="8" y1="16" x2="8" y2="16" />
                  <line x1="16" y1="16" x2="16" y2="16" />
                </svg>
                <span style={{
                  position: 'absolute',
                  bottom: '-2px',
                  right: '-2px',
                  width: '11px',
                  height: '11px',
                  backgroundColor: '#10b981',
                  borderRadius: '50%',
                  border: '2px solid #0f172a'
                }} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700, color: '#ffffff', letterSpacing: '-0.01em' }}>
                  GTST+ AI Assistant
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                  <span style={{
                    display: 'inline-block',
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: '#34d399'
                  }} />
                  <span style={{ fontSize: '0.74rem', color: '#94a3b8', fontWeight: 500 }}>
                    Online • Instant Support
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: 'none',
                color: '#ffffff',
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'}
            >
              ✕
            </button>
          </div>

          {/* QUICK ACTION CHIPS */}
          <div className="quick-chips-scroll" style={{
            padding: '10px 14px',
            background: '#f8fafc',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            gap: '8px',
            overflowX: 'auto',
            whiteSpace: 'nowrap',
            flexShrink: 0
          }}>
            {quickActionChips.map((chip) => (
              <button
                key={chip.label}
                onClick={() => {
                  setInputMessage(chip.action);
                  handleSendMessage();
                }}
                style={{
                  padding: '6px 14px',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '30px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: '#1e293b',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
                  flexShrink: 0
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#1e3a8a';
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.borderColor = '#1e3a8a';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#ffffff';
                  e.currentTarget.style.color = '#1e293b';
                  e.currentTarget.style.borderColor = '#cbd5e1';
                }}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* MESSAGES CONVERSATION AREA */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            background: '#f1f5f9'
          }}>
            {messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  display: 'flex',
                  justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  animation: 'msgFade 0.25s ease'
                }}
              >
                <div style={{
                  maxWidth: '84%',
                  padding: '12px 16px',
                  borderRadius: msg.sender === 'user' ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                  background: msg.sender === 'user' 
                    ? 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)' 
                    : '#ffffff',
                  color: msg.sender === 'user' ? '#ffffff' : '#1e293b',
                  boxShadow: msg.sender === 'user' 
                    ? '0 4px 14px rgba(37, 99, 235, 0.25)' 
                    : '0 4px 14px rgba(15, 23, 42, 0.05)',
                  border: msg.sender === 'user' ? 'none' : '1px solid #e2e8f0',
                  wordBreak: 'break-word',
                  borderLeft: msg.sender === 'bot' ? '3px solid #2563eb' : undefined
                }}>
                  <div style={{ 
                    whiteSpace: 'pre-wrap', 
                    fontSize: '0.86rem', 
                    lineHeight: '1.6',
                    fontWeight: 400
                  }}>
                    {msg.text}
                  </div>
                  <div style={{
                    fontSize: '0.68rem',
                    marginTop: '6px',
                    opacity: 0.65,
                    textAlign: msg.sender === 'user' ? 'right' : 'left',
                    fontWeight: 500
                  }}>
                    {formatTime(msg.timestamp)}
                  </div>
                </div>
              </div>
            ))}
            
            {/* TYPING INDICATOR */}
            {isTyping && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div style={{
                  background: '#ffffff',
                  padding: '10px 16px',
                  borderRadius: '18px 18px 18px 4px',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)'
                }}>
                  <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, marginRight: '4px' }}>AI is typing</span>
                  <span className="dot-bounce" style={{ animationDelay: '0s' }}>●</span>
                  <span className="dot-bounce" style={{ animationDelay: '0.2s' }}>●</span>
                  <span className="dot-bounce" style={{ animationDelay: '0.4s' }}>●</span>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* INPUT COMPOSER AREA */}
          <div style={{
            padding: '12px 16px',
            background: '#ffffff',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexShrink: 0
          }}>
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your query..."
              rows="1"
              style={{
                flex: 1,
                padding: '10px 16px',
                border: '1.5px solid #cbd5e1',
                borderRadius: '24px',
                resize: 'none',
                fontFamily: 'inherit',
                fontSize: '0.86rem',
                color: '#0f172a',
                outline: 'none',
                maxHeight: '90px',
                minHeight: '38px',
                background: '#f8fafc',
                transition: 'all 0.2s ease'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#2563eb';
                e.currentTarget.style.background = '#ffffff';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = '#cbd5e1';
                e.currentTarget.style.background = '#f8fafc';
              }}
            />
            <button
              onClick={handleSendMessage}
              disabled={!inputMessage.trim()}
              aria-label="Send Message"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: !inputMessage.trim() ? '#cbd5e1' : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                border: 'none',
                cursor: !inputMessage.trim() ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: !inputMessage.trim() ? 'none' : '0 4px 12px rgba(37, 99, 235, 0.4)',
                transition: 'all 0.3s ease'
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>

          {/* FOOTER CALL-OUT */}
          <div style={{
            padding: '6px 12px',
            textAlign: 'center',
            fontSize: '0.7rem',
            color: '#64748b',
            background: '#f8fafc',
            borderTop: '1px solid #f1f5f9',
            fontWeight: 500,
            flexShrink: 0
          }}>
            📞 Need immediate assistance? Call <strong style={{ color: '#1e3a8a' }}>+91 9347823942</strong> (10 AM - 6 PM)
          </div>
        </div>
      )}

      {/* CUSTOM ANIMATION STYLES */}
      <style>{`
        @keyframes chatSlideIn {
          from {
            opacity: 0;
            transform: translateY(24px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        
        @keyframes msgFade {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .dot-bounce {
          display: inline-block;
          font-size: 8px;
          color: #2563eb;
          animation: dotBounce 1.4s infinite ease-in-out;
        }

        @keyframes dotBounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
          40% { transform: translateY(-4px); opacity: 1; }
        }

        .quick-chips-scroll::-webkit-scrollbar {
          height: 3px;
        }
        
        .quick-chips-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        
        .quick-chips-scroll::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }
      `}</style>
    </>
  );
};

export default ChatBot;