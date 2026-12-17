import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import bdmApi from '../bdmApi';

// Same field set / same server-side validation as the public student
// registration wizard (frontend/src/pages/Register.jsx + backend
// registrationService.saveStep) — this form does not invent a different
// student data structure, it just skips OTP and adds a Cash option.
const GENDERS = ['Male', 'Female'];
const CLASSES = ['6', '7', '8', '9'];
// Orphan Student is BDM-Portal-only — the public registration form's own
// (separate) SCHOOL_TYPES list is untouched, so this never reaches the
// public self-registration flow. The backend independently enforces the
// same restriction (see backend/src/utils/validate.js BDM_SCHOOL_TYPES).
const SCHOOL_TYPES = ['Government School', 'Private School', 'Orphan Student'];
const STATES = ['Andhra Pradesh', 'Telangana', 'Kerala', 'Tamil Nadu', 'Karnataka'];

const emptyForm = {
  aadhaarNumber: '', fullName: '', gender: '', dob: '', studentClass: '',
  parentName: '', mobile: '', email: '', referralNumber: '',
  schoolType: '', schoolName: '', schoolAddress: '', cityVillage: '',
  state: '', district: '', pincode: '', medium: 'English',
  declaration: false, termsAccepted: false,
};

const formatDob = (value) => {
  const cleaned = value.replace(/\D/g, '').slice(0, 8);
  if (cleaned.length <= 2) return cleaned;
  if (cleaned.length <= 4) return `${cleaned.slice(0, 2)}/${cleaned.slice(2)}`;
  return `${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}/${cleaned.slice(4, 8)}`;
};

const STEP_LABELS = ['Student Details', 'Payment', 'Confirmation'];

