import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import bdmApi from '../../../bdm/bdmApi';
import { MobileButton, MobileLoader, MobileCard } from '../../components';
import WizardStepper from '../../registration/WizardStepper';
import StepStudentDetails from '../../registration/steps/StepStudentDetails';
import StepParentDetails from '../../registration/steps/StepParentDetails';
import StepSchoolDetails from '../../registration/steps/StepSchoolDetails';
import StepAddress from '../../registration/steps/StepAddress';
import StepDocuments from '../../registration/steps/StepDocuments';
import StepReview from '../../registration/steps/StepReview';
import {
  validateStudentDetails, validateParentDetails, validateSchoolDetails,
  validateAddress, validateDocuments, hasErrors,
} from '../../registration/validation';
import { getFeeAmount, formatCurrency } from '../../../utils/paymentUtils';

const STEP_LABELS = ['Student', 'Parent', 'School', 'Address', 'Documents', 'Review', 'Payment'];

// BDM registration wizard - reuses the exact same step components as the
// student self-registration wizard (Group B), since the field set and
// backend validation are identical (registrationService.saveStep() is
// the same function either way; only `actor` differs). Differs from the
// student flow only where the backend itself differs:
//  - School Details offers "Orphan Student" (allowOrphan) - backend-
//    enforced BDM-only (BDM_SCHOOL_TYPES), not just hidden here.
//  - Documents step also asks for the Orphan Certificate when relevant.
//  - No OTP/ownerMobile - the BDM's own JWT is the proof of authorship
//    (see backend/src/routes/bdm.routes.js register-student/save-step).
//  - Payment step branches to online/cash (cash only if this BDM's
//    cash_payment_enabled, re-read fresh from the backend on every visit,
//    never cached) or - for Orphan Student - completes automatically
//    with no payment step at all, matching BdmRegisterStudent.jsx exactly.
export default function MobileBdmRegisterStudent() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const continueId = searchParams.get('continue');

  const [step, setStep] = useState(0);
  const [data, setData] = useState({});
  const [errors, setErrors] = useState({});
  const [registrationId, setRegistrationId] = useState('');
  const [loadingExisting, setLoadingExisting] = useState(Boolean(continueId));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [bdm, setBdm] = useState(null);
  const [paying, setPaying] = useState(false);
  const [cashConfirmed, setCashConfirmed] = useState(false);

  const isOrphan = data.schoolType === 'Orphan Student';

  useEffect(() => {
    // Fetched fresh, not cached - cash_payment_enabled must reflect
    // whatever the admin has set right now (see bdm.routes.js comments).
    bdmApi.get('/bdm/me').then((res) => setBdm(res.data.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!continueId) { setLoadingExisting(false); return; }
    let cancelled = false;
    setLoadingExisting(true);
    bdmApi.get(`/bdm/registrations/${continueId}`)
      .then((res) => {
        if (cancelled) return;
        const reg = res.data.data;
        setData(reg);
        setRegistrationId(reg.registrationId || continueId);
        setStep(reg.stepCompletedDocuments && reg.schoolType !== 'Orphan Student' ? 5 : 0);
      })
      .catch((err) => setSaveError(err.response?.data?.message || 'Could not load this registration'))
      .finally(() => { if (!cancelled) setLoadingExisting(false); });
    return () => { cancelled = true; };
  }, [continueId]);

  const onChange = (field, value) => setData((d) => ({ ...d, [field]: value }));

  const saveBasic = useCallback(async () => {
    setSaving(true);
    setSaveError('');
    try {
      const res = await bdmApi.post('/bdm/register-student/save-step', {
        registrationId: registrationId || undefined,
        step: 'basic',
        data: {
          aadhaarNumber: data.aadhaarNumber,
          fullName: data.fullName, gender: data.gender, dob: data.dob, studentClass: data.studentClass,
          parentName: data.parentName, mobile: data.mobile, email: data.email,
          schoolType: data.schoolType, schoolName: data.schoolName, schoolAddress: data.schoolAddress, medium: data.medium,
          cityVillage: data.cityVillage, state: data.state, district: data.district, pincode: data.pincode,
        },
      });
      setRegistrationId(res.data.data.registrationId);
      setStep(4);
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Could not save student details');
    } finally {
      setSaving(false);
    }
  }, [data, registrationId]);

  const saveDocumentsAndProceed = useCallback(async () => {
    setSaving(true);
    setSaveError('');
    try {
      await bdmApi.post('/bdm/register-student/save-step', {
        registrationId,
        step: 'documents',
        data: {
          aadhaarNumber: data.aadhaarNumber,
          photoUrl: data.photoUrl, aadhaarUrl: data.aadhaarUrl, orphanCertificateUrl: data.orphanCertificateUrl,
          declaration: data.declaration, termsAccepted: data.termsAccepted,
        },
      });

      if (isOrphan) {
        const res = await bdmApi.post('/bdm/register-student/orphan-complete', { registrationId });
        navigate('/bdm/registration-success', { state: res.data.data });
        return;
      }
      setStep(5);
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Could not save documents');
    } finally {
      setSaving(false);
    }
  }, [data, registrationId, isOrphan, navigate]);

  const onNext = async () => {
    setSaveError('');
    if (step === 0) { const e = validateStudentDetails(data); setErrors(e); if (!hasErrors(e)) setStep(1); }
    else if (step === 1) { const e = validateParentDetails(data); setErrors(e); if (!hasErrors(e)) setStep(2); }
    else if (step === 2) { const e = validateSchoolDetails(data); setErrors(e); if (!hasErrors(e)) setStep(3); }
    else if (step === 3) { const e = validateAddress(data); setErrors(e); if (!hasErrors(e)) await saveBasic(); }
    else if (step === 4) { const e = validateDocuments(data, { requireOrphanCert: isOrphan }); setErrors(e); if (!hasErrors(e)) await saveDocumentsAndProceed(); }
    else if (step === 5) { setStep(6); }
  };

  const payOnline = async () => {
    setSaveError('');
    setPaying(true);
    try {
      const res = await bdmApi.post('/bdm/register-student/online-payment', { registrationId });
      const orderData = res.data.data;
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = orderData.easebuzzUrl;
      const params = {
        key: orderData.key, txnid: orderData.txnid, amount: parseFloat(orderData.amount).toFixed(2),
        productinfo: orderData.productInfo, firstname: orderData.firstName, email: orderData.email, phone: orderData.phone,
        surl: orderData.returnUrl, furl: orderData.returnUrl,
        udf1: orderData.udf1 || '', udf2: orderData.udf2 || '', udf3: orderData.udf3 || '', udf4: orderData.udf4 || '', udf5: orderData.udf5 || '',
        hash: orderData.hash,
      };
      Object.entries(params).forEach(([key, value]) => {
        const input = document.createElement('input');
        input.type = 'hidden'; input.name = key; input.value = value;
        form.appendChild(input);
      });
      document.body.appendChild(form);
      form.submit();
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Could not start online payment');
      setPaying(false);
    }
  };

  const confirmCash = async () => {
    if (!cashConfirmed) return;
    setSaveError('');
    setPaying(true);
    try {
      const res = await bdmApi.post('/bdm/register-student/cash-payment', { registrationId, confirmed: true });
      navigate('/bdm/registration-success', { state: res.data.data });
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Could not complete cash registration');
      setPaying(false);
    }
  };

  if (loadingExisting) return <MobileLoader label="Loading registration…" />;

  return (
    <div>
      <WizardStepper steps={STEP_LABELS} current={step} />

      {step === 0 && <StepStudentDetails data={data} onChange={onChange} errors={errors} />}
      {step === 1 && <StepParentDetails data={data} onChange={onChange} errors={errors} />}
      {step === 2 && <StepSchoolDetails data={data} onChange={onChange} errors={errors} allowOrphan />}
      {step === 3 && <StepAddress data={data} onChange={onChange} errors={errors} />}
      {step === 4 && <StepDocuments data={data} onChange={onChange} errors={errors} showOrphanCert={isOrphan} />}
      {step === 5 && <StepReview data={data} onChange={onChange} feeLabel={isOrphan ? 'Fee Waived — Orphan Student' : (data.schoolType ? formatCurrency(getFeeAmount(data.schoolType)) : null)} />}

      {step === 6 && (
        <MobileCard title="Payment Method">
          <p className="mobile-text-body" style={{ fontWeight: 700, fontSize: 22, marginBottom: 12 }}>{formatCurrency(getFeeAmount(data.schoolType))}</p>
          <MobileButton onClick={payOnline} loading={paying}>Pay Online (Easebuzz)</MobileButton>

          {bdm?.cashPaymentEnabled ? (
            <div style={{ marginTop: 16 }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minHeight: 'var(--mobile-touch-min)' }}>
                <input type="checkbox" checked={cashConfirmed} onChange={(e) => setCashConfirmed(e.target.checked)} style={{ width: 20, height: 20, marginTop: 2 }} />
                <span className="mobile-text-body">I confirm that I have collected the examination fee in cash from the student.</span>
              </label>
              <MobileButton variant="secondary" onClick={confirmCash} loading={paying} disabled={!cashConfirmed} style={{ marginTop: 10 }}>
                Confirm Cash Payment
              </MobileButton>
            </div>
          ) : (
            <p className="mobile-text-caption" style={{ marginTop: 12 }}>Cash payment is not enabled for your account. Contact the administrator if you need cash collection enabled.</p>
          )}
        </MobileCard>
      )}

      {saveError && <p className="mobile-text-error" style={{ margin: '12px 0' }}>{saveError}</p>}

      {step < 6 && (
        <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
          {step > 0 && <MobileButton variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={saving}>Back</MobileButton>}
          <MobileButton onClick={onNext} loading={saving}>{step === 5 ? 'Proceed to Payment' : 'Next'}</MobileButton>
        </div>
      )}
    </div>
  );
}
