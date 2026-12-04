import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

interface QrCodeSvgProps {
  passId: string;
  qrPayload?: string | null;
  size?: number;
}

export function QrCodeSvg({ passId, qrPayload, size = 128 }: QrCodeSvgProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const value = qrPayload || passId;

  useEffect(() => {
    let active = true;
    QRCode.toString(value, {
      type: 'svg',
      width: size,
      margin: 1,
      color: {
        dark: '#10131B',
        light: '#FFFFFF',
      },
    })
      .then((svg) => {
        if (active) setSvgMarkup(svg);
      })
      .catch(() => {
        if (active) setSvgMarkup('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (svgMarkup) {
    const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svgMarkup)}`;
    return (
      <img
        src={dataUrl}
        width={size}
        height={size}
        alt={`Verification QR Code for ${passId}`}
        className="block rounded-sm"
      />
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      aria-label={`Verification QR Code for ${passId}`}
      className="bg-white flex items-center justify-center text-xs text-slate-600"
    >
      {passId}
    </div>
  );
}