const BdmRegisterStudent = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const continueId = searchParams.get('continue');

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(emptyForm);
  const [registrationId, setRegistrationId] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [aadhaarUrl, setAadhaarUrl] = useState('');
  const [orphanCertUrl, setOrphanCertUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingAadhaar, setUploadingAadhaar] = useState(false);
  const [uploadingOrphanCert, setUploadingOrphanCert] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [bdm, setBdm] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('ONLINE');
  const [cashConfirmed, setCashConfirmed] = useState(false);
  const [paying, setPaying] = useState(false);
  const isOrphan = form.schoolType === 'Orphan Student';
  const [loadingExisting, setLoadingExisting] = useState(Boolean(continueId));

  useEffect(() => {
    // Fetched fresh on every visit to this page, not read from
    // localStorage — cashPaymentEnabled must reflect whatever the admin has
    // set right now, in case it changed since this BDM last logged in.
    bdmApi.get('/bdm/me').then((res) => setBdm(res.data.data)).catch(() => {});
  }, []);

  // "Continue" from the Pending Registrations list on the dashboard —
  // reloads everything already saved for this registration (the same row,
  // found via GET /bdm/registrations/:id, which already 403s if this BDM
  // isn't the one who created it) and resumes at whichever step is next,
  // instead of starting a blank form and creating a duplicate registration.
  useEffect(() => {
    if (!continueId) {
      // Covers navigating straight from a "?continue=..." URL to the plain
      // "Register Student" nav link — React Router keeps the same component
      // instance alive across a search-param-only change on the same route,
      // so without this the form would silently keep showing the previous
      // registration's data and registrationId, and the next save would
      // update THAT student instead of creating a new one.
      setForm(emptyForm);
      setRegistrationId('');
      setPhotoUrl('');
      setAadhaarUrl('');
      setOrphanCertUrl('');
      setStep(1);
      setLoadingExisting(false);
      return;
    }
    let cancelled = false;
    setLoadingExisting(true);
    bdmApi.get(`/bdm/registrations/${continueId}`)
      .then((res) => {
        if (cancelled) return;
        const data = res.data.data;
        setForm({
          aadhaarNumber: data.aadhaarNumber || '',
          fullName: data.fullName || '',
          gender: data.gender || '',
          dob: data.dob || '',
          studentClass: data.studentClass || '',
          parentName: data.parentName || '',
          mobile: data.mobile || '',
          email: data.email || '',
          referralNumber: data.referralNumber || '',
          schoolType: data.schoolType || '',
          schoolName: data.schoolName || '',
          schoolAddress: data.schoolAddress || '',
          cityVillage: data.cityVillage || '',
          state: data.state || '',
          district: data.district || '',
          pincode: data.pincode || '',
          medium: data.medium || 'English',
          declaration: Boolean(data.declaration),
          termsAccepted: Boolean(data.termsAccepted),
        });
        setRegistrationId(data.registrationId || continueId);
        setPhotoUrl(data.photoUrl || '');
        setAadhaarUrl(data.aadhaarUrl || '');
        setOrphanCertUrl(data.orphanCertificateUrl || '');
        // An Orphan Student registration never reaches step 2 (there is no
        // payment method to choose - see submitStudentDetails) - if it
        // shows up here as "pending" at all, it's because the documents
        // step (including the certificate) was never finished. Always
        // resume such a record at step 1, not step 2.
        setStep(data.stepCompletedDocuments && data.schoolType !== 'Orphan Student' ? 2 : 1);
      })
      .catch((err) => setError(err.response?.data?.message || 'Could not load this registration'))
      .finally(() => { if (!cancelled) setLoadingExisting(false); });
    return () => { cancelled = true; };
  }, [continueId]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const amountPreview = useMemo(() => {
    if (form.schoolType === 'Orphan Student') return 0;
    if (form.schoolType === 'Private School') return 299;
    if (form.schoolType === 'Government School') return 99;
    return null;
  }, [form.schoolType]);

  const UPLOAD_ENDPOINTS = { photo: 'photo', aadhaar: 'aadhaar', orphanCert: 'orphan-certificate' };
  const uploadFile = async (file, kind) => {
    const setBusy = kind === 'photo' ? setUploadingPhoto : kind === 'aadhaar' ? setUploadingAadhaar : setUploadingOrphanCert;
    const setUrl = kind === 'photo' ? setPhotoUrl : kind === 'aadhaar' ? setAadhaarUrl : setOrphanCertUrl;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await bdmApi.post(`/upload/${UPLOAD_ENDPOINTS[kind]}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUrl(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to upload ${kind}`);
    } finally {
      setBusy(false);
    }
  };

  const validateBasic = () => {
    const required = [
      ['aadhaarNumber', 'Aadhaar number'], ['fullName', 'Full name'], ['gender', 'Gender'],
      ['dob', 'Date of birth'], ['studentClass', 'Class'], ['parentName', 'Parent/Guardian name'],
      ['mobile', 'Mobile number'], ['email', 'Email'], ['schoolType', 'School type'],
      ['schoolName', 'School name'], ['schoolAddress', 'School address'], ['cityVillage', 'City/Village'],
      ['state', 'State'], ['district', 'District'], ['pincode', 'PIN code'],
    ];
    for (const [key, label] of required) {
      if (!String(form[key] || '').trim()) return `${label} is required`;
    }
    if (form.aadhaarNumber.length !== 12) return 'Aadhaar number must be 12 digits';
    if (form.mobile.length !== 10) return 'Mobile number must be 10 digits';
    if (form.dob.length !== 10) return 'Date of birth must be in DD/MM/YYYY format';
    if (!photoUrl) return 'Please upload the student photo';
    if (!aadhaarUrl) return 'Please upload the Aadhaar document';
    if (form.schoolType === 'Orphan Student' && !orphanCertUrl) return 'Please upload the Orphan Certificate';
    if (!form.declaration) return 'Please accept the declaration to continue';
    return '';
  };

  const submitStudentDetails = async () => {
    const validationError = validateBasic();
    if (validationError) { setError(validationError); return; }
    setError('');
    setSaving(true);
    try {
      const basicRes = await bdmApi.post('/bdm/register-student/save-step', {
        registrationId: registrationId || undefined,
        step: 'basic',
        data: form,
      });
      const regId = basicRes.data.data.registrationId;
      setRegistrationId(regId);

      // registrationService.saveStep() validates the Aadhaar number on
      // EVERY step (it's the same shared code path the public registration
      // form uses, which always keeps the whole form in one state object
      // and so always resends it) — sending only the documents-specific
      // fields here used to omit aadhaarNumber entirely and made this call
      // fail on every single registration with "Aadhaar number must be 12
      // digits…" even for a perfectly valid one. Send the full form again,
      // same as the basic-step call, so the same validation logic sees the
      // same complete data both times.
      await bdmApi.post('/bdm/register-student/save-step', {
        registrationId: regId,
        step: 'documents',
        data: { ...form, photoUrl, aadhaarUrl, orphanCertificateUrl: orphanCertUrl },
      });

      // Orphan Student: requirement #4 — no payment method choice, no
      // gateway, no "make a payment" prompt of any kind. Complete the
      // registration automatically right here and skip step 2 entirely.
      if (isOrphan) {
        const res = await bdmApi.post('/bdm/register-student/orphan-complete', { registrationId: regId });
        navigate('/bdm/registration-success', { state: res.data.data });
        return;
      }

      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save student details');
    } finally {
      setSaving(false);
    }
  };

  const payOnline = async () => {
    setError('');
    setPaying(true);
    try {
      const res = await bdmApi.post('/bdm/register-student/online-payment', { registrationId });
      const orderData = res.data.data;

      // Same hidden-form POST used by the public registration flow
      // (frontend/src/pages/Register.jsx initiateEasebuzzPayment) — the
      // browser leaves this page entirely and lands back on the existing
      // /payment-response -> /payment-success pages once Easebuzz redirects.
      const form2 = document.createElement('form');
      form2.method = 'POST';
      form2.action = orderData.easebuzzUrl;
      const params = {
        key: orderData.key,
        txnid: orderData.txnid,
        amount: parseFloat(orderData.amount).toFixed(2),
        productinfo: orderData.productInfo,
        firstname: orderData.firstName,
        email: orderData.email,
        phone: orderData.phone,
        surl: orderData.returnUrl,
        furl: orderData.returnUrl,
        udf1: orderData.udf1 || '',
        udf2: orderData.udf2 || '',
        udf3: orderData.udf3 || '',
        udf4: orderData.udf4 || '',
        udf5: orderData.udf5 || '',
        hash: orderData.hash,
      };
      Object.entries(params).forEach(([key, value]) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = key;
        input.value = value;
        form2.appendChild(input);
      });
      document.body.appendChild(form2);
      form2.submit();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start online payment');
      setPaying(false);
    }
  };

  const confirmCash = async () => {
    if (!cashConfirmed) return;
    setError('');
    setPaying(true);
    try {
      const res = await bdmApi.post('/bdm/register-student/cash-payment', {
        registrationId,
        confirmed: true,
      });
      navigate('/bdm/registration-success', { state: res.data.data });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not complete cash registration');
    } finally {
      setPaying(false);
    }
  };

  if (loadingExisting) {
    return <div className="adm-panel">Loading registration…</div>;
  }

  return (
    <>
      <div className="adm-header">
        <div>
          <h2>{continueId ? 'Continue Registration' : 'Register New Student'}</h2>
          <div className="sub">
            {continueId
              ? `Resuming ${registrationId} — previously saved details are pre-filled below`
              : 'No OTP required — direct registration on behalf of the student'}
          </div>
        </div>
      </div>

      <div className="bdm-steps">
        {STEP_LABELS.map((label, i) => (
          <div key={label} className={`bdm-step ${step === i + 1 ? 'active' : ''} ${step > i + 1 ? 'done' : ''}`}>
            <span className="bdm-step-badge">{step > i + 1 ? '✓' : i + 1}</span>
            <span>{label}</span>
          </div>
        ))}
      </div>

      {error && <div className="adm-panel" style={{ background: '#fee2e2', border: '1px solid #fecaca', color: '#b91c1c' }}>{error}</div>}

      {step === 1 && (
        <div className="adm-panel">
          <h3>Student &amp; School Details</h3>
          <div className="adm-field-grid">
            <div className="adm-field"><label>Aadhaar Number *</label>
              <input value={form.aadhaarNumber} maxLength={12}
                onChange={(e) => set('aadhaarNumber', e.target.value.replace(/\D/g, '').slice(0, 12))} /></div>
            <div className="adm-field"><label>Full Name *</label>
              <input value={form.fullName} onChange={(e) => set('fullName', e.target.value)} /></div>
            <div className="adm-field"><label>Gender *</label>
              <select value={form.gender} onChange={(e) => set('gender', e.target.value)}>
                <option value="">—</option>{GENDERS.map((g) => <option key={g}>{g}</option>)}
              </select></div>
            <div className="adm-field"><label>Date of Birth (DD/MM/YYYY) *</label>
              <input value={form.dob} maxLength={10} placeholder="DD/MM/YYYY"
                onChange={(e) => set('dob', formatDob(e.target.value))} /></div>
            <div className="adm-field"><label>Class *</label>
              <select value={form.studentClass} onChange={(e) => set('studentClass', e.target.value)}>
                <option value="">—</option>{CLASSES.map((c) => <option key={c} value={c}>Class {c}</option>)}
              </select></div>
            <div className="adm-field"><label>Parent/Guardian Name *</label>
              <input value={form.parentName} onChange={(e) => set('parentName', e.target.value)} /></div>
            <div className="adm-field"><label>Mobile Number *</label>
              <input value={form.mobile} maxLength={10}
                onChange={(e) => set('mobile', e.target.value.replace(/\D/g, '').slice(0, 10))} /></div>
            <div className="adm-field"><label>Email *</label>
              <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></div>
            <div className="adm-field"><label>Referral Number</label>
              <input value={form.referralNumber} onChange={(e) => set('referralNumber', e.target.value)} /></div>
            <div className="adm-field"><label>School Type *</label>
              <select value={form.schoolType} onChange={(e) => set('schoolType', e.target.value)}>
                <option value="">—</option>{SCHOOL_TYPES.map((s) => <option key={s}>{s}</option>)}
              </select></div>
            <div className="adm-field"><label>School Name *</label>
              <input value={form.schoolName} onChange={(e) => set('schoolName', e.target.value)} /></div>
            <div className="adm-field"><label>School Address *</label>
              <input value={form.schoolAddress} onChange={(e) => set('schoolAddress', e.target.value)} /></div>
            <div className="adm-field"><label>City/Village *</label>
              <input value={form.cityVillage} onChange={(e) => set('cityVillage', e.target.value)} /></div>
            <div className="adm-field"><label>State *</label>
              <select value={form.state} onChange={(e) => set('state', e.target.value)}>
                <option value="">—</option>{STATES.map((s) => <option key={s}>{s}</option>)}
              </select></div>
            <div className="adm-field"><label>District *</label>
              <input value={form.district} onChange={(e) => set('district', e.target.value)} /></div>
            <div className="adm-field"><label>PIN Code *</label>
              <input value={form.pincode} maxLength={6}
                onChange={(e) => set('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))} /></div>
            <div className="adm-field"><label>Medium</label>
              <input value={form.medium} onChange={(e) => set('medium', e.target.value)} /></div>
          </div>

          {isOrphan ? (
            <p style={{ fontSize: 13, color: '#15803d', marginTop: 12, fontWeight: 600 }}>
              🎓 Orphan Student — the examination fee is waived. No payment will be collected.
            </p>
          ) : amountPreview != null && (
            <p style={{ fontSize: 13, color: '#64748b', marginTop: 12 }}>Exam fee for this school type: <strong>₹{amountPreview}</strong> (final amount is always re-verified by the server)</p>
          )}

          <h3 style={{ marginTop: 24 }}>Documents</h3>
          <div className="adm-field-grid">
            <div className="adm-field">
              <label>Student Photo *</label>
              <input type="file" accept="image/*" disabled={uploadingPhoto}
                onChange={(e) => e.target.files[0] && uploadFile(e.target.files[0], 'photo')} />
              {uploadingPhoto && <small>Uploading…</small>}
              {photoUrl && !uploadingPhoto && <small style={{ color: '#15803d' }}>✓ Photo uploaded</small>}
            </div>
            <div className="adm-field">
              <label>Aadhaar Document *</label>
              <input type="file" accept="image/*,application/pdf" disabled={uploadingAadhaar}
                onChange={(e) => e.target.files[0] && uploadFile(e.target.files[0], 'aadhaar')} />
              {uploadingAadhaar && <small>Uploading…</small>}
              {aadhaarUrl && !uploadingAadhaar && <small style={{ color: '#15803d' }}>✓ Document uploaded</small>}
            </div>
            {isOrphan && (
              <div className="adm-field">
                <label>Orphan Certificate *</label>
                <input type="file" accept="image/*,application/pdf" disabled={uploadingOrphanCert}
                  onChange={(e) => e.target.files[0] && uploadFile(e.target.files[0], 'orphanCert')} />
                {uploadingOrphanCert && <small>Uploading…</small>}
                {orphanCertUrl && !uploadingOrphanCert && <small style={{ color: '#15803d' }}>✓ Certificate uploaded</small>}
              </div>
            )}
          </div>

          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: 18, fontSize: 13.5, color: '#334155' }}>
            <input type="checkbox" checked={form.declaration} onChange={(e) => set('declaration', e.target.checked)} style={{ marginTop: 3 }} />
            I declare that the information provided by the student/parent is accurate to the best of my knowledge. *
          </label>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: 10, fontSize: 13.5, color: '#334155' }}>
            <input type="checkbox" checked={form.termsAccepted} onChange={(e) => set('termsAccepted', e.target.checked)} style={{ marginTop: 3 }} />
            The student/parent has agreed to the Terms &amp; Conditions and Privacy Policy.
          </label>

          <div style={{ marginTop: 24 }}>
            <button className="adm-btn" onClick={submitStudentDetails} disabled={saving || uploadingPhoto || uploadingAadhaar || uploadingOrphanCert}>
              {saving ? (isOrphan ? 'Completing…' : 'Saving…') : (isOrphan ? 'Complete Registration (Free) →' : 'Continue to Payment →')}
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="adm-panel">
          <h3>Payment Method</h3>
          <p style={{ fontSize: 13.5, color: '#64748b' }}>Registration ID: <strong>{registrationId}</strong></p>

          <div className="bdm-pay-options">
            <label className={`bdm-pay-card ${paymentMethod === 'ONLINE' ? 'selected' : ''}`}>
              <input type="radio" name="paymentMethod" checked={paymentMethod === 'ONLINE'} onChange={() => setPaymentMethod('ONLINE')} />
              <div>
                <strong>💳 Online Payment</strong>
                <p>Student/parent pays via the existing secure payment gateway (Easebuzz).</p>
              </div>
            </label>

            {bdm?.cashPaymentEnabled ? (
              <label className={`bdm-pay-card ${paymentMethod === 'CASH' ? 'selected' : ''}`}>
                <input type="radio" name="paymentMethod" checked={paymentMethod === 'CASH'} onChange={() => setPaymentMethod('CASH')} />
                <div>
                  <strong>💵 Cash Payment</strong>
                  <p>You have collected the examination fee in cash from the student.</p>
                </div>
              </label>
            ) : (
              <div className="bdm-pay-card disabled">
                <div>
                  <strong>💵 Cash Payment — not available</strong>
                  <p>Your account does not have cash collection permission. Contact the administrator.</p>
                </div>
              </div>
            )}
          </div>

          {paymentMethod === 'CASH' && bdm?.cashPaymentEnabled && (
            <div className="bdm-cash-confirm">
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <input type="checkbox" checked={cashConfirmed} onChange={(e) => setCashConfirmed(e.target.checked)} style={{ marginTop: 3 }} />
                <span>Confirm that you have collected the examination fee in cash from the student.</span>
              </label>
            </div>
          )}

          <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
            <button className="adm-btn ghost" onClick={() => setStep(1)} disabled={paying}>← Back</button>
            {paymentMethod === 'ONLINE' ? (
              <button className="adm-btn" onClick={payOnline} disabled={paying}>
                {paying ? 'Redirecting…' : 'Proceed to Pay Online →'}
              </button>
            ) : (
              <button className="adm-btn green" onClick={confirmCash} disabled={paying || !cashConfirmed}>
                {paying ? 'Completing…' : 'Confirm & Complete Registration'}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default BdmRegisterStudent;
