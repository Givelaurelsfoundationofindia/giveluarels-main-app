import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../../services/axiosConfig';
import { devError } from '../../../utils/logger';
import { MobileButton, MobileLoader, MobileErrorState } from '../../components';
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

const STEP_LABELS = ['Student', 'Parent', 'School', 'Address', 'Documents', 'Review'];

// Student self-registration wizard. Submits to the SAME backend calls as
// the desktop Register.js: POST /registration/save-step with step
// 'basic' (steps 1-4 combined - the backend's BASIC_REQUIRED check needs
// every basic field in one call, not incremental partial saves) then
// 'documents' (step 5). Payment (step 7 in the suggested structure) is
// its own screen/route (Group C) - reached from Review's final button.
export default function MobileApplication() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [data, setData] = useState({ aadhaarNumber: sessionStorage.getItem('aadhaarNumber') || '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [registrationId, setRegistrationId] = useState(sessionStorage.getItem('registrationId') || '');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const regId = sessionStorage.getItem('registrationId');
    const mobile = sessionStorage.getItem('studentMobile');
    try {
      if (regId && mobile) {
        const res = await axiosInstance.get(`/registration/${regId}`, { params: { mobile } });
        const reg = res.data.data;
        if (reg) {
          setData((d) => ({ ...d, ...reg }));
          setRegistrationId(reg.registrationId);
          if (reg.stepCompletedDocuments) setStep(5);
          else if (reg.stepCompletedBasic) setStep(4);
        }
      }
    } catch (err) {
      devError('Application load error:', err);
      if (err.response && err.response.status !== 403) setLoadError('error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onChange = (field, value) => setData((d) => ({ ...d, [field]: value }));

  const onNext = async () => {
    setSaveError('');
    if (step === 0) {
      const e = validateStudentDetails(data);
      setErrors(e);
      if (hasErrors(e)) return;
      setStep(1);
    } else if (step === 1) {
      const e = validateParentDetails(data);
      setErrors(e);
      if (hasErrors(e)) return;
      setStep(2);
    } else if (step === 2) {
      const e = validateSchoolDetails(data);
      setErrors(e);
      if (hasErrors(e)) return;
      setStep(3);
    } else if (step === 3) {
      const e = validateAddress(data);
      setErrors(e);
      if (hasErrors(e)) return;
      await saveBasic();
    } else if (step === 4) {
      const e = validateDocuments(data);
      setErrors(e);
      if (hasErrors(e)) return;
      await saveDocuments();
    } else if (step === 5) {
      await saveReferralIfChanged();
      navigate('/student/dashboard/payment');
    }
  };

  const saveBasic = async () => {
    setSaving(true);
    try {
      const res = await axiosInstance.post('/registration/save-step', {
        registrationId,
        step: 'basic',
        data: {
          aadhaarNumber: data.aadhaarNumber,
          fullName: data.fullName, gender: data.gender, dob: data.dob, studentClass: data.studentClass,
          parentName: data.parentName, mobile: data.mobile, email: data.email,
          schoolType: data.schoolType, schoolName: data.schoolName, schoolAddress: data.schoolAddress, medium: data.medium,
          cityVillage: data.cityVillage, state: data.state, district: data.district, pincode: data.pincode,
        },
        ownerMobile: sessionStorage.getItem('studentMobile') || data.mobile,
      });
      if (res.data.success) {
        setRegistrationId(res.data.data.registrationId);
        setData((d) => ({ ...d, stepCompletedBasic: true }));
        sessionStorage.setItem('registrationId', res.data.data.registrationId);
        sessionStorage.setItem('studentMobile', data.mobile);
        setStep(4);
      } else {
        setSaveError(res.data.message || 'Could not save your details. Please try again.');
      }
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Could not save your details. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const saveDocuments = async () => {
    setSaving(true);
    try {
      const res = await axiosInstance.post('/registration/save-step', {
        registrationId,
        step: 'documents',
        data: {
          aadhaarNumber: data.aadhaarNumber,
          photoUrl: data.photoUrl, aadhaarUrl: data.aadhaarUrl,
          declaration: data.declaration, termsAccepted: data.termsAccepted,
        },
        ownerMobile: sessionStorage.getItem('studentMobile') || data.mobile,
      });
      if (res.data.success) setStep(5);
      else setSaveError(res.data.message || 'Could not save your documents. Please try again.');
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Could not save your documents. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const saveReferralIfChanged = async () => {
    if (!data.referralNumber) return;
    try {
      await axiosInstance.post('/registration/save-step', {
        registrationId,
        step: 'basic',
        data: { aadhaarNumber: data.aadhaarNumber, referralNumber: data.referralNumber, fullName: data.fullName, gender: data.gender, dob: data.dob, studentClass: data.studentClass, parentName: data.parentName, mobile: data.mobile, email: data.email, schoolType: data.schoolType, schoolName: data.schoolName, schoolAddress: data.schoolAddress, cityVillage: data.cityVillage, state: data.state, district: data.district, pincode: data.pincode },
        ownerMobile: sessionStorage.getItem('studentMobile') || data.mobile,
      });
    } catch (err) {
      devError('Referral save (non-blocking):', err);
    }
  };

  if (loading) return <MobileLoader label="Loading your application…" />;
  if (loadError) return <MobileErrorState kind={loadError} onRetry={load} />;

  return (
    <div>
      <WizardStepper steps={STEP_LABELS} current={step} />

      {step === 0 && (
        <StepStudentDetails
          data={data}
          onChange={onChange}
          errors={errors}
          identityLocked={Boolean(data.fullName)}
          additionalLocked={Boolean(data.stepCompletedBasic)}
        />
      )}
      {step === 1 && (
        <StepParentDetails
          data={data}
          onChange={onChange}
          errors={errors}
          mobileLocked={Boolean(data.mobile)}
          additionalLocked={Boolean(data.stepCompletedBasic)}
        />
      )}
      {step === 2 && <StepSchoolDetails data={data} onChange={onChange} errors={errors} />}
      {step === 3 && <StepAddress data={data} onChange={onChange} errors={errors} />}
      {step === 4 && <StepDocuments data={data} onChange={onChange} errors={errors} />}
      {step === 5 && <StepReview data={data} onChange={onChange} feeLabel={data.schoolType ? formatCurrency(getFeeAmount(data.schoolType)) : null} />}

      {saveError && <p className="mobile-text-error" style={{ margin: '12px 0' }}>{saveError}</p>}

      <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
        {step > 0 && (
          <MobileButton variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={saving}>Back</MobileButton>
        )}
        <MobileButton onClick={onNext} loading={saving}>
          {step === 5 ? 'Proceed to Payment' : 'Next'}
        </MobileButton>
      </div>
    </div>
  );
}
