import { ImageResponse } from 'next/og';

export const alt = 'CLATians — CLAT and law entrance coaching, Patna and online';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 80, color: 'white', background: 'linear-gradient(135deg, #07133B 0%, #0047B3 60%, #0056D2 100%)' }}>
        <div style={{ fontSize: 96, fontWeight: 800 }}>CLATians</div>
        <div style={{ fontSize: 44, marginTop: 16 }}>CLAT &amp; law entrance coaching</div>
        <div style={{ fontSize: 30, marginTop: 40, color: '#B8D0FF' }}>CLAT · AILET · CUET · MH-CET Law · AIL LET — Patna and online</div>
      </div>
    ),
    size,
  );
}
