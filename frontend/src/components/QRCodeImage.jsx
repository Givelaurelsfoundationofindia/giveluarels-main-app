import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

const QRCodeImage = ({ value, size = 160, label = 'Verification QR code' }) => {
  const [image, setImage] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setImage('');
    setError(false);
    if (!value) {
      setError(true);
      return () => { active = false; };
    }
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#101828', light: '#ffffff' }
    }).then((dataUrl) => {
      if (active) setImage(dataUrl);
    }).catch(() => {
      if (active) setError(true);
    });
    return () => { active = false; };
  }, [size, value]);

  if (error) {
    return <div role="status" style={{ padding: 12, color: '#64748b', fontSize: 12, textAlign: 'center' }}>QR code unavailable</div>;
  }
  if (!image) {
    return <div role="status" style={{ padding: 12, color: '#64748b', fontSize: 12, textAlign: 'center' }}>Preparing verification code…</div>;
  }
  return <img src={image} alt={label} width={size} height={size} style={{ display: 'block', maxWidth: '100%', height: 'auto', imageRendering: 'pixelated' }} />;
};

export default QRCodeImage;
