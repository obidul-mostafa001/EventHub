interface QrCodeSvgProps {
  passId: string;
  size?: number;
}

export function QrCodeSvg({ passId, size = 128 }: QrCodeSvgProps) {
  const seed = passId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const offset = (seed % 3) * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      aria-label={`Demonstration QR Code for ${passId}`}
    >
      <rect width="128" height="128" fill="#FFFFFF" />
      <rect x="8" y="8" width="36" height="36" stroke="#10131B" strokeWidth="6" />
      <rect x="18" y="18" width="16" height="16" fill="#10131B" />
      <rect x="84" y="8" width="36" height="36" stroke="#10131B" strokeWidth="6" />
      <rect x="94" y="18" width="16" height="16" fill="#10131B" />
      <rect x="8" y="84" width="36" height="36" stroke="#10131B" strokeWidth="6" />
      <rect x="18" y="94" width="16" height="16" fill="#10131B" />
      <rect x="54" y={14 + offset} width="10" height="10" fill="#10131B" />
      <rect x={54 + offset} y="34" width="10" height="10" fill="#10131B" />
      <rect x="14" y={54 + offset} width="10" height="10" fill="#10131B" />
      <rect x="34" y="54" width="10" height="10" fill="#10131B" />
      <rect x="54" y="54" width="20" height="20" fill="#7167F5" />
      <rect x="84" y="54" width="12" height="12" fill="#10131B" />
      <rect x="106" y={54 + offset} width="12" height="12" fill="#10131B" />
      <rect x="54" y="84" width="14" height="14" fill="#10131B" />
      <rect x="78" y="84" width="12" height="12" fill="#10131B" />
      <rect x="102" y="84" width="16" height="16" fill="#10131B" />
      <rect x="78" y="106" width="20" height="12" fill="#10131B" />
    </svg>
  );
}
