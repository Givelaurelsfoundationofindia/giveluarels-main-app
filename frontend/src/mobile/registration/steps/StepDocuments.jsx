import React, { useState } from 'react';
import axiosInstance from '../../../services/axiosConfig';
import { MobileFileUpload } from '../../components';

// Upload endpoints (/api/upload/photo, /api/upload/aadhaar,
// /api/upload/orphan-certificate) carry no auth requirement (see
// backend/src/routes/upload.routes.js) and are identical for the
// student and BDM flows, so this one component's upload calls are
// reused by both wizards rather than duplicated. Response `data` is the
// URL string itself, not an object (see that file's own comment).
async function uploadFile(endpoint, file) {
  const form = new FormData();
  form.append('file', file);
  const res = await axiosInstance.post(`/upload/${endpoint}`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  if (!res.data.success) throw new Error(res.data.message || 'Upload failed');
  return res.data.data;
}

export default function StepDocuments({ data, onChange, errors = {}, showOrphanCert = false }) {
  const [uploading, setUploading] = useState({});
  const [uploadError, setUploadError] = useState({});

  const handleUpload = async (key, endpoint, field) => async (file) => {
    setUploading((u) => ({ ...u, [key]: true }));
    setUploadError((e) => ({ ...e, [key]: null }));
    try {
      const url = await uploadFile(endpoint, file);
      onChange(field, url);
    } catch (err) {
      setUploadError((e) => ({ ...e, [key]: err.response?.data?.message || 'Upload failed. Please try again.' }));
    } finally {
      setUploading((u) => ({ ...u, [key]: false }));
    }
  };

  return (
    <div>
      <p className="mobile-text-section-title" style={{ marginBottom: 16 }}>Documents / Photo</p>

      <MobileFileUpload
        label="Student Photo *"
        accept="image/*"
        useCamera
        uploading={uploading.photo}
        uploaded={Boolean(data.photoUrl)}
        error={uploadError.photo || errors.photoUrl}
        onFileSelect={handleUpload('photo', 'photo', 'photoUrl')}
      />

      <MobileFileUpload
        label="Aadhaar Document *"
        accept="image/*,application/pdf"
        uploading={uploading.aadhaar}
        uploaded={Boolean(data.aadhaarUrl)}
        error={uploadError.aadhaar || errors.aadhaarUrl}
        onFileSelect={handleUpload('aadhaar', 'aadhaar', 'aadhaarUrl')}
      />

      {showOrphanCert && (
        <MobileFileUpload
          label="Orphan Certificate *"
          accept="image/*,application/pdf"
          uploading={uploading.orphan}
          uploaded={Boolean(data.orphanCertificateUrl)}
          error={uploadError.orphan || errors.orphanCertificateUrl}
          onFileSelect={handleUpload('orphan', 'orphan-certificate', 'orphanCertificateUrl')}
        />
      )}

      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: 16, minHeight: 'var(--mobile-touch-min)' }}>
        <input type="checkbox" checked={Boolean(data.declaration)} onChange={(e) => onChange('declaration', e.target.checked)} style={{ width: 20, height: 20, marginTop: 2 }} />
        <span className="mobile-text-body">I declare that the information provided is true and correct to the best of my knowledge.</span>
      </label>
      {errors.declaration && <p className="mobile-text-error" style={{ marginTop: 4 }}>{errors.declaration}</p>}

      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: 12, minHeight: 'var(--mobile-touch-min)' }}>
        <input type="checkbox" checked={Boolean(data.termsAccepted)} onChange={(e) => onChange('termsAccepted', e.target.checked)} style={{ width: 20, height: 20, marginTop: 2 }} />
        <span className="mobile-text-body">I accept the Terms & Conditions and Privacy Policy.</span>
      </label>
    </div>
  );
}
