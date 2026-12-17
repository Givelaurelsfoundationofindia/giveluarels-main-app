// src/pages/Register.jsx
import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axiosInstance, {
  getFrontendUrl,
} from "../services/axiosConfig";
import debounce from 'lodash/debounce';
import { devLog, devWarn, devError } from '../utils/logger';
import { formatDob } from '../utils/dateUtils';

const Register = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(0);
  const [toast, setToast] = useState({ show: false, message: '', isError: false });
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [aadhaarPreview, setAadhaarPreview] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingAadhaar, setUploadingAadhaar] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touchedFields, setTouchedFields] = useState({});
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [studentName, setStudentName] = useState('');
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [isTabSwitching, setIsTabSwitching] = useState(false);
  const [sessionTimeout, setSessionTimeout] = useState(false);
  const toastTimeoutRef = useRef(null);
  const sessionTimeoutRef = useRef(null);
  const hasResumedRef = useRef(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const [paymentFailed, setPaymentFailed] = useState(false);
  const receiptRef = useRef(null);

  const [formData, setFormData] = useState({
    registrationId: '',
    aadhaarNumber: '',
    fullName: '',
    gender: '',
    dob: '',
    studentClass: '',
    parentName: '',
    mobile: '',
    email: '',
    referralNumber: '',
    schoolType: '',
    schoolName: '',
    schoolAddress: '',
    cityVillage: '',
    state: '',
    district: '',
    pincode: '',
    medium: 'English',
    declaration: false,
    termsAccepted: false,
    photoUrl: '',
    aadhaarUrl: '',
    txnid: '',
    amount: 0,
    paymentStatus: '',
    easepayId: '',
    stepCompleted: {
      basic: false,
      documents: false,
      payment: false
    }
  });

  const districtsData = {
    "Andhra Pradesh": ["Ananthapuramu", "Sri Sathya Sai", "Chittoor", "Tirupati", "YSR Kadapa", "Annamayya", "Nellore", "Kurnool", "Nandyal", "Prakasam", "Bapatla", "Palnadu", "Guntur", "Krishna", "NTR", "Eluru", "West Godavari", "East Godavari", "Kakinada", "Konaseema", "Visakhapatnam", "Anakapalli", "Vizianagaram", "Srikakulam", "Alluri Sitharama Raju", "Parvathipuram Manyam"],
    "Telangana": ["Adilabad", "Bhadradri Kothagudem", "Hanamkonda", "Hyderabad", "Jagtial", "Jangaon", "Jayashankar Bhupalpally", "Jogulamba Gadwal", "Kamareddy", "Karimnagar", "Khammam", "Komaram Bheem Asifabad", "Mahabubabad", "Mahabubnagar", "Mancherial", "Medak", "Medchal Malkajgiri", "Mulugu", "Nagarkurnool", "Nalgonda", "Narayanpet", "Nirmal", "Nizamabad", "Peddapalli", "Rajanna Sircilla", "Rangareddy", "Sangareddy", "Siddipet", "Suryapet", "Vikarabad", "Wanaparthy", "Warangal", "Yadadri Bhuvanagiri"],
    "Kerala": ["Thiruvananthapuram", "Kollam", "Pathanamthitta", "Alappuzha", "Kottayam", "Idukki", "Ernakulam", "Thrissur", "Palakkad", "Malappuram", "Kozhikode", "Wayanad", "Kannur", "Kasaragod"],
    "Tamil Nadu": ["Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri", "Dindigul", "Erode", "Kallakurichi", "Kanchipuram", "Kanyakumari", "Karur", "Krishnagiri", "Madurai", "Mayiladuthurai", "Nagapattinam", "Namakkal", "Nilgiris", "Perambalur", "Pudukkottai", "Ramanathapuram", "Ranipet", "Salem", "Sivaganga", "Tenkasi", "Thanjavur", "Theni", "Thoothukkudi", "Tiruchirappalli", "Tirunelveli", "Tirupathur", "Tiruppur", "Tiruvallur", "Tiruvannamalai", "Tiruvarur", "Vellore", "Viluppuram", "Virudhunagar"],
    "Karnataka": ["Bagalkot", "Ballari", "Belagavi", "Bengaluru Rural", "Bengaluru Urban", "Bidar", "Chamarajanagar", "Chikballapur", "Chikkamagaluru", "Chitradurga", "Dakshina Kannada", "Davangere", "Dharwad", "Gadag", "Hassan", "Haveri", "Kalaburagi", "Kodagu", "Kolar", "Koppal", "Mandya", "Mysuru", "Raichur", "Ramanagara", "Shivamogga", "Tumakuru", "Udupi", "Uttara Kannada", "Vijayapura", "Yadgir"]
  };

  // ============================================
  // HELPER FUNCTIONS
  // ============================================

  const cleanMobileNumber = useCallback((mobile) => {
    if (!mobile) return '';
    return mobile.replace(/\D/g, '').slice(0, 10);
  }, []);

  const sanitizeInput = useCallback((value) => {
    if (typeof value !== 'string') return value;
    return value.replace(/[<>]/g, '');
  }, []);

  // Payment links opened inside an app's built-in browser (Instagram,
  // Facebook, Snapchat, WeChat, etc. — as opposed to Chrome/Safari) often
  // fail to complete the Easebuzz redirect: the checkout page loads but the
  // in-app WebView blocks the third-party context the gateway needs, so the
  // student never gets a real transaction and sees a generic gateway error.
  // We can't force our way out of that sandbox, so just warn before they pay.
  const isInAppBrowser = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /FBAN|FBAV|Instagram|Line\/|WeChat|MicroMessenger|Snapchat|Twitter|TikTok/i.test(navigator.userAgent || '');
  }, []);

  const showToast = useCallback((message, isError = false) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToast({ show: true, message, isError });
    toastTimeoutRef.current = setTimeout(() => {
      setToast({ show: false, message: '', isError: false });
    }, 4000);
  }, []);

  const getFeeAmount = useCallback((schoolType) => {
    if (!schoolType) return 99;
    const lowerType = schoolType.toLowerCase();
    if (lowerType.includes('government') || lowerType.includes('govt')) return 99;
    if (lowerType.includes('private')) return 299;
    return 99;
  }, []);

  const isPaymentCompleted = useCallback(() => {
    const status = sessionStorage.getItem('paymentStatus');
    const flag = sessionStorage.getItem('paymentCompleted');
    return flag === 'true' || status === 'SUCCESS' || status === 'success' ||
           formData.paymentStatus === 'SUCCESS' || formData.paymentStatus === 'success';
  }, [formData.paymentStatus]);

  const apiCallWithRetry = useCallback(async (fn, retries = 3, delay = 1000) => {
    try {
      return await fn();
    } catch (error) {
      if (retries > 0 && error.response?.status >= 500) {
        await new Promise(resolve => setTimeout(resolve, delay));
        return apiCallWithRetry(fn, retries - 1, delay * 2);
      }
      throw error;
    }
  }, []);

  // ============================================
  // SESSION MANAGEMENT
  // ============================================

  const startSessionTimeout = useCallback(() => {
    if (sessionTimeoutRef.current) {
      clearTimeout(sessionTimeoutRef.current);
    }
    if (!paymentCompleted) {
      sessionTimeoutRef.current = setTimeout(() => {
        setSessionTimeout(true);
        showToast("⏰ Your session is about to expire. Please save your progress.", true);
      }, 25 * 60 * 1000);
    }
  }, [paymentCompleted, showToast]);

  useEffect(() => {
    startSessionTimeout();
    return () => {
      if (sessionTimeoutRef.current) {
        clearTimeout(sessionTimeoutRef.current);
      }
    };
  }, [startSessionTimeout]);

  // ============================================
  // CHECK PAYMENT STATUS FROM URL
  // ============================================
  useEffect(() => {
    const params = new URLSearchParams(location.search);

    const paymentStatus = params.get("payment");
    const txnid = params.get("txnid");
    const easepayId = params.get("easepayid");

    if (paymentStatus === "success" && txnid) {
      const updatePayment = async () => {
        try {
          let registrationId = formData.registrationId;
         
          if (!registrationId) {
            registrationId = sessionStorage.getItem('registrationId');
          }
         
          if (!registrationId) {
            registrationId = params.get("udf1") || params.get("registrationId");
          }
         
          if (!registrationId) {
            registrationId = localStorage.getItem('registrationId');
          }

          devLog("💰 Registration ID for payment update:", registrationId);
          devLog("💰 Txnid:", txnid);
          devLog("💰 EasepayId:", easepayId);

          if (!registrationId) {
            devError("❌ No registrationId found! Cannot update payment status.");
            showToast("⚠️ Registration ID not found. Please contact support.", true);
            return;
          }

          devLog("💰 Updating payment status in backend...");

          const response = await axiosInstance.post(
            "/payment/update-status",
            {
              registrationId: registrationId,
              txnid: txnid,
              paymentStatus: "SUCCESS",
              easepayId: easepayId || ""
            }
          );

          devLog("✅ Payment status update response:", response.data);

          if (response.data.success) {
            setPaymentCompleted(true);

            sessionStorage.setItem("paymentCompleted", "true");
            sessionStorage.setItem("paymentStatus", "SUCCESS");
            sessionStorage.setItem("txnid", txnid);

            showToast("✅ Payment successful! Your registration is complete.", false);

            try {
              const receiptResponse = await axiosInstance.get(`/payment/details/${txnid}`);
              if (receiptResponse.data.success) {
                setReceiptData(receiptResponse.data.data);
                setShowReceipt(true);
              }
            } catch (receiptError) {
              devError("❌ Failed to fetch receipt:", receiptError);
            }
          } else {
            devError("❌ Payment update failed:", response.data);
            showToast("⚠️ Payment verification failed. Please contact support.", true);
          }

        } catch (error) {
          devError("❌ Failed to update payment status:", error);
          showToast("⚠️ Failed to verify payment. Please contact support.", true);
        }
      };

      updatePayment();
    }
  }, [location.search]);

  // ============================================
  // CHECK FOR EXISTING PAYMENT
  // ============================================

  const checkExistingPayment = useCallback(() => {
    if (isPaymentCompleted()) {
      setPaymentCompleted(true);
      showToast("✅ Your registration is already complete. Redirecting to dashboard...", false);
      setTimeout(() => navigate('/student/dashboard'), 2000);
      return true;
    }
    return false;
  }, [isPaymentCompleted, navigate, showToast]);

  // ============================================
  // AUTO-RESUME APPLICATION ON LOAD
  // ============================================

  const resumeApplication = useCallback(async () => {
    if (hasResumedRef.current) {
      devLog('ℹ️ Application already resumed, skipping...');
      return;
    }
   
    setIsLoading(true);
   
    if (checkExistingPayment()) {
      setIsLoading(false);
      return;
    }

    try {
      const aadhaarNumber = sessionStorage.getItem('aadhaarNumber') || sessionStorage.getItem('studentAadhaar');
      const mobileNumber = sessionStorage.getItem('studentMobile');
     
      devLog('🔄 Auto-resuming application for Aadhaar:', aadhaarNumber);
     
      if (!aadhaarNumber) {
        devLog('ℹ️ No Aadhaar found in session, checking for signup name');
        const signupName = sessionStorage.getItem('studentName');
        if (signupName) {
          setStudentName(signupName);
          setFormData(prev => ({ ...prev, fullName: signupName }));
          showToast("🆕 Welcome! Please complete your registration.", false);
        }
        setIsLoading(false);
        return;
      }

      const response = await apiCallWithRetry(() =>
        axiosInstance.post('/registration/check-by-aadhaar', {
          aadhaarNumber: aadhaarNumber,
          mobile: mobileNumber || ''
        })
      );

      if (response.data.success && response.data.data) {
        const existingData = response.data.data;
        devLog('📋 Found existing registration data:', existingData);
       
        if (existingData.paymentStatus === 'SUCCESS' || existingData.paymentStatus === 'success' || existingData.stepCompletedPayment) {
          setPaymentCompleted(true);
          sessionStorage.setItem('paymentCompleted', 'true');
          sessionStorage.setItem('paymentStatus', 'SUCCESS');
          showToast("✅ Your registration is already complete. Redirecting to dashboard...", false);
          setTimeout(() => navigate('/student/dashboard'), 2000);
          setIsLoading(false);
          return;
        }
       
        const fullName = existingData.fullName ||
                        `${existingData.firstName || ''} ${existingData.middleName || ''} ${existingData.lastName || ''}`.trim() ||
                        sessionStorage.getItem('studentName') || 'Student';
        setStudentName(fullName);
       
        setFormData({
          registrationId: existingData.registrationId || '',
          aadhaarNumber: existingData.aadhaarNumber || aadhaarNumber,
          fullName: fullName,
          gender: existingData.gender || '',
          dob: existingData.dob || sessionStorage.getItem('studentDob') || '',
          studentClass: existingData.studentClass ? String(existingData.studentClass) : '',
          parentName: existingData.parentName || '',
          mobile: existingData.mobile || mobileNumber || '',
          email: existingData.email || '',
          referralNumber: existingData.referralNumber || '',
          schoolType: existingData.schoolType || '',
          schoolName: existingData.schoolName || '',
          schoolAddress: existingData.schoolAddress || '',
          cityVillage: existingData.cityVillage || '',
          state: existingData.state || '',
          district: existingData.district || '',
          pincode: existingData.pincode || '',
          medium: existingData.medium || 'English',
          declaration: existingData.declaration || false,
          termsAccepted: existingData.termsAccepted || false,
          photoUrl: existingData.photoUrl || '',
          aadhaarUrl: existingData.aadhaarUrl || '',
          txnid: existingData.txnid || '',
          amount: existingData.amount || 0,
          paymentStatus: existingData.paymentStatus || '',
          easepayId: existingData.easepayId || '',
          stepCompleted: {
            basic: existingData.stepCompletedBasic || false,
            documents: existingData.stepCompletedDocuments || false,
            payment: existingData.stepCompletedPayment || false
          }
        });

        if (existingData.photoUrl) setPhotoPreview(existingData.photoUrl);
        if (existingData.aadhaarUrl) setAadhaarPreview(existingData.aadhaarUrl);

        // The dashboard remounts this form on tab switches, and resumeApplication
        // runs again each time - without this, the same "resume" toast pops back
        // up over and over instead of showing once and clearing.
        const resumeStep = existingData.stepCompletedPayment ? 'payment'
          : existingData.stepCompletedDocuments ? 'documents'
          : existingData.stepCompletedBasic ? 'basic'
          : 'new';
        const resumeToastKey = `resumeToastShown:${existingData.registrationId || aadhaarNumber}:${resumeStep}`;
        const alreadyShownThisSession = sessionStorage.getItem(resumeToastKey) === 'true';

        if (existingData.stepCompletedPayment) {
          setActiveTab(3);
          if (!alreadyShownThisSession) showToast("✅ Your registration is complete. You can view your payment status.", false);
        } else if (existingData.stepCompletedDocuments) {
          setActiveTab(2);
        } else if (existingData.stepCompletedBasic) {
          setActiveTab(0);
          if (!alreadyShownThisSession) showToast("📋 Your details are saved. Please upload documents.", false);
        } else {
          setActiveTab(0);
          if (!alreadyShownThisSession) showToast("🆕 Welcome! Please fill in your details to register.", false);
        }
        sessionStorage.setItem(resumeToastKey, 'true');

        devLog('✅ Application resumed successfully');
      } else {
        const signupName = sessionStorage.getItem('studentName');
        const signupMobile = sessionStorage.getItem('studentMobile');
        const signupAadhaar = sessionStorage.getItem('aadhaarNumber');
        const signupDob = sessionStorage.getItem('studentDob');

        if (signupName) {
          devLog('📋 Filling form with signup data:', { signupName, signupMobile });
          setStudentName(signupName);
          setFormData(prev => ({
            ...prev,
            fullName: signupName,
            mobile: signupMobile || prev.mobile,
            aadhaarNumber: signupAadhaar || prev.aadhaarNumber,
            dob: prev.dob || signupDob || ''
          }));
          showToast("🆕 Welcome! Please complete your registration.", false);
        } else {
          const sessionName = sessionStorage.getItem('studentName');
          if (sessionName) {
            setStudentName(sessionName);
            setFormData(prev => ({ ...prev, fullName: sessionName }));
            showToast("🆕 Welcome! Please complete your registration.", false);
          } else {
            showToast("🆕 Welcome! Please fill in your details to register.", false);
          }
        }
      }
     
      hasResumedRef.current = true;
     
    } catch (error) {
      if (error.response?.status !== 404) {
        devError('❌ Error resuming application:', error);
      }
      const aadhaar = sessionStorage.getItem('aadhaarNumber');
      const name = sessionStorage.getItem('studentName');
      const mobile = sessionStorage.getItem('studentMobile');
      const dobFromSignup = sessionStorage.getItem('studentDob');

      if (aadhaar) {
        setFormData(prev => ({ ...prev, aadhaarNumber: aadhaar, mobile: mobile || '' }));
      }
      if (name) {
        setStudentName(name);
        setFormData(prev => ({ ...prev, fullName: name }));
      }
      if (dobFromSignup) {
        setFormData(prev => ({ ...prev, dob: prev.dob || dobFromSignup }));
      }
     
      if (error.code === 'ERR_NETWORK' || error.message?.includes('network') || error.message?.includes('Network')) {
        showToast("⚠️ Network issue. Please check your connection.", true);
      } else {
        showToast("🆕 Welcome! Please fill in your details to register.", false);
      }
    } finally {
      setIsLoading(false);
    }
  }, [showToast, checkExistingPayment, navigate, apiCallWithRetry]);

  // ============================================
  // CLEANUP OBJECT URLS
  // ============================================

  useEffect(() => {
    return () => {
      if (photoPreview && photoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(photoPreview);
      }
      if (aadhaarPreview && aadhaarPreview.startsWith('blob:')) {
        URL.revokeObjectURL(aadhaarPreview);
      }
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
      if (sessionTimeoutRef.current) {
        clearTimeout(sessionTimeoutRef.current);
      }
    };
  }, [photoPreview, aadhaarPreview]);

  // ============================================
  // INITIALIZATION
  // ============================================

  useEffect(() => {
    const checkLoginAndResume = async () => {
      const isLoggedIn = sessionStorage.getItem('studentLoggedIn');
      if (!isLoggedIn) {
        navigate('/login');
        return;
      }

      if (checkExistingPayment()) {
        return;
      }

      const name = sessionStorage.getItem('studentName') || 'Student';
      setStudentName(name);
     
      if (name && name !== 'Student') {
        setFormData(prev => ({ ...prev, fullName: name }));
      }
     
      await resumeApplication();
    };

    checkLoginAndResume();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================================
  // VALIDATION FUNCTIONS
  // ============================================

  const validateField = useCallback((field, value) => {
    let error = '';
    const sanitizedValue = sanitizeInput(value);
    switch(field) {
      case 'aadhaarNumber':
        if (!sanitizedValue) error = 'Aadhaar number is required';
        else if (!/^\d{12}$/.test(sanitizedValue)) error = 'Aadhaar must be exactly 12 digits';
        else if (!/^[2-9]\d{11}$/.test(sanitizedValue)) error = 'Invalid Aadhaar number format';
        break;
      case 'mobile':
        if (!sanitizedValue) error = 'Mobile number is required';
        else if (!/^\d{10}$/.test(sanitizedValue)) error = 'Mobile number must be exactly 10 digits';
        else if (!/^[6-9]\d{9}$/.test(sanitizedValue)) error = 'Mobile number must start with 6, 7, 8, or 9';
        break;
      case 'fullName':
        if (!sanitizedValue) error = 'Full name is required';
        else if (sanitizedValue.length < 2) error = 'Full name must be at least 2 characters';
        break;
      case 'gender':
        if (!sanitizedValue) error = 'Please select gender';
        break;
      case 'dob':
        if (!sanitizedValue) error = 'Date of birth is required';
        else if (!/^\d{2}\/\d{2}\/\d{4}$/.test(sanitizedValue)) error = 'Please enter date in DD/MM/YYYY format';
        break;
      case 'studentClass':
        if (!sanitizedValue) error = 'Please select class';
        else if (!['6', '7', '8', '9'].includes(sanitizedValue)) error = 'Class must be between 6 and 9';
        break;
      case 'parentName':
        if (!sanitizedValue) error = "Parent/Guardian's name is required";
        else if (sanitizedValue.length < 3) error = "Parent/Guardian's name must be at least 3 characters";
        break;
      case 'email':
        if (!sanitizedValue) error = 'Email address is required';
        else if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(sanitizedValue)) error = 'Please enter a valid email address';
        break;
      case 'referralNumber':
        break;
      case 'schoolType':
        if (!sanitizedValue) error = 'Please select school type';
        break;
      case 'schoolName':
        if (!sanitizedValue) error = 'School name is required';
        else if (sanitizedValue.length < 3) error = 'School name must be at least 3 characters';
        break;
      case 'schoolAddress':
        if (!sanitizedValue) error = 'School address is required';
        else if (sanitizedValue.length < 5) error = 'Address must be at least 5 characters';
        break;
      case 'cityVillage':
        if (!sanitizedValue) error = 'City/Village is required';
        else if (sanitizedValue.length < 2) error = 'City/Village must be at least 2 characters';
        break;
      case 'state':
        if (!sanitizedValue) error = 'Please select state';
        break;
      case 'district':
        if (!sanitizedValue) error = 'Please select district';
        break;
      case 'pincode':
        if (!sanitizedValue) error = 'Pincode is required';
        else if (!/^\d{6}$/.test(sanitizedValue)) error = 'Pincode must be exactly 6 digits';
        break;
      default: break;
    }
    setFieldErrors(prev => ({ ...prev, [field]: error }));
    return error === '';
  }, [sanitizeInput]);

  const debouncedValidate = useCallback(
    debounce((field, value) => validateField(field, value), 300),
    [validateField]
  );

  const handleBlur = useCallback((field) => {
    setTouchedFields(prev => ({ ...prev, [field]: true }));
    validateField(field, formData[field]);
  }, [formData, validateField]);

  // ============================================
  // COMPUTED PROPERTIES
  // ============================================

  const isFormValid = useMemo(() => {
    const required = ['aadhaarNumber', 'fullName', 'gender', 'dob',
                       'studentClass', 'parentName', 'mobile', 'email', 'schoolType',
                       'schoolName', 'schoolAddress', 'state', 'district', 'cityVillage', 'pincode'];
    return required.every(field => formData[field] && !fieldErrors[field]);
  }, [formData, fieldErrors]);

  // ============================================
  // BACKEND SAVE FUNCTIONS
  // ============================================

  const saveStepToBackend = useCallback(async (step) => {
    try {
      devLog(`💾 Saving step: ${step}`);
     
      const aadhaarFromSession = sessionStorage.getItem('aadhaarNumber') || sessionStorage.getItem('studentAadhaar');
      const mobileFromSession = sessionStorage.getItem('studentMobile');
     
      const data = {
        aadhaarNumber: formData.aadhaarNumber || aadhaarFromSession || '',
        fullName: sanitizeInput(formData.fullName) || '',
        gender: formData.gender || '',
        dob: formData.dob || '',
        studentClass: formData.studentClass || '',
        parentName: sanitizeInput(formData.parentName) || '',
        mobile: cleanMobileNumber(formData.mobile) || mobileFromSession || '',
        email: sanitizeInput(formData.email) || '',
        referralNumber: sanitizeInput(formData.referralNumber) || '',
        schoolType: formData.schoolType || '',
        schoolName: sanitizeInput(formData.schoolName) || '',
        schoolAddress: sanitizeInput(formData.schoolAddress) || '',
        cityVillage: sanitizeInput(formData.cityVillage) || '',
        state: formData.state || '',
        district: formData.district || '',
        pincode: formData.pincode || '',
        medium: formData.medium || 'English',
        declaration: formData.declaration || false,
        mobileVerified: true,
        photoUrl: formData.photoUrl || '',
        aadhaarUrl: formData.aadhaarUrl || '',
      };
     
      const saveData = {
        registrationId: formData.registrationId || '',
        step: step,
        data: data,
        // Proves this browser session owns the registration (verified at
        // signup/login OTP) - required to edit a record that already has a
        // mobile on file, so a guessed registrationId alone can't be used
        // to overwrite someone else's registration.
        ownerMobile: mobileFromSession || ''
      };
     
      devLog("📤 Sending save request:", JSON.stringify(saveData, null, 2));
     
      const response = await apiCallWithRetry(() =>
        axiosInstance.post('/registration/save-step', saveData)
      );
     
      devLog("📥 Save response:", response.data);
     
      if (response.data.success) {
        const result = response.data.data || {};

        // Keep the session's "ownerMobile" in sync with whatever mobile was
        // just saved - otherwise, changing the mobile field mid-registration
        // would lock the next save-step call out of its own registration
        // (ownerMobile would still be the old number).
        if (data.mobile) sessionStorage.setItem('studentMobile', data.mobile);

        if (result.registrationId && !formData.registrationId) {
          setFormData(prev => ({
            ...prev,
            registrationId: result.registrationId,
            stepCompleted: {
              ...prev.stepCompleted,
              basic: true
            }
          }));
          sessionStorage.setItem('registrationId', result.registrationId);
        }
       
        sessionStorage.setItem('personalProgress', '100');
        sessionStorage.setItem('overallProgress', '70');
       
        window.dispatchEvent(new CustomEvent('progressUpdate', {
          detail: {
            personal: 100,
            documents: 0,
            overall: 70
          }
        }));
       
        devLog(`✅ Step ${step} saved successfully`);
        showToast("✅ Details saved successfully!", false);
        return true;
      } else {
        devError('❌ Save failed:', response.data);
        showToast(response.data.message || 'Failed to save details', true);
        return false;
      }
    } catch (error) {
      devError("❌ Error saving step:", error);
      if (error.response) {
        const errorMsg = error.response.data?.message ||
                         error.response.data?.error ||
                         `Server error: ${error.response.status}`;
        showToast(`❌ ${errorMsg}`, true);
      } else if (error.request) {
        showToast("❌ Server is not responding. Please check your connection.", true);
      } else {
        showToast(`❌ ${error.message}`, true);
      }
      return false;
    }
  }, [formData, cleanMobileNumber, showToast, sanitizeInput, apiCallWithRetry]);

  // ============================================
  // TAB VALIDATION FUNCTIONS
  // ============================================

  const validateTab0 = useCallback(() => {
    const fieldsToValidate = ['aadhaarNumber', 'fullName', 'gender', 'dob', 'studentClass', 'parentName', 'mobile', 'email', 'schoolType', 'schoolName', 'schoolAddress', 'state', 'district', 'cityVillage', 'pincode'];
    let allValid = true;
    fieldsToValidate.forEach(field => {
      setTouchedFields(prev => ({ ...prev, [field]: true }));
      const isValid = validateField(field, formData[field]);
      if (!isValid) allValid = false;
    });
    if (!allValid) {
      showToast("Please fix all errors before proceeding", true);
      return false;
    }
    return true;
  }, [formData, validateField, showToast]);

  const validateTab1 = useCallback(() => {
    if (!formData.photoUrl) { showToast("Please upload student photo", true); return false; }
    if (!formData.aadhaarUrl) { showToast("Please upload Aadhaar card", true); return false; }
    if (!formData.declaration) { showToast("Please accept the declaration.", true); return false; }
    return true;
  }, [formData, showToast]);

  // ============================================
  // TAB NAVIGATION - RESPONSIVE
  // ============================================

  const handleTabChange = useCallback(async (tabIndex) => {
    if (isTabSwitching) {
      devLog('⚠️ Tab switch already in progress');
      return;
    }

    devLog(`🔄 Tab change requested: ${activeTab} -> ${tabIndex}`);
   
    if (tabIndex === activeTab) {
      devLog('ℹ️ Already on this tab');
      return;
    }

    setIsTabSwitching(true);

    try {
      if (tabIndex === 1 && activeTab === 0) {
        devLog('📋 Validating Tab 0 (Basic Details)...');
       
        const requiredFields = ['aadhaarNumber', 'fullName', 'gender', 'dob',
                                'studentClass', 'parentName', 'mobile', 'email', 'schoolType',
                                'schoolName', 'schoolAddress', 'state', 'district', 'cityVillage', 'pincode'];
       
        let isValid = true;
        requiredFields.forEach(field => {
          setTouchedFields(prev => ({ ...prev, [field]: true }));
          const fieldValid = validateField(field, formData[field]);
          if (!fieldValid) isValid = false;
        });
       
        if (!isValid) {
          showToast("Please fix all errors before proceeding", true);
          setIsTabSwitching(false);
          return;
        }
       
        devLog('✅ Tab 0 validation passed, saving...');
        const saved = await saveStepToBackend('basic');
       
        if (saved) {
          devLog('✅ Data saved successfully, switching to Tab 1');
          setActiveTab(tabIndex);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          devLog('❌ Failed to save data');
          showToast("Failed to save your details. Please try again.", true);
        }
       
        setIsTabSwitching(false);
        return;
      }

      if (tabIndex === 2 && activeTab === 1) {
        devLog('📋 Validating Tab 1 (Documents)...');

        if (!formData.photoUrl) {
          showToast("Please upload student photo", true);
          setIsTabSwitching(false);
          return;
        }
        if (!formData.aadhaarUrl) {
          showToast("Please upload Aadhaar card", true);
          setIsTabSwitching(false);
          return;
        }
        if (!formData.declaration) {
          showToast("Please accept the declaration", true);
          setIsTabSwitching(false);
          return;
        }

        devLog('✅ Tab 1 validation passed, saving...');
        const saved = await saveStepToBackend('documents');

        if (saved) {
          devLog('✅ Documents saved successfully, moving to Review');
          setActiveTab(tabIndex);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          devLog('❌ Failed to save documents');
          showToast("Failed to save your documents. Please try again.", true);
        }

        setIsTabSwitching(false);
        return;
      }

      if (tabIndex === 3 && activeTab === 2) {
        devLog('✅ Review complete, showing Terms Modal');
        setShowTermsModal(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setIsTabSwitching(false);
        return;
      }

      if (tabIndex < activeTab) {
        devLog(`⬅️ Going back to Tab ${tabIndex}`);
        setActiveTab(tabIndex);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setIsTabSwitching(false);
        return;
      }

      devLog(`⚠️ Invalid tab transition: ${activeTab} -> ${tabIndex}`);
      setIsTabSwitching(false);

    } catch (error) {
      devError("❌ Tab change error:", error);
      showToast("An unexpected error occurred. Please try again.", true);
      setIsTabSwitching(false);
    }
  }, [activeTab, formData, saveStepToBackend, showToast, isTabSwitching, validateField]);

  // ============================================
  // FILE UPLOAD FUNCTIONS
  // ============================================

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
   
    if (!file.type.startsWith('image/')) {
      showToast("Only image files are allowed for photo", true);
      return;
    }
   
    if (file.size > 2 * 1024 * 1024) {
      showToast("Photo size should be less than 2MB", true);
      return;
    }
   
    setUploadingPhoto(true);
   
    const reader = new FileReader();
    reader.onloadend = () => setPhotoPreview(reader.result);
    reader.readAsDataURL(file);
   
    const formDataObj = new FormData();
    formDataObj.append('file', file);
   
    try {
      const response = await apiCallWithRetry(() =>
        axiosInstance.post('/upload/photo', formDataObj, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 30000
        })
      );
     
      devLog('📸 Photo upload response:', response.data);
     
      if (response.data.success) {
        const photoUrl = response.data.data;
        devLog('✅ Photo uploaded successfully:', photoUrl);
        setFormData(prev => ({ ...prev, photoUrl: photoUrl }));
        showToast("Photo uploaded successfully!", false);
      } else {
        showToast(response.data.message || "Upload failed", true);
        setPhotoPreview(null);
      }
    } catch (error) {
      devError("❌ Photo upload error:", error);
      showToast("Failed to upload photo", true);
      setPhotoPreview(null);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleAadhaarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
   
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      showToast("Only image or PDF files are allowed for Aadhaar", true);
      return;
    }
   
    if (file.size > 4 * 1024 * 1024) {
      showToast("Aadhaar file size should be less than 4MB", true);
      return;
    }
   
    setUploadingAadhaar(true);
   
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => setAadhaarPreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setAadhaarPreview('pdf');
    }
   
    const formDataObj = new FormData();
    formDataObj.append('file', file);
   
    try {
      const response = await apiCallWithRetry(() =>
        axiosInstance.post('/upload/aadhaar', formDataObj, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 30000
        })
      );
     
      devLog('📄 Aadhaar upload response:', response.data);
     
      if (response.data.success) {
        const aadhaarUrl = response.data.data;
        devLog('✅ Aadhaar uploaded successfully:', aadhaarUrl);
        setFormData(prev => ({ ...prev, aadhaarUrl: aadhaarUrl }));
        showToast("Aadhaar uploaded successfully!", false);
      } else {
        showToast(response.data.message || "Upload failed", true);
        setAadhaarPreview(null);
      }
    } catch (error) {
      devError("❌ Aadhaar upload error:", error);
      showToast("Failed to upload Aadhaar", true);
      setAadhaarPreview(null);
    } finally {
      setUploadingAadhaar(false);
    }
  };

  // ============================================
  // FETCH PAYMENT DETAILS FOR RECEIPT
  // ============================================
  const fetchPaymentDetails = useCallback(async (txnid) => {
    try {
      const response = await axiosInstance.get(`/payment/details/${txnid}`);
      if (response.data.success) {
        setReceiptData(response.data.data);
        setShowReceipt(true);
        return true;
      }
      return false;
    } catch (error) {
      devError('Error fetching payment details:', error);
      return false;
    }
  }, []);

  // ============================================
  // DOWNLOAD RECEIPT AS HTML
  // ============================================
  const downloadReceipt = useCallback(() => {
    if (!receiptData) return;
   
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Payment Receipt - GTST+</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; color: #1e293b; }
          .receipt-header { text-align: center; border-bottom: 3px solid #1a237e; padding-bottom: 20px; margin-bottom: 30px; }
          .receipt-header h1 { color: #1a237e; margin: 0; font-size: 28px; }
          .receipt-header p { color: #64748b; margin: 5px 0 0; }
          .success-badge { display: inline-block; background: #22c55e; color: white; padding: 8px 25px; border-radius: 30px; font-weight: 600; font-size: 14px; margin: 10px 0; }
          .receipt-details { background: #f8fafc; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid #e2e8f0; }
          .receipt-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px dashed #e2e8f0; }
          .receipt-row:last-child { border-bottom: none; }
          .receipt-row .label { font-weight: 600; color: #475569; }
          .receipt-row .value { color: #1e293b; text-align: right; }
          .receipt-footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 12px; }
          .hall-ticket { background: #1a237e; color: white; padding: 15px; border-radius: 8px; text-align: center; margin: 15px 0; }
          .hall-ticket span { font-size: 20px; font-weight: 700; letter-spacing: 2px; }
          .amount-large { font-size: 24px; font-weight: 700; color: #1a237e; }
        </style>
      </head>
      <body>
        <div class="receipt-header">
          <h1>🎓 GTST+ Scholarship Exam 2026</h1>
          <p>Give Laurels Foundation of India</p>
          <div class="success-badge">✅ Payment Successful</div>
        </div>
       
        <div class="receipt-details">
          <div class="receipt-row"><span class="label">Transaction ID</span><span class="value">${receiptData.txnid || 'N/A'}</span></div>
          <div class="receipt-row"><span class="label">Easepay ID</span><span class="value">${receiptData.easepayId || 'N/A'}</span></div>
          <div class="receipt-row"><span class="label">Payment Date</span><span class="value">${receiptData.paymentDate ? new Date(receiptData.paymentDate).toLocaleString() : 'N/A'}</span></div>
          <div class="receipt-row"><span class="label">Amount Paid</span><span class="value amount-large">₹${receiptData.amount || '0'}</span></div>
          <div class="receipt-row"><span class="label">Status</span><span class="value" style="color:#22c55e;font-weight:600;">SUCCESS</span></div>
        </div>

        <div class="receipt-details">
          <div class="receipt-row"><span class="label">Student Name</span><span class="value">${receiptData.studentName || 'N/A'}</span></div>
          <div class="receipt-row"><span class="label">Class</span><span class="value">${receiptData.class || 'N/A'}</span></div>
          <div class="receipt-row"><span class="label">School</span><span class="value">${receiptData.schoolName || 'N/A'}</span></div>
          <div class="receipt-row"><span class="label">Registration ID</span><span class="value">${receiptData.registrationId || 'N/A'}</span></div>
        </div>

        <div class="receipt-footer">
          <p>This is a system generated receipt. No signature required.</p>
          <p>© ${new Date().getFullYear()} GTST+ | Give Laurels Foundation of India</p>
        </div>
      </body>
      </html>
    `;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `GTST_Payment_Receipt_${receiptData.txnid || 'receipt'}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [receiptData]);

  // ============================================
  // PAYMENT FUNCTIONS
  // ============================================

const initiateEasebuzzPayment = (orderData) => {
    const form = document.createElement("form");
    form.method = "POST";
    form.action = orderData.easebuzzUrl;
   
    const frontendUrl = getFrontendUrl();
   
    // ✅ Use returnUrl from orderData if available, otherwise construct
    const successUrl = orderData.returnUrl || `${frontendUrl}/payment-response`;
    const failureUrl = orderData.returnUrl || `${frontendUrl}/payment-response`;
   
    devLog('🔗 Payment Redirect URLs:');
    devLog('   Success URL:', successUrl);
    devLog('   Failure URL:', failureUrl);
    devLog('   Frontend URL:', frontendUrl);
   
    const params = {
        key: orderData.key,
        txnid: orderData.txnid,
        amount: parseFloat(orderData.amount).toFixed(2),
        productinfo: orderData.productInfo,
        firstname: orderData.firstName,
        email: orderData.email,
        phone: orderData.phone,
        surl: successUrl,
        furl: failureUrl,
        udf1: orderData.udf1 || "",
        udf2: orderData.udf2 || "",
        udf3: orderData.udf3 || "",
        udf4: orderData.udf4 || "",
        udf5: orderData.udf5 || "",
        hash: orderData.hash
    };

    devLog('📤 Submitting payment form with params:', params);

    Object.entries(params).forEach(([key, value]) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = value;
        form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();
};

  const createPaymentOrder = useCallback(async (registrationId, amount) => {
    const finalAmount = typeof amount === 'number' ? amount : Number(amount) || 0;
   
    if (finalAmount <= 0) {
      showToast("Invalid fee amount. Please try again.", true);
      return null;
    }
   
    try {
      const payload = {
        registrationId: registrationId || '',
        amount: finalAmount,
        email: sanitizeInput(formData.email) || '',
        mobile: cleanMobileNumber(formData.mobile) || '',
        studentName: formData.fullName || '',
        ownerMobile: sessionStorage.getItem('studentMobile') || ''
      };
     
      devLog('💰 Creating payment order with payload:', payload);
     
      const response = await apiCallWithRetry(() =>
        axiosInstance.post('/payment/create-order', payload)
      );
     
      devLog('📥 Payment order response:', response.data);
     
      if (response.data.success) {
        const orderData = response.data.data;
        devLog('✅ Order data received:', orderData);
        setFormData(prev => ({ ...prev, txnid: orderData.txnid, amount: finalAmount }));
        return orderData;
      } else {
        showToast(response.data.message || "Failed to create payment order", true);
        return null;
      }
    } catch (error) {
      devError("❌ Create order error:", error);
      if (error.response) {
        devError('Response data:', error.response.data);
        showToast(error.response.data?.message || `Server error: ${error.response.status}`, true);
      } else if (error.request) {
        showToast("No response from server. Please check your connection.", true);
      } else {
        showToast(error.message || "Failed to create payment order", true);
      }
      return null;
    }
  }, [formData, cleanMobileNumber, showToast, sanitizeInput, apiCallWithRetry]);

  const handlePayment = useCallback(async () => {
    await saveStepToBackend('documents');
   
    setIsProcessingPayment(true);
   
    try {
      const feeAmount = getFeeAmount(formData.schoolType);
     
      if (!feeAmount || feeAmount <= 0) {
        showToast("Invalid fee amount calculated", true);
        setIsProcessingPayment(false);
        return;
      }
     
      const orderData = await createPaymentOrder(formData.registrationId, feeAmount);
     
      if (!orderData) {
        setIsProcessingPayment(false);
        return;
      }
     
      setFormData(prev => ({ ...prev, paymentStatus: 'PENDING' }));
      await saveStepToBackend('payment');
     
      initiateEasebuzzPayment(orderData);
     
    } catch (error) {
      devError("❌ Payment error:", error);
      showToast("Payment failed. Please try again.", true);
      setIsProcessingPayment(false);
    }
  }, [formData, createPaymentOrder, showToast, saveStepToBackend, getFeeAmount]);

  const handleProceedToPayment = useCallback(async () => {
    if (!termsAccepted) {
      showToast("Please accept the Terms & Conditions to proceed", true);
      return;
    }
    setShowTermsModal(false);
    setFormData(prev => ({ ...prev, termsAccepted: true }));
    await handlePayment();
  }, [termsAccepted, handlePayment, showToast]);

  // ============================================
  // INPUT HANDLER
  // ============================================

  const handleInputChange = useCallback((field, value) => {
    if (field === 'mobile') {
      value = value.replace(/\D/g, '').slice(0, 10);
    }
    if (field === 'aadhaarNumber') {
      value = value.replace(/\D/g, '').slice(0, 12);
      if (value.length === 12) {
        sessionStorage.setItem('studentAadhaar', value);
        sessionStorage.setItem('aadhaarNumber', value);
      }
    }
    if (field === 'pincode') {
      value = value.replace(/\D/g, '').slice(0, 6);
    }
   
    if (field === 'dob') {
      let cleaned = value.replace(/\D/g, '');
     
      if (cleaned.length > 0) {
        if (cleaned.length <= 2) {
          value = cleaned;
        } else if (cleaned.length <= 4) {
          value = cleaned.slice(0, 2) + '/' + cleaned.slice(2);
        } else {
          value = cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4) + '/' + cleaned.slice(4, 8);
        }
      } else {
        value = '';
      }
     
      if (value.length > 10) {
        value = value.slice(0, 10);
      }
    }
   
    const preserveSpaceFields = ['schoolName', 'schoolAddress', 'cityVillage', 'parentName',
                                  'fullName', 'referralNumber'];
   
    let sanitizedValue;
    if (preserveSpaceFields.includes(field)) {
      sanitizedValue = typeof value === 'string' ? value.replace(/[<>]/g, '') : value;
    } else {
      sanitizedValue = sanitizeInput(value);
    }
   
    setFormData(prev => ({ ...prev, [field]: sanitizedValue }));
   
    if (touchedFields[field]) {
      debouncedValidate(field, sanitizedValue);
    }
  }, [touchedFields, debouncedValidate, sanitizeInput]);

  // ============================================
  // RENDER HELPERS
  // ============================================

  const formatDate = (dateString) => formatDob(dateString, 'Not provided');

  const feeAmount = getFeeAmount(formData.schoolType);
  const totalPayable = feeAmount;

  // ============================================
  // LOADING STATE
  // ============================================

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #f8fafc 0%, #eef2f7 100%)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '50px',
            height: '50px',
            border: '4px solid #e2e8f0',
            borderTop: '4px solid #1a237e',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }} />
          <p style={{ color: '#1a237e', fontWeight: '600' }}>Loading your registration...</p>
        </div>
      </div>
    );
  }

  if (paymentCompleted) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #f8fafc 0%, #eef2f7 100%)',
        padding: '20px'
      }}>
        <div style={{
          background: 'white',
          padding: '40px',
          borderRadius: '16px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          textAlign: 'center',
          maxWidth: '450px'
        }}>
          <div style={{ fontSize: '60px', marginBottom: '20px' }}>✅</div>
          <h2 style={{ color: '#1a237e', marginBottom: '10px' }}>Registration Complete!</h2>
          <p style={{ color: '#64748b' }}>
            Your payment has been successfully completed.
            You will be redirected to the dashboard shortly.
          </p>
          <button
            onClick={() => navigate('/student/dashboard')}
            style={{
              marginTop: '20px',
              padding: '12px 35px',
              background: 'linear-gradient(135deg, #1a237e, #283593)',
              color: 'white',
              border: 'none',
              borderRadius: '30px',
              cursor: 'pointer',
              fontWeight: '600'
            }}
          >
            📊 Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // ============================================
  // RETURN JSX - FULLY RESPONSIVE
  // ============================================

  return (
    <>
      <div className="form-wrapper">
        <div className="container">
          <div className="form-header">
            <h1>
              <img loading="lazy"
                src="/images/gtst-logo1.png"
                alt="GTST+"
                style={{ height: '70px', verticalAlign: 'middle', marginRight: '15px' }}
                onError={(e) => e.target.style.display = 'none'}
              />
              GTST+ Scholarship Exam 2026
            </h1>
            <p>Registration Form • South India Level Exam • Awards up to ₹1,00,000</p>
            {formData.stepCompleted.basic && (
              <div className="progress-indicator">
                {[
                  { n: 1, label: 'Details', done: true, tabIdx: 0 },
                  { n: 2, label: 'Documents', done: formData.stepCompleted.documents, tabIdx: 1 },
                  { n: 3, label: 'Review', done: formData.stepCompleted.documents, tabIdx: 2 },
                  { n: 4, label: 'Payment', done: formData.stepCompleted.payment, tabIdx: 3 }
                ].map((step, idx, arr) => (
                  <React.Fragment key={step.n}>
                    <span className={`progress-step ${step.done ? 'completed' : ''} ${activeTab === step.tabIdx ? 'current' : ''}`}>
                      <span className="progress-step-badge">{step.done ? '✓' : step.n}</span>
                      <span className="progress-step-text">Step {step.n}: {step.label}</span>
                    </span>
                    {idx < arr.length - 1 && (
                      <span className={`progress-step-line ${arr[idx + 1].done || step.done ? 'completed' : ''}`} />
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>

          <div className="tab-navigation" role="tablist">
            <button
              className={`tab-btn ${activeTab === 0 ? 'active' : ''}`}
              onClick={() => handleTabChange(0)}
              role="tab"
              aria-selected={activeTab === 0}
              aria-controls="tabpanel-0"
              id="tab-0"
              disabled={isTabSwitching}
            >
              <span className="tab-number">1</span>
              <span className="tab-label">Personal & School Details</span>
              {formData.stepCompleted.basic && <span className="tab-check">✓</span>}
            </button>
            <button
              className={`tab-btn ${activeTab === 1 ? 'active' : ''}`}
              onClick={() => handleTabChange(1)}
              disabled={!formData.stepCompleted.basic || isTabSwitching}
              role="tab"
              aria-selected={activeTab === 1}
              aria-controls="tabpanel-1"
              id="tab-1"
            >
              <span className="tab-number">2</span>
              <span className="tab-label">Document Upload</span>
              {formData.stepCompleted.documents && <span className="tab-check">✓</span>}
            </button>
            <button
              className={`tab-btn ${activeTab === 2 ? 'active' : ''}`}
              onClick={() => handleTabChange(2)}
              disabled={!formData.stepCompleted.documents || isTabSwitching}
              role="tab"
              aria-selected={activeTab === 2}
              aria-controls="tabpanel-2"
              id="tab-2"
            >
              <span className="tab-number">3</span>
              <span className="tab-label">Review</span>
              {formData.stepCompleted.documents && <span className="tab-check">✓</span>}
            </button>
            <button
              className={`tab-btn ${activeTab === 3 ? 'active' : ''}`}
              onClick={() => handleTabChange(3)}
              disabled={!formData.stepCompleted.documents || isTabSwitching}
              role="tab"
              aria-selected={activeTab === 3}
              aria-controls="tabpanel-3"
              id="tab-3"
            >
              <span className="tab-number">4</span>
              <span className="tab-label">Payment</span>
              {formData.stepCompleted.payment && <span className="tab-check">✓</span>}
            </button>
          </div>

          <form id="registrationForm" noValidate>
            {/* TAB 0: PERSONAL & SCHOOL DETAILS */}
            <div
              className={`tab-content ${activeTab === 0 ? 'active-tab' : ''}`}
              role="tabpanel"
              aria-labelledby="tab-0"
              id="tabpanel-0"
            >
              <div className="section-title">📋 Personal & School Details</div>
              <div className="form-grid">

                {/* ===== SECTION 1: LOCKED (captured at Sign Up) ===== */}
                <div className="form-group full-width">
                  <div className="subsection-title">🔒 Your Details</div>
                  <p className="subsection-hint">Verified during Sign Up — shown here for reference and can't be changed.</p>
                </div>
                <div className="form-group full-width">
                  <div className="two-col-row">
                    <div className="form-group">
                      <label htmlFor="fullName">👤 Full Name</label>
                      <input
                        id="fullName"
                        type="text"
                        value={formData.fullName}
                        readOnly
                        className="locked-field"
                        aria-readonly="true"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="aadhaarNumber">Aadhaar Number</label>
                      <input
                        id="aadhaarNumber"
                        type="text"
                        value={formData.aadhaarNumber}
                        readOnly
                        className="locked-field"
                        aria-readonly="true"
                      />
                    </div>
                  </div>
                </div>
                <div className="form-group full-width">
                  <div className="two-col-row">
                    <div className="form-group">
                      <label htmlFor="mobile">📱 Mobile Number</label>
                      <input
                        id="mobile"
                        type="tel"
                        value={formData.mobile ? `+91 ${formData.mobile}` : ''}
                        readOnly
                        className="locked-field"
                        aria-readonly="true"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="dobDisplay">Date of Birth</label>
                      <input
                        id="dobDisplay"
                        type="text"
                        value={formatDate(formData.dob)}
                        readOnly
                        className="locked-field"
                        aria-readonly="true"
                      />
                    </div>
                  </div>
                </div>

                {/* ===== SECTION 2: EDITABLE DETAILS (locked once saved) ===== */}
                <div className="form-group full-width">
                  <div className="subsection-title">📝 Additional Details</div>
                  {formData.stepCompleted.basic && (
                    <p className="subsection-hint">Saved to your profile — can't be changed here.</p>
                  )}
                </div>
                <div className="form-group full-width">
                  <div className="two-col-row">
                    <div className="form-group">
                      <label className="required" htmlFor="gender">Gender</label>
                      <select
                        id="gender"
                        value={formData.gender}
                        onChange={(e) => handleInputChange('gender', e.target.value)}
                        onBlur={() => handleBlur('gender')}
                        disabled={formData.stepCompleted.basic}
                        className={formData.stepCompleted.basic ? 'locked-field' : undefined}
                        aria-required="true"
                        aria-disabled={formData.stepCompleted.basic}
                      >
                        <option value="">Select</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                      {touchedFields.gender && fieldErrors.gender && <div className="error-message">{fieldErrors.gender}</div>}
                    </div>
                    <div className="form-group">
                      <label className="required" htmlFor="studentClass">Class</label>
                      <select
                        id="studentClass"
                        value={formData.studentClass}
                        onChange={(e) => handleInputChange('studentClass', e.target.value)}
                        onBlur={() => handleBlur('studentClass')}
                        disabled={formData.stepCompleted.basic}
                        className={formData.stepCompleted.basic ? 'locked-field' : undefined}
                        aria-required="true"
                        aria-disabled={formData.stepCompleted.basic}
                      >
                        <option value="">Select</option>
                        <option value="6">6th</option>
                        <option value="7">7th</option>
                        <option value="8">8th</option>
                        <option value="9">9th</option>
                      </select>
                      {touchedFields.studentClass && fieldErrors.studentClass && <div className="error-message">{fieldErrors.studentClass}</div>}
                    </div>
                  </div>
                </div>

                <div className="form-group full-width">
                  <label className="required" htmlFor="parentName">👨‍👩‍👦 Parent/Guardian Name</label>
                  <input
                    id="parentName"
                    type="text"
                    value={formData.parentName}
                    onChange={(e) => handleInputChange('parentName', e.target.value)}
                    onBlur={() => handleBlur('parentName')}
                    placeholder="Enter parent/guardian's full name"
                    style={{ width: '100%' }}
                    readOnly={formData.stepCompleted.basic}
                    className={formData.stepCompleted.basic ? 'locked-field' : undefined}
                    aria-required="true"
                    aria-readonly={formData.stepCompleted.basic}
                  />
                  {touchedFields.parentName && fieldErrors.parentName && <div className="error-message">{fieldErrors.parentName}</div>}
                </div>

                <div className="form-group full-width">
                  <label className="required" htmlFor="email">📧 Email ID</label>
                  <input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    onBlur={() => handleBlur('email')}
                    placeholder="Enter email address"
                    style={{ width: '100%' }}
                    readOnly={formData.stepCompleted.basic}
                    className={formData.stepCompleted.basic ? 'locked-field' : undefined}
                    aria-required="true"
                    aria-readonly={formData.stepCompleted.basic}
                  />
                  {touchedFields.email && fieldErrors.email && <div className="error-message">{fieldErrors.email}</div>}
                  <div className="field-hint">📧 All exam-related notifications will be sent to this email</div>
                </div>

                {/* ===== SECTION 3: SCHOOL DETAILS ===== */}
                <div className="form-group full-width">
                  <div className="subsection-title">🏫 School Details</div>
                </div>
                <div className="form-group full-width">
                  <label className="required" htmlFor="schoolType">School Type</label>
                  <select
                    id="schoolType"
                    value={formData.schoolType}
                    onChange={(e) => handleInputChange('schoolType', e.target.value)}
                    onBlur={() => handleBlur('schoolType')}
                    style={{ width: '100%' }}
                    aria-required="true"
                  >
                    <option value="">Select School Type</option>
                    <option value="Government School">Government School</option>
                    <option value="Private School">Private School</option>
                  </select>
                  {touchedFields.schoolType && fieldErrors.schoolType && <div className="error-message">{fieldErrors.schoolType}</div>}
                  <div className="field-hint">💰 Registration fee varies based on school type</div>
                </div>

                <div className="form-group full-width">
                  <div className="two-col-row">
                    <div className="form-group">
                      <label className="required" htmlFor="schoolName">School Name</label>
                      <input
                        id="schoolName"
                        type="text"
                        value={formData.schoolName}
                        onChange={(e) => handleInputChange('schoolName', e.target.value)}
                        onBlur={() => handleBlur('schoolName')}
                        placeholder="School name"
                        aria-required="true"
                      />
                      {touchedFields.schoolName && fieldErrors.schoolName && <div className="error-message">{fieldErrors.schoolName}</div>}
                    </div>
                    <div className="form-group">
                      <label className="required" htmlFor="schoolAddress">School Address</label>
                      <textarea
                        id="schoolAddress"
                        value={formData.schoolAddress}
                        onChange={(e) => handleInputChange('schoolAddress', e.target.value)}
                        onBlur={() => handleBlur('schoolAddress')}
                        placeholder="Enter school address"
                        rows="3"
                        style={{ width: '100%', resize: 'vertical' }}
                        aria-required="true"
                      />
                      {touchedFields.schoolAddress && fieldErrors.schoolAddress && <div className="error-message">{fieldErrors.schoolAddress}</div>}
                    </div>
                  </div>
                </div>

                <div className="form-group full-width">
                  <div className="four-col-row">
                    <div className="form-group">
                      <label className="required" htmlFor="state">State</label>
                      <select
                        id="state"
                        value={formData.state}
                        onChange={(e) => { handleInputChange('state', e.target.value); handleInputChange('district', ''); }}
                        onBlur={() => handleBlur('state')}
                        aria-required="true"
                      >
                        <option value="">Select State</option>
                        {Object.keys(districtsData).map(state => <option key={state} value={state}>{state}</option>)}
                      </select>
                      {touchedFields.state && fieldErrors.state && <div className="error-message">{fieldErrors.state}</div>}
                    </div>
                    <div className="form-group">
                      <label className="required" htmlFor="district">District</label>
                      <select
                        id="district"
                        value={formData.district}
                        onChange={(e) => handleInputChange('district', e.target.value)}
                        onBlur={() => handleBlur('district')}
                        disabled={!formData.state}
                        aria-required="true"
                      >
                        <option value="">{formData.state ? 'Select District' : 'Select state first'}</option>
                        {formData.state && districtsData[formData.state]?.map(district => <option key={district} value={district}>{district}</option>)}
                      </select>
                      {touchedFields.district && fieldErrors.district && <div className="error-message">{fieldErrors.district}</div>}
                    </div>
                    <div className="form-group">
                      <label className="required" htmlFor="cityVillage">City / Village</label>
                      <input
                        id="cityVillage"
                        type="text"
                        value={formData.cityVillage}
                        onChange={(e) => handleInputChange('cityVillage', e.target.value)}
                        onBlur={() => handleBlur('cityVillage')}
                        placeholder="City or village"
                        aria-required="true"
                      />
                      {touchedFields.cityVillage && fieldErrors.cityVillage && <div className="error-message">{fieldErrors.cityVillage}</div>}
                    </div>
                    <div className="form-group">
                      <label className="required" htmlFor="pincode">Pincode</label>
                      <input
                        id="pincode"
                        type="text"
                        value={formData.pincode}
                        onChange={(e) => handleInputChange('pincode', e.target.value)}
                        onBlur={() => handleBlur('pincode')}
                        placeholder="6-digit"
                        maxLength="6"
                        aria-required="true"
                      />
                      {touchedFields.pincode && fieldErrors.pincode && <div className="error-message">{fieldErrors.pincode}</div>}
                    </div>
                  </div>
                </div>

                {/* ===== SECTION 4: REFERRAL ===== */}
                <div className="form-group full-width">
                  <div className="subsection-title">🔗 Referral</div>
                </div>
                <div className="form-group full-width">
                  <label htmlFor="referralNumber">Referral Code (Optional)</label>
                  <input
                    id="referralNumber"
                    type="text"
                    value={formData.referralNumber}
                    onChange={(e) => handleInputChange('referralNumber', e.target.value)}
                    onBlur={() => handleBlur('referralNumber')}
                    placeholder="Enter referral code if any"
                    style={{ width: '100%' }}
                    aria-describedby="referralHint"
                  />
                  <div id="referralHint" className="field-hint">🔗 Enter the referral code provided by your referrer (optional)</div>
                </div>
              </div>
              <div className="button-group">
                <button type="button" className="btn btn-primary" onClick={() => handleTabChange(1)} disabled={isTabSwitching}>
                  {isTabSwitching ? '⏳ Saving...' : 'Next → Document Upload'}
                </button>
              </div>
            </div>

            {/* TAB 1: DOCUMENT UPLOAD */}
            <div
              className={`tab-content ${activeTab === 1 ? 'active-tab' : ''}`}
              role="tabpanel"
              aria-labelledby="tab-1"
              id="tabpanel-1"
            >
              <div className="section-title">📤 Document Upload</div>
              <div className="review-section">
                <div className="review-header"><h3>📤 Upload Documents</h3></div>
                <div className="review-content">
                  <div className="form-grid" style={{ padding: '10px 0' }}>
                    <div className="form-group full-width">
                      <label className="required" htmlFor="photoUpload">📸 Student Photo (Passport Size)</label>
                      <div className="file-upload-area">
                        <input
                          type="file"
                          id="photoUpload"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          style={{ display: 'none' }}
                          aria-label="Upload student photo"
                        />
                        <button
                          type="button"
                          className="btn-upload"
                          onClick={() => document.getElementById('photoUpload').click()}
                          disabled={uploadingPhoto}
                        >
                          {uploadingPhoto ? '⏳ Uploading...' : '📤 Choose Photo'}
                        </button>
                        <span className="file-hint">Max size: 2MB (JPG, PNG)</span>
                        {photoPreview && (
                          <div className="file-preview">
                            <img loading="lazy" src={photoPreview} alt="Student Photo Preview" style={{ maxWidth: '100px', maxHeight: '100px', marginTop: '10px' }} />
                            <button type="button" className="btn-remove" onClick={() => { setPhotoPreview(null); setFormData(prev => ({ ...prev, photoUrl: '' })); }}>✖ Remove</button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="form-group full-width">
                      <label className="required" htmlFor="aadhaarUpload">Student Aadhaar Card</label>
                      <div className="file-upload-area">
                        <input
                          type="file"
                          id="aadhaarUpload"
                          accept="image/*,.pdf"
                          onChange={handleAadhaarUpload}
                          style={{ display: 'none' }}
                          aria-label="Upload Aadhaar card"
                        />
                        <button
                          type="button"
                          className="btn-upload"
                          onClick={() => document.getElementById('aadhaarUpload').click()}
                          disabled={uploadingAadhaar}
                        >
                          {uploadingAadhaar ? '⏳ Uploading...' : '📤 Upload Aadhaar'}
                        </button>
                        <span className="file-hint">Max size: 4MB (JPG, PNG, PDF)</span>
                        {aadhaarPreview && (
                          <div className="file-preview">
                            {aadhaarPreview === 'pdf' ? <div style={{ marginTop: '10px' }}>📄 PDF uploaded</div> : <img loading="lazy" src={aadhaarPreview} alt="Aadhaar Preview" style={{ maxWidth: '100px', maxHeight: '100px', marginTop: '10px' }} />}
                            <button type="button" className="btn-remove" onClick={() => { setAadhaarPreview(null); setFormData(prev => ({ ...prev, aadhaarUrl: '' })); }}>✖ Remove</button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="form-group full-width">
                      <label className="required">📜 Declaration</label>
                      <div className="declaration-box">
                        <input
                          type="checkbox"
                          checked={formData.declaration}
                          onChange={(e) => handleInputChange('declaration', e.target.checked)}
                          id="declarationCheck"
                          aria-required="true"
                        />
                        <label htmlFor="declarationCheck" className="declaration-label">I confirm that all the information provided above is true and correct.</label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="button-group">
                <button type="button" className="btn btn-secondary" onClick={() => handleTabChange(0)} disabled={isTabSwitching}>← Back to Details</button>
                <button type="button" className="btn btn-primary" onClick={() => handleTabChange(2)} disabled={isTabSwitching}>
                  {isTabSwitching ? '⏳ Saving...' : 'Next → Review'}
                </button>
              </div>
            </div>

            {/* TAB 2: REVIEW */}
            <div
              className={`tab-content ${activeTab === 2 ? 'active-tab' : ''}`}
              role="tabpanel"
              aria-labelledby="tab-2"
              id="tabpanel-2"
            >
              <div className="section-title">📋 Review</div>
              <div className="review-section">
                <div className="review-header">
                  <h3>📋 Review Your Application</h3>
                  <button type="button" className="btn-edit-review" onClick={() => handleTabChange(0)} disabled={isTabSwitching}>✏️ Edit</button>
                </div>
                <div className="review-content">
                  <div className="review-row"><strong>Aadhaar Number:</strong> {formData.aadhaarNumber || 'Not provided'}</div>
                  <div className="review-row"><strong>Full Name:</strong> {formData.fullName || '—'}</div>
                  <div className="review-row"><strong>Gender:</strong> {formData.gender || '—'}</div>
                  <div className="review-row"><strong>Date of Birth:</strong> {formatDate(formData.dob)}</div>
                  <div className="review-row"><strong>Class:</strong> {formData.studentClass || '—'}</div>
                  <div className="review-row"><strong>Parent/Guardian Name:</strong> {formData.parentName || '—'}</div>
                  <div className="review-row"><strong>Registered Mobile Number:</strong> {formData.mobile || '—'}</div>
                  <div className="review-row"><strong>Email:</strong> {formData.email || '—'}</div>
                  <div className="review-row"><strong>Referral Code:</strong> {formData.referralNumber || '—'}</div>
                  <div className="review-row"><strong>School Type:</strong> {formData.schoolType || '—'}</div>
                  <div className="review-row"><strong>School Name:</strong> {formData.schoolName || '—'}</div>
                  <div className="review-row"><strong>School Address:</strong> {formData.schoolAddress || '—'}</div>
                  <div className="review-row"><strong>State:</strong> {formData.state || '—'}</div>
                  <div className="review-row"><strong>District:</strong> {formData.district || '—'}</div>
                  <div className="review-row"><strong>City/Village:</strong> {formData.cityVillage || '—'}</div>
                  <div className="review-row"><strong>Pincode:</strong> {formData.pincode || '—'}</div>
                  <div className="review-row"><strong>Student Photo:</strong> {formData.photoUrl ? '✅ Uploaded' : 'Not uploaded'}</div>
                  <div className="review-row"><strong>Aadhaar Card:</strong> {formData.aadhaarUrl ? '✅ Uploaded' : 'Not uploaded'}</div>
                  <div className="review-row"><strong>Declaration:</strong> {formData.declaration ? '✓ Accepted' : '✗ Not accepted'}</div>
                </div>
              </div>

              <div className="button-group">
                <button type="button" className="btn btn-secondary" onClick={() => handleTabChange(1)} disabled={isTabSwitching}>← Back to Documents</button>
                <button type="button" className="btn btn-primary" onClick={() => handleTabChange(3)} disabled={isTabSwitching}>
                  {isTabSwitching ? '⏳ Processing...' : 'Proceed to Payment →'}
                </button>
              </div>
            </div>

            {/* TAB 3: PAYMENT */}
            <div
              className={`tab-content ${activeTab === 3 ? 'active-tab' : ''}`}
              role="tabpanel"
              aria-labelledby="tab-3"
              id="tabpanel-3"
            >
              <div className="section-title">💳 Payment</div>
              <div className="payment-box">
                <div className="payment-summary">
                  <h3>Payment Summary</h3>
                  <div className="payment-row"><span>Registration Fee:</span><span>₹{feeAmount}</span></div>
                  <div className="payment-row total"><span><strong>Total Payable:</strong></span><span><strong>₹{totalPayable}</strong></span></div>
                </div>
                <div className="payment-info">
                  <p>🔒 Secure payment via Easebuzz</p>
                  <p>Payment options: UPI, Net Banking, Credit/Debit Card</p>
                </div>
                {isInAppBrowser && (
                  <div className="payment-warning" role="alert" style={{ background: '#fff7ed', border: '1px solid #fdba74', borderRadius: 8, padding: 12, margin: '12px 0', color: '#9a3412', fontSize: 14 }}>
                    ⚠️ You're viewing this page inside an app's built-in browser, which often blocks the payment gateway.
                    For a reliable payment, tap the menu (⋮ or •••) and choose <strong>"Open in Chrome"</strong> or <strong>"Open in Browser"</strong> before paying.
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-payment"
                  onClick={() => setShowTermsModal(true)}
                  disabled={isProcessingPayment}
                >
                  {isProcessingPayment ? '⏳ Processing...' : `💰 Pay ₹${feeAmount}`}
                </button>
              </div>
              <div className="button-group">
                <button type="button" className="btn btn-secondary" onClick={() => handleTabChange(2)} disabled={isTabSwitching}>← Back to Review</button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Terms & Conditions Modal */}
      {showTermsModal && (
        <div className="terms-modal-overlay" onClick={() => setShowTermsModal(false)}>
          <div className="terms-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="terms-modal-title">
            <div className="terms-modal-header">
              <h2 id="terms-modal-title">📜 Terms & Conditions</h2>
              <button className="terms-modal-close" onClick={() => setShowTermsModal(false)} aria-label="Close modal">×</button>
            </div>
            <div className="terms-modal-body">
              <div className="terms-content">
                <h3>1. Eligibility & Registration</h3>
                <p>• Student must be an Indian citizen currently studying in Class 6, 7, 8, or 9.</p>
                <p>• All information provided during registration must be accurate and verifiable.</p>
                <p>• False information will lead to immediate disqualification and forfeiture of fees.</p>
                <p>• One student can register only once using their Aadhaar number.</p>

                <h3>2. Exam Fee & Payment</h3>
                <p>• Government School Students: ₹99 (Inclusive GST)</p>
                <p>• Private School Students: ₹299 (Inclusive GST)</p>
                <p>• Registration fee is non-refundable under normal circumstances.</p>

                <h3>3. Scholarship Eligibility & Prize Distribution</h3>
                <p>• Scholarship prizes will be awarded only if the total number of registered applications exceeds 2,000 (Two Thousand) per district.</p>
                <p>• All registered students will receive their hall tickets and will be eligible to appear for the examination.</p>
                <p>• The final decision regarding scholarship distribution rests with the Give Laurels Foundation of India.</p>

                <h3>4. Data Privacy & Security</h3>
                <p>• Student's Aadhaar number is collected solely for uniqueness verification and will be stored with AES-256 encryption.</p>
                <p>• Personal data (name, mobile, email) will be used only for exam communication and scholarship distribution.</p>

                <div className="terms-highlight">
                  <p><strong>⚠️ Important:</strong> By accepting these terms, you agree to abide by all rules and regulations of GTST+ Scholarship Exam 2026.</p>
                </div>
              </div>
              <div className="terms-checkbox">
                <label>
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    aria-label="Accept terms and conditions"
                  />
                  I confirm that all information provided is true and correct. I have read, understood, and agree to all Terms & Conditions stated above.
                </label>
              </div>
            </div>
            <div className="terms-modal-footer">
              <button className="btn-secondary" onClick={() => { setShowTermsModal(false); setTermsAccepted(false); }}>Cancel</button>
              <button
                className="btn-primary"
                onClick={handleProceedToPayment}
                disabled={!termsAccepted || isProcessingPayment}
              >
                {isProcessingPayment ? '⏳ Processing...' : 'Accept & Proceed to Payment →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast.show && (
        <div
          id="toastMsg"
          className="toast-msg"
          style={{ opacity: 1, backgroundColor: toast.isError ? '#d32f2f' : '#2e7d32' }}
          role="status"
          aria-live="polite"
        >
          {toast.message}
        </div>
      )}

      {/* Payment Receipt Modal */}
      {showReceipt && receiptData && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(8px)',
          zIndex: 10001,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{
            background: 'white',
            maxWidth: '600px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            borderRadius: '20px',
            padding: '35px',
            boxShadow: '0 30px 80px rgba(0,0,0,0.35)',
            position: 'relative',
            animation: 'slideUp 0.4s ease'
          }}>
            <button
              onClick={() => setShowReceipt(false)}
              style={{
                position: 'absolute',
                top: '15px',
                right: '20px',
                background: 'rgba(0,0,0,0.05)',
                border: 'none',
                fontSize: '24px',
                cursor: 'pointer',
                color: '#64748b',
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => { e.target.style.background = 'rgba(0,0,0,0.1)'; e.target.style.color = '#1e293b'; }}
              onMouseLeave={(e) => { e.target.style.background = 'rgba(0,0,0,0.05)'; e.target.style.color = '#64748b'; }}
            >
              ×
            </button>

            <div style={{ textAlign: 'center', marginBottom: '25px' }}>
              <div style={{ fontSize: '56px', marginBottom: '10px', animation: 'bounce 0.5s ease' }}>✅</div>
              <h2 style={{ color: '#1a237e', margin: '0', fontSize: '26px', fontWeight: 700 }}>Payment Successful!</h2>
              <p style={{ color: '#2e7d32', fontWeight: 600, marginTop: '5px', fontSize: '15px' }}>Your registration is now complete</p>
              <div style={{ display: 'inline-block', background: '#e8f5e9', padding: '4px 20px', borderRadius: '20px', marginTop: '8px' }}>
                <span style={{ color: '#2e7d32', fontSize: '13px', fontWeight: 500 }}>🎯 Registration ID: {receiptData.registrationId || 'N/A'}</span>
              </div>
            </div>

            <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '20px', marginBottom: '20px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ color: '#1a237e', marginTop: 0, fontSize: '15px', borderBottom: '2px solid #1a237e', paddingBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                🧾 Payment Receipt
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 20px' }}>
                <div><strong>Transaction ID:</strong></div>
                <div style={{ wordBreak: 'break-all', fontSize: '13px', fontFamily: 'monospace' }}>{receiptData.txnid || 'N/A'}</div>
                <div><strong>Easepay ID:</strong></div>
                <div style={{ fontSize: '13px' }}>{receiptData.easepayId || 'N/A'}</div>
                <div><strong>Payment Date:</strong></div>
                <div>{receiptData.paymentDate ? new Date(receiptData.paymentDate).toLocaleString() : 'N/A'}</div>
                <div><strong>Amount Paid:</strong></div>
                <div style={{ fontSize: '22px', fontWeight: 700, color: '#1a237e' }}>₹{receiptData.amount || '0'}</div>
                <div><strong>Status:</strong></div>
                <div><span style={{ color: '#2e7d32', fontWeight: 600, background: '#e8f5e9', padding: '2px 14px', borderRadius: '20px', fontSize: '13px' }}>✅ SUCCESS</span></div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button onClick={downloadReceipt} style={{
                flex: 1, padding: '12px 20px', background: 'linear-gradient(135deg, #1a237e, #283593)',
                color: 'white', border: 'none', borderRadius: '10px', fontWeight: 600, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                transition: 'all 0.3s ease', minWidth: '140px'
              }}
              onMouseEnter={(e) => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 8px 25px rgba(26, 35, 126, 0.3)'; }}
              onMouseLeave={(e) => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = 'none'; }}>
                📥 Download Receipt
              </button>
              <button onClick={() => { setShowReceipt(false); setTimeout(() => navigate('/student/dashboard'), 300); }} style={{
                flex: 1, padding: '12px 20px', background: 'linear-gradient(135deg, #2e7d32, #1b5e20)',
                color: 'white', border: 'none', borderRadius: '10px', fontWeight: 600, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                transition: 'all 0.3s ease', minWidth: '140px'
              }}
              onMouseEnter={(e) => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 8px 25px rgba(46, 125, 50, 0.3)'; }}
              onMouseLeave={(e) => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = 'none'; }}>
                📊 Go to Dashboard
              </button>
            </div>

            <div style={{ textAlign: 'center', marginTop: '20px', paddingTop: '15px', borderTop: '1px solid #e2e8f0', color: '#94a3b8', fontSize: '11px' }}>
              <p style={{ margin: '0' }}>This is a system generated receipt. No signature required.</p>
              <p style={{ margin: '2px 0 0' }}>© {new Date().getFullYear()} GTST+ | Give Laurels Foundation of India</p>
            </div>
          </div>
        </div>
      )}

      {/* Payment Failed Modal */}
      {paymentFailed && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(8px)',
          zIndex: 10001,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{
            background: 'white',
            maxWidth: '450px',
            width: '100%',
            borderRadius: '20px',
            padding: '35px',
            boxShadow: '0 30px 80px rgba(0,0,0,0.35)',
            textAlign: 'center',
            animation: 'slideUp 0.4s ease'
          }}>
            <div style={{ fontSize: '56px', marginBottom: '15px' }}>❌</div>
            <h2 style={{ color: '#d32f2f', margin: '0', fontSize: '24px', fontWeight: 700 }}>Payment Failed</h2>
            <p style={{ color: '#64748b', marginTop: '10px', fontSize: '15px' }}>
              Your payment could not be processed. Please try again or use a different payment method.
            </p>
           
            <div style={{ background: '#fef2f2', borderRadius: '10px', padding: '12px', margin: '20px 0', border: '1px solid #fecaca' }}>
              <p style={{ color: '#991b1b', fontSize: '13px', margin: 0 }}>⚠️ If the amount was deducted from your account, please contact support.</p>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button onClick={() => { setPaymentFailed(false); setFormData(prev => ({ ...prev, paymentStatus: '' })); setActiveTab(3); setShowTermsModal(true); }} style={{
                flex: 1, padding: '12px 20px', background: 'linear-gradient(135deg, #1a237e, #283593)',
                color: 'white', border: 'none', borderRadius: '10px', fontWeight: 600, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                transition: 'all 0.3s ease', minWidth: '140px'
              }}
              onMouseEnter={(e) => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 8px 25px rgba(26, 35, 126, 0.3)'; }}
              onMouseLeave={(e) => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = 'none'; }}>
                🔄 Retry Payment
              </button>
              <button onClick={() => { setPaymentFailed(false); navigate('/student/dashboard'); }} style={{
                flex: 1, padding: '12px 20px', background: '#64748b',
                color: 'white', border: 'none', borderRadius: '10px', fontWeight: 600, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                transition: 'all 0.3s ease', minWidth: '140px'
              }}
              onMouseEnter={(e) => { e.target.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={(e) => { e.target.style.transform = 'translateY(0)'; }}>
                📊 Go to Dashboard
              </button>
            </div>

            <div style={{ marginTop: '20px', paddingTop: '15px', borderTop: '1px solid #e2e8f0', fontSize: '12px', color: '#94a3b8' }}>
              <p style={{ margin: 0 }}>Need help? Contact us at support@givelaurelsfoundation.com</p>
            </div>
          </div>
        </div>
      )}

      {/* ============================================
          FULLY RESPONSIVE CSS
          ============================================ */}
      <style>{`
        /* Base Styles */
        .form-wrapper {
          min-height: 100vh;
          padding: 30px 20px 100px;
          background: linear-gradient(135deg, #f8fafc 0%, #eef2f7 100%);
          display: flex;
          justify-content: center;
          align-items: flex-start;
        }
       
        .form-wrapper .container {
          max-width: 1000px;
          margin: 0 auto;
          width: 100%;
        }
       
        .form-header {
          text-align: center;
          margin-bottom: 30px;
          padding: 32px 28px;
          background: linear-gradient(90deg, #024fd0 0%, #0c5ce3 55%, #0d63f0 100%);
          border-radius: 16px;
          box-shadow: 0 12px 34px rgba(2, 79, 208, 0.25), 0 2px 8px rgba(2, 79, 208, 0.15);
          position: relative;
          overflow: hidden;
        }

        /* Subtle premium sheen - purely decorative, sits behind the content */
        .form-header::before {
          content: '';
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at 15% 0%, rgba(255,255,255,0.16), transparent 55%);
          pointer-events: none;
        }

        .form-header > * {
          position: relative;
        }

        .form-header h1 {
          font-size: clamp(22px, 3vw, 28px);
          font-weight: 800;
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 12px;
          margin: 0;
          letter-spacing: -0.01em;
        }

        .form-header p {
          color: rgba(255,255,255,0.92);
          font-size: 15px;
          font-weight: 500;
          margin-top: 10px;
        }

        .progress-indicator {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 6px;
          margin-top: 26px;
          flex-wrap: wrap;
        }

        .progress-step {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px 6px 6px;
          border-radius: 30px;
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.22);
          transition: all 0.25s ease;
        }

        .progress-step-badge {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          flex-shrink: 0;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.25);
          color: white;
          font-size: 12px;
          font-weight: 700;
        }

        .progress-step-text {
          color: rgba(255, 255, 255, 0.85);
          font-size: 12.5px;
          font-weight: 600;
          white-space: nowrap;
        }

        .progress-step.completed {
          background: rgba(255, 255, 255, 0.95);
          border-color: transparent;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
        }

        .progress-step.completed .progress-step-badge {
          background: #16a34a;
          color: white;
        }

        .progress-step.completed .progress-step-text {
          color: #0f172a;
        }

        .progress-step.current {
          background: white;
          border-color: transparent;
          box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.45), 0 6px 16px rgba(0, 0, 0, 0.15);
          transform: translateY(-1px);
        }

        .progress-step.current .progress-step-badge {
          background: #2563eb;
          color: white;
        }

        .progress-step.current .progress-step-text {
          color: #0f172a;
        }

        .progress-step-line {
          width: 22px;
          height: 2px;
          border-radius: 2px;
          background: rgba(255, 255, 255, 0.3);
          flex-shrink: 0;
        }

        .progress-step-line.completed {
          background: rgba(255, 255, 255, 0.9);
        }

        /* Tab Navigation - Responsive */
        .tab-navigation {
          display: flex;
          gap: 10px;
          margin-bottom: 30px;
          background: white;
          padding: 10px;
          border-radius: 16px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.06);
          flex-wrap: wrap;
        }
       
        .tab-btn {
          flex: 1;
          padding: 14px 20px;
          border: none;
          border-radius: 12px;
          background: #f8fafc;
          color: #64748b;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          min-width: 120px;
        }
       
        .tab-btn:hover:not(:disabled) {
          background: #f1f5f9;
        }
       
        .tab-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }
       
        .tab-btn.active {
          background: linear-gradient(90deg, #024fd0 0%, #0c5ce3 100%);
          color: white;
          box-shadow: 0 4px 15px rgba(2, 79, 208, 0.3);
        }
       
        .tab-number {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: rgba(255,255,255,0.2);
          font-size: 13px;
          font-weight: 700;
        }
       
        .tab-btn.active .tab-number {
          background: rgba(255,255,255,0.25);
        }
       
        .tab-btn .tab-label {
          font-size: 13px;
        }
       
        .tab-check {
          color: #4caf50;
          font-weight: 700;
          font-size: 16px;
          margin-left: 4px;
        }
       
        .tab-btn.active .tab-check {
          color: #a5d6a7;
        }
       
        /* Tab Content */
        .tab-content {
          display: none;
          background: white;
          border-radius: 16px;
          padding: 30px 25px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
          animation: fadeSlide 0.4s ease;
        }
       
        .tab-content.active-tab {
          display: block;
        }
       
        @keyframes fadeSlide {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
       
        .section-title {
          font-size: 22px;
          font-weight: 800;
          color: #0f172a;
          margin-bottom: 25px;
          padding-bottom: 12px;
          border-bottom: 3px solid #2563eb;
          display: inline-block;
        }

        .subsection-title {
          font-size: 16px;
          font-weight: 700;
          color: #0f172a;
          margin: 10px 0 4px;
          padding-bottom: 8px;
          border-bottom: 2px solid #e2e8f0;
        }

        .subsection-hint {
          font-size: 12.5px;
          color: #64748b;
          margin: -6px 0 4px;
        }

        .locked-field {
          background: #eef2f7 !important;
          color: #475569 !important;
          cursor: not-allowed;
          border-color: #dbe2ea !important;
        }

        /* Form Grid */
        .form-grid {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }
       
        .form-grid .full-width {
          width: 100%;
        }
       
        /* Responsive Grids */
        .three-col-row {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 15px;
        }
       
        .two-col-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
        }
       
        .four-col-row {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr 1fr;
          gap: 15px;
        }
       
        /* Form Group */
        .form-group {
          display: flex;
          flex-direction: column;
        }
       
        .form-group label {
          font-size: 14px;
          font-weight: 600;
          color: #1e293b;
          margin-bottom: 5px;
        }
       
        .form-group label.required::after {
          content: ' *';
          color: #d32f2f;
        }
       
        .form-group input,
        .form-group select,
        .form-group textarea {
          padding: 10px 14px;
          border: 2px solid #e2e8f0;
          border-radius: 10px;
          font-size: 15px;
          transition: all 0.3s;
          background: #fafbfc;
          width: 100%;
          font-family: inherit;
        }
       
        .form-group input:focus,
        .form-group select:focus,
        .form-group textarea:focus {
          outline: none;
          border-color: #1a237e;
          box-shadow: 0 0 0 3px rgba(26, 35, 126, 0.1);
          background: white;
        }
       
        .form-group textarea {
          resize: vertical;
          min-height: 60px;
        }
       
        .error-message {
          color: #d32f2f;
          font-size: 12px;
          margin-top: 4px;
          font-weight: 500;
        }
       
        .field-hint {
          font-size: 12px;
          color: #94a3b8;
          margin-top: 4px;
        }
       
        /* Buttons */
        .button-group {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          margin-top: 25px;
          padding-top: 20px;
          border-top: 1px solid #e2e8f0;
          flex-wrap: wrap;
        }
       
        .btn {
          padding: 12px 30px;
          border: none;
          border-radius: 30px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
       
        .btn-primary {
          background: linear-gradient(90deg, #024fd0 0%, #0c5ce3 100%);
          color: white;
        }
       
        .btn-primary:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 5px 20px rgba(2, 79, 208, 0.35);
        }
       
        .btn-secondary {
          background: #64748b;
          color: white;
        }
       
        .btn-secondary:hover:not(:disabled) {
          background: #475569;
          transform: translateY(-2px);
        }
       
        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none !important;
        }
       
        /* File Upload */
        .file-upload-area {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 10px;
          padding: 20px;
          border: 2px dashed #e2e8f0;
          border-radius: 12px;
          background: #fafbfc;
          transition: all 0.3s;
        }
       
        .file-upload-area:hover {
          border-color: #1a237e;
          background: #f8fafc;
        }
       
        .btn-upload {
          padding: 10px 24px;
          background: linear-gradient(135deg, #1a237e, #283593);
          color: white;
          border: none;
          border-radius: 30px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
        }
       
        .btn-upload:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 15px rgba(26, 35, 126, 0.3);
        }
       
        .btn-upload:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
       
        .file-hint {
          font-size: 12px;
          color: #94a3b8;
        }
       
        .file-preview {
          display: flex;
          align-items: center;
          gap: 15px;
          margin-top: 10px;
          flex-wrap: wrap;
        }
       
        .btn-remove {
          padding: 4px 12px;
          background: #d32f2f;
          color: white;
          border: none;
          border-radius: 20px;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.3s;
        }
       
        .btn-remove:hover {
          background: #b71c1c;
        }
       
        /* Declaration */
        .declaration-box {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 15px;
          background: #f8fafc;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
        }
       
        .declaration-box input[type="checkbox"] {
          width: 20px;
          height: 20px;
          margin-top: 2px;
          cursor: pointer;
          flex-shrink: 0;
        }
       
        .declaration-label {
          font-size: 14px !important;
          font-weight: 500 !important;
          color: #1e293b !important;
          cursor: pointer;
          margin: 0 !important;
        }
       
        /* Review Section */
        .review-section {
          background: white;
          border-radius: 12px;
          margin-bottom: 20px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
          overflow: hidden;
          border: 1px solid #e2e8f0;
        }
       
        .review-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 14px 20px;
          background: #f8fafc;
          border-bottom: 1px solid #e2e8f0;
          flex-wrap: wrap;
          gap: 10px;
        }
       
        .review-header h3 {
          margin: 0;
          font-size: 16px;
          color: #1a237e;
        }
       
        .btn-edit-review {
          background: linear-gradient(135deg, #f59e0b, #d97706);
          color: white;
          border: none;
          border-radius: 20px;
          padding: 6px 18px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
        }
       
        .btn-edit-review:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 2px 10px rgba(245, 158, 11, 0.3);
        }
       
        .btn-edit-review:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
       
        .review-content {
          padding: 15px 20px;
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 6px 20px;
        }
       
        .review-row {
          padding: 6px 0;
          border-bottom: 1px dashed #f1f5f9;
          font-size: 14px;
        }
       
        .review-row strong {
          color: #1e293b;
          min-width: 140px;
          display: inline-block;
        }
       
        /* Payment */
        .payment-box {
          background: white;
          border-radius: 12px;
          padding: 25px;
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
          max-width: 420px;
          margin: 10px auto;
          border: 1px solid #e2e8f0;
        }
       
        .payment-summary h3 {
          color: #1a237e;
          margin-bottom: 15px;
          text-align: center;
          font-size: 18px;
        }
       
        .payment-row {
          display: flex;
          justify-content: space-between;
          padding: 10px 0;
          border-bottom: 1px solid #e2e8f0;
          font-size: 15px;
        }
       
        .payment-row.total {
          border-top: 2px solid #f59e0b;
          border-bottom: none;
          padding-top: 15px;
          margin-top: 5px;
          font-size: 18px;
        }
       
        .payment-info {
          margin: 20px 0;
          padding: 15px;
          background: #f8fafc;
          border-radius: 8px;
          text-align: center;
          font-size: 14px;
          color: #64748b;
          border: 1px solid #e2e8f0;
        }
       
        .btn-payment {
          width: 100%;
          padding: 14px;
          font-size: 18px;
          border-radius: 10px;
          justify-content: center;
        }
       
        /* Action Buttons */
        /* Toast - positioning/animation come from the shared .toast-msg rule
           in App.css (top-right, non-blocking, auto-dismiss); this file
           previously overrode it back to bottom-center, which is why the
           registration form's toasts didn't match the rest of the site. */

        /* Terms Modal */
        .terms-modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.6);
          z-index: 10000;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: fadeIn 0.3s ease;
          padding: 20px;
        }
       
        .terms-modal {
          background: white;
          width: 100%;
          max-width: 720px;
          max-height: 85vh;
          border-radius: 20px;
          overflow: hidden;
          animation: slideUp 0.3s ease;
          display: flex;
          flex-direction: column;
        }
       
        .terms-modal-header {
          background: linear-gradient(135deg, #1a237e, #283593);
          color: white;
          padding: 18px 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-shrink: 0;
        }
       
        .terms-modal-header h2 {
          margin: 0;
          font-size: 20px;
        }
       
        .terms-modal-close {
          background: none;
          border: none;
          color: white;
          font-size: 28px;
          cursor: pointer;
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          transition: background 0.3s;
        }
       
        .terms-modal-close:hover {
          background: rgba(255, 255, 255, 0.15);
        }
       
        .terms-modal-body {
          flex: 1;
          overflow-y: auto;
          padding: 20px 24px;
        }
       
        .terms-content {
          line-height: 1.6;
          color: #1e293b;
        }
       
        .terms-content h3 {
          color: #1a237e;
          margin-top: 18px;
          margin-bottom: 8px;
          font-size: 15px;
        }
       
        .terms-content p {
          margin: 5px 0;
          font-size: 14px;
          color: #475569;
        }
       
        .terms-highlight {
          background: #fef3c7;
          border-left: 4px solid #f59e0b;
          padding: 12px 16px;
          margin: 16px 0;
          border-radius: 8px;
        }
       
        .terms-checkbox {
          margin-top: 16px;
          padding-top: 14px;
          border-top: 1px solid #e2e8f0;
        }
       
        .terms-checkbox label {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          cursor: pointer;
          font-weight: 500;
          color: #1a237e;
          font-size: 14px;
        }
       
        .terms-checkbox input {
          width: 20px;
          height: 20px;
          margin-top: 2px;
          flex-shrink: 0;
          cursor: pointer;
        }
       
        .terms-modal-footer {
          padding: 14px 24px;
          background: #f8fafc;
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          border-top: 1px solid #e2e8f0;
          flex-shrink: 0;
          flex-wrap: wrap;
        }
       
        .terms-modal-footer button {
          padding: 10px 28px;
          border: none;
          border-radius: 30px;
          cursor: pointer;
          font-weight: 600;
          transition: all 0.3s;
          font-size: 14px;
        }
       
        .terms-modal-footer button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
       
        /* Animations */
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
       
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
       
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
       
        @keyframes bounce {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.2); }
        }
       
        /* ============================================
           RESPONSIVE BREAKPOINTS
           ============================================ */
       
        /* Tablet */
        @media (max-width: 992px) {
          .four-col-row {
            grid-template-columns: 1fr 1fr;
          }
         
          .form-header h1 {
            font-size: 24px;
          }
        }
       
        /* Mobile - Large */
        @media (max-width: 768px) {
          .form-wrapper {
            padding: 15px 10px 120px;
          }
         
          .tab-content {
            padding: 20px 15px;
          }
         
          .form-header h1 {
            font-size: 20px;
          }
         
          .form-header p {
            font-size: 14px;
          }
         
          .three-col-row,
          .two-col-row,
          .four-col-row {
            grid-template-columns: 1fr;
          }
         
          .button-group {
            flex-direction: column;
          }
         
          .button-group .btn {
            width: 100%;
            justify-content: center;
          }
         
          .tab-btn {
            flex: 1 1 auto;
            min-width: 80px;
            padding: 10px 12px;
            font-size: 12px;
          }
         
          .tab-btn .tab-label {
            font-size: 11px;
          }
         
          .tab-number {
            width: 22px;
            height: 22px;
            font-size: 11px;
          }
         
          .review-content {
            grid-template-columns: 1fr;
            padding: 10px 15px;
          }
         
          .review-row strong {
            min-width: 100px;
          }

          .terms-modal {
            max-height: 90vh;
          }
         
          .terms-modal-body {
            padding: 15px;
          }
         
          .payment-box {
            padding: 18px;
            margin: 5px;
          }
         
          .section-title {
            font-size: 18px;
          }
        }
       
        /* Mobile - Small */
        @media (max-width: 480px) {
          .form-header h1 {
            font-size: 18px;
          }
         
          .form-grid {
            gap: 12px;
          }
         
          .review-header {
            flex-direction: column;
            align-items: flex-start;
          }
         
          .btn-edit-review {
            align-self: flex-start;
          }
         
          .progress-indicator {
            gap: 4px;
          }

          .progress-step {
            padding: 4px 10px 4px 4px;
            gap: 6px;
          }

          .progress-step-badge {
            width: 20px;
            height: 20px;
            font-size: 10px;
          }

          .progress-step-text {
            font-size: 10.5px;
          }

          .progress-step-line {
            width: 12px;
          }

          .tab-btn {
            min-width: 60px;
            padding: 8px 10px;
            font-size: 11px;
            gap: 6px;
          }
         
          .tab-btn .tab-label {
            font-size: 10px;
          }
         
          .tab-number {
            width: 20px;
            height: 20px;
            font-size: 10px;
          }
         
          .btn {
            font-size: 14px;
            padding: 10px 20px;
          }
         
          .btn-payment {
            font-size: 16px;
          }
        }
      `}</style>
    </>
  );
};

export default Register;