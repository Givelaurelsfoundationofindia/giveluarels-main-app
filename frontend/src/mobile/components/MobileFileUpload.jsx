import React, { useRef } from 'react';
import MobileButton from './MobileButton';

// Presentational only — deliberately does not know about the upload API.
// The existing upload endpoints (/api/upload/photo, /api/upload/aadhaar,
// /api/upload/orphan-certificate — see backend/src/routes/upload.routes.js)
// and their axios calls stay exactly where they already work (Register.js /
// BdmRegisterStudent.jsx); this component only hands back the picked File
// via onFileSelect so Phase 4 page code can call the existing upload
// function, not a new one.
//
// Uses a plain <input type="file">, same as the existing desktop forms —
// Capacitor's Android bridge already wires this to the native
// camera/gallery/file chooser (BridgeWebChromeClient), no extra plugin
// code needed. `capture="environment"` hints the camera as the default
// choice on the picker without removing the gallery/file options.
export default function MobileFileUpload({
  label,
  accept = 'image/*',
  useCamera = false,
  uploading = false,
  uploaded = false,
  error,
  onFileSelect,
}) {
  const inputRef = useRef(null);

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onFileSelect?.(file);
    e.target.value = '';
  };

  return (
    <div className="mobile-field">
      {label && <label className="mobile-field-label">{label}</label>}
      <div className="mobile-upload">
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          capture={useCamera ? 'environment' : undefined}
          style={{ display: 'none' }}
          onChange={handleChange}
        />
        {uploaded ? (
          <p className="mobile-text-success">✓ Uploaded</p>
        ) : (
          <p className="mobile-text-caption" style={{ marginBottom: 12 }}>
            {useCamera ? 'Take a photo or choose from gallery' : 'Choose a file to upload'}
          </p>
        )}
        <MobileButton
          variant="secondary"
          loading={uploading}
          onClick={() => inputRef.current?.click()}
          style={{ width: 'auto', minWidth: 160, margin: '0 auto' }}
        >
          {uploaded ? 'Replace' : 'Select File'}
        </MobileButton>
      </div>
      {error && <p className="mobile-text-error" style={{ marginTop: 6 }}>{error}</p>}
    </div>
  );
}
