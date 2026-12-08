import { useEffect, useRef } from 'react';
import { ModalityId } from '../types';
import { LabValues } from '../data/labConfigs';

interface BrainSliceCanvasProps {
  modalityId?: ModalityId;
  tr?: number;
  te?: number;
  flipAngle?: number;
  motionArtifact?: boolean;
  aliasingArtifact?: boolean;
  metalArtifact?: boolean;
  labVals?: LabValues;
  className?: string;
}

// Bloch Spin-Echo/GRE signal intensity model
function blochSignal(
  pd: number,
  t1: number,
  t2: number,
  tr: number,
  te: number,
  flipDeg: number
): number {
  const rad = (flipDeg * Math.PI) / 180;
  const recovery = 1 - Math.exp(-tr / t1);
  const decay = Math.exp(-te / t2);
  return pd * recovery * decay * Math.sin(rad);
}

export function BrainSliceCanvas({
  modalityId = 'mri',
  tr = 3200,
  te = 95,
  flipAngle = 90,
  motionArtifact = false,
  aliasingArtifact = false,
  metalArtifact = false,
  labVals,
  className = '',
}: BrainSliceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const effTr = labVals && modalityId === 'mri' ? labVals.p1 : tr;
  const effTe = labVals && modalityId === 'mri' ? labVals.p2 : te;
  const effFlip = labVals && modalityId === 'mri' ? labVals.p3 : flipAngle;
  const a1 = labVals ? labVals.a1 : motionArtifact;
  const a2 = labVals ? labVals.a2 : aliasingArtifact;
  const a3 = labVals ? labVals.a3 : metalArtifact;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, w, h);

    if (modalityId !== 'mri') {
      ctx.save();

      if (modalityId === 'ct') {
        const p1 = labVals?.p1 ?? 120;
        const p2 = labVals?.p2 ?? 180;
        const kvpFactor = (p1 - 80) / 60; // 0..1
        const masNoise = Math.max(0, (250 - p2) / 250);
        const bodyFill = Math.round(48 + kvpFactor * 26);

        if (a3) {
          ctx.globalAlpha = 0.72;
        }

        // Gantry FOV circle
        ctx.strokeStyle = '#3c494c';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, w * 0.43, 0, Math.PI * 2);
        ctx.stroke();

        // Body contour
        ctx.fillStyle = `rgb(${bodyFill}, ${bodyFill + 10}, ${bodyFill + 24})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, w * 0.36, h * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();

        // Lungs (dark air)
        ctx.fillStyle = '#0c121e';
        ctx.beginPath();
        ctx.ellipse(cx - w * 0.14, cy - h * 0.02, w * 0.12, h * 0.16, -0.15, 0, Math.PI * 2);
        ctx.ellipse(cx + w * 0.14, cy - h * 0.02, w * 0.12, h * 0.16, 0.15, 0, Math.PI * 2);
        ctx.fill();

        // Spine & Ribs (bright bone)
        const boneVal = Math.round(238 - kvpFactor * 35);
        ctx.fillStyle = `rgb(${boneVal}, ${boneVal}, ${Math.min(255, boneVal + 8)})`;
        ctx.beginPath();
        ctx.arc(cx, cy + h * 0.16, w * 0.06, 0, Math.PI * 2);
        ctx.fill();

        // Mediastinum
        ctx.fillStyle = `rgb(${bodyFill + 36}, ${bodyFill + 45}, ${bodyFill + 58})`;
        ctx.beginPath();
        ctx.ellipse(cx + w * 0.03, cy - h * 0.04, w * 0.09, h * 0.1, 0.2, 0, Math.PI * 2);
        ctx.fill();

        // Simulated quantum noise speckle when mAs is low
        if (masNoise > 0.15) {
          ctx.fillStyle = `rgba(223, 226, 240, ${masNoise * 0.14})`;
          for (let i = 0; i < Math.round(masNoise * 220); i++) {
            const nx = cx + (Math.sin(i * 12.9898) * 0.36) * w;
            const ny = cy + (Math.cos(i * 78.233) * 0.28) * h;
            ctx.fillRect(nx, ny, 1.5, 1.5);
          }
        }

        // Artifact 1: Ring Artifact
        if (a1) {
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, w * 0.19, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(138, 235, 255, 0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cx, cy, w * 0.26, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Artifact 2: Beam Hardening Streaks
        if (a2) {
          ctx.strokeStyle = 'rgba(10, 14, 23, 0.85)';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(cx - w * 0.26, cy + h * 0.05);
          ctx.lineTo(cx + w * 0.26, cy + h * 0.22);
          ctx.moveTo(cx - w * 0.24, cy + h * 0.2);
          ctx.lineTo(cx + w * 0.25, cy + h * 0.06);
          ctx.stroke();
        }
      } else if (modalityId === 'dexa') {
        const p1 = labVals?.p1 ?? 2.0;
        const p3 = labVals?.p3 ?? 0;
        const ratioNorm = ((p1 - 1.2) / 1.2); // 0..1
        const offsetScale = 1 + (p3 / 100) * 1.5;

        // Soft tissue region
        ctx.fillStyle = `rgba(30, 41, 59, ${0.55 - ratioNorm * 0.2})`;
        ctx.fillRect(cx - 58, cy - 86, 116, 172);

        // L1-L4 Lumbar Vertebrae
        for (let v = 0; v < 4; v++) {
          const vy = cy - 68 + v * 36;
          const lum = Math.min(245, Math.max(95, Math.round((155 + ratioNorm * 65) * offsetScale)));
          ctx.fillStyle = `rgb(${lum - 10}, ${lum}, ${Math.min(255, lum + 12)})`;
          ctx.beginPath();
          ctx.roundRect(cx - 26, vy, 52, 26, 5);
          ctx.fill();
          ctx.strokeStyle = a3 ? '#F59E0B' : '#22d3ee';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(cx - 32, vy - 3, 64, 32);
        }

        // Artifacts
        if (a1) {
          ctx.fillStyle = 'rgba(249, 115, 22, 0.75)';
          ctx.fillRect(cx - 42, cy - 30, 8, 66);
        }
        if (a2) {
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(cx + 38, cy + 45, 14, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (modalityId === 'us') {
        const freq = labVals?.p1 ?? 10;
        const depth = labVals?.p2 ?? 6;
        const gain = labVals?.p3 ?? 60;
        const gainAlpha = Math.min(1, Math.max(0.25, gain / 75));
        const depthScale = Math.max(0.45, Math.min(1, 10 / Math.max(depth, 4)));

        ctx.beginPath();
        ctx.moveTo(cx, h * 0.08);
        ctx.arc(cx, h * 0.08, w * 0.8, Math.PI * 0.28, Math.PI * 0.72);
        ctx.closePath();
        ctx.fillStyle = '#0c121e';
        ctx.fill();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.clip();

        // Tissue speckle bands scaled by frequency & gain
        const bandCount = Math.round(4 + freq * 0.6);
        for (let i = 0; i < bandCount; i++) {
          ctx.strokeStyle = `rgba(190, 210, 225, ${0.12 * gainAlpha + (i % 2) * 0.1 * gainAlpha})`;
          ctx.lineWidth = Math.max(1, 3.2 - freq * 0.14);
          ctx.beginPath();
          ctx.arc(cx, h * 0.08, w * (0.14 + i * (0.62 / bandCount)), Math.PI * 0.24, Math.PI * 0.76);
          ctx.stroke();
        }

        // Anechoic vessel/cyst scaled by depth
        const cystY = h * 0.08 + 85 * depthScale;
        const cystR = 20 * depthScale;
        ctx.fillStyle = '#020408';
        ctx.beginPath();
        ctx.ellipse(cx - 12, cystY, cystR * 1.15, cystR * 0.8, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6af2de';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Artifact 3: Posterior acoustic enhancement
        if (a3) {
          const enhGrad = ctx.createLinearGradient(0, cystY + cystR * 0.8, 0, h);
          enhGrad.addColorStop(0, 'rgba(138, 235, 255, 0.36)');
          enhGrad.addColorStop(1, 'rgba(138, 235, 255, 0.05)');
          ctx.fillStyle = enhGrad;
          ctx.fillRect(cx - 12 - cystR, cystY + cystR * 0.7, cystR * 2, h - cystY);
        }

        // Artifact 1: Acoustic shadowing from calcified stone
        if (a1) {
          ctx.fillStyle = '#f1f5f9';
          ctx.beginPath();
          ctx.arc(cx + 28, cystY - 12, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(2, 4, 8, 0.9)';
          ctx.fillRect(cx + 18, cystY - 8, 20, h - cystY);
        }

        // Artifact 2: Reverberation horizontal lines
        if (a2) {
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';
          ctx.lineWidth = 2;
          for (let r = 1; r <= 4; r++) {
            ctx.beginPath();
            ctx.moveTo(cx - 28, h * 0.18 + r * 18);
            ctx.lineTo(cx + 28, h * 0.18 + r * 18);
            ctx.stroke();
          }
        }
      } else if (modalityId === 'spect' || modalityId === 'pet') {
        const p1 = labVals?.p1 ?? 4.0;
        const p2 = labVals?.p2 ?? 1.8;
        const resSharpness = modalityId === 'spect' ? Math.max(0.4, 2.2 - p2 * 0.45) : Math.max(0.5, 1.4 - p1 * 0.08);
        const scatterOpacity = a1 ? 0.45 : 0.08;

        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(cx, cy, w * 0.34, h * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();

        const radius = Math.round(48 - resSharpness * 14);
        const grad = ctx.createRadialGradient(
          cx + (a2 ? 26 : 16),
          cy - 12,
          3,
          cx + (a2 ? 26 : 16),
          cy - 12,
          Math.max(18, radius)
        );
        grad.addColorStop(0, '#F97316');
        grad.addColorStop(0.45, 'rgba(34, 211, 238, 0.78)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx + (a2 ? 26 : 16), cy - 12, Math.max(18, radius), 0, Math.PI * 2);
        ctx.fill();

        if (scatterOpacity > 0.1) {
          ctx.fillStyle = `rgba(245, 158, 11, ${scatterOpacity})`;
          ctx.beginPath();
          ctx.ellipse(cx, cy, w * 0.32, h * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        if (a3) {
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.75)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, w * 0.25, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.strokeStyle = '#8aebff';
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(cx - 48, cy - 52);
        ctx.lineTo(cx + 62, cy + 28);
        ctx.stroke();
      } else {
        // X-ray / Fluoro / Mammo dynamic projection radiograph
        const kvp = modalityId === 'mammo' ? labVals?.p1 ?? 28 : labVals?.p1 ?? 78;
        const contrastScale =
          modalityId === 'mammo'
            ? Math.max(0.6, 1.35 - (kvp - 24) * 0.06)
            : Math.max(0.55, 1.3 - (kvp - 50) * 0.008);

        if (a1) {
          ctx.filter = 'blur(2px)';
        }

        const bgTone = Math.round(24 + (a2 ? 32 : 0));
        ctx.fillStyle = `rgb(${bgTone}, ${bgTone + 8}, ${bgTone + 20})`;
        ctx.beginPath();
        ctx.roundRect(cx - w * 0.32, cy - h * 0.38, w * 0.64, h * 0.76, 18);
        ctx.fill();

        if (modalityId === 'mammo') {
          // Mammographic glandular + microcalcifications
          ctx.fillStyle = `rgba(148, 163, 184, ${0.42 * contrastScale})`;
          ctx.beginPath();
          ctx.moveTo(cx - w * 0.26, cy - h * 0.3);
          ctx.quadraticCurveTo(cx + w * 0.25, cy, cx - w * 0.26, cy + h * 0.3);
          ctx.closePath();
          ctx.fill();

          // Microcalcification cluster
          ctx.fillStyle = '#f8fafc';
          [
            [cx - 8, cy - 12, 2.2],
            [cx + 2, cy - 6, 1.8],
            [cx - 3, cy + 4, 2.5],
            [cx + 8, cy + 2, 1.6],
          ].forEach(([mx, my, mr]) => {
            ctx.beginPath();
            ctx.arc(mx, my, mr, 0, Math.PI * 2);
            ctx.fill();
          });
        } else {
          // Ribcage & spine silhouette
          const ribLum = Math.min(248, Math.round(185 * contrastScale));
          ctx.strokeStyle = `rgb(${ribLum}, ${ribLum + 4}, ${Math.min(255, ribLum + 8)})`;
          ctx.lineWidth = 4;
          for (let r = -2; r <= 2; r++) {
            ctx.beginPath();
            ctx.ellipse(cx, cy + r * 18, w * 0.22, h * 0.06, 0, 0, Math.PI);
            ctx.stroke();
          }
          ctx.fillStyle = `rgb(${ribLum}, ${ribLum + 4}, ${Math.min(255, ribLum + 8)})`;
          ctx.fillRect(cx - 5, cy - h * 0.28, 10, h * 0.56);
        }

        // Artifact 3 (Heel Effect / Grid / Lag)
        if (a3) {
          const heelGrad = ctx.createLinearGradient(0, 0, 0, h);
          heelGrad.addColorStop(0, 'rgba(10, 14, 23, 0.65)');
          heelGrad.addColorStop(1, 'rgba(34, 211, 238, 0.18)');
          ctx.fillStyle = heelGrad;
          ctx.fillRect(cx - w * 0.32, cy - h * 0.38, w * 0.64, h * 0.76);
        }
      }
      ctx.restore();
      return;
    }

    // MRI Bloch Equations
    const rawCsf = blochSignal(1.0, 4000, 2000, effTr, effTe, effFlip);
    const rawGm = blochSignal(0.86, 950, 100, effTr, effTe, effFlip);
    const rawWm = blochSignal(0.74, 600, 80, effTr, effTe, effFlip);
    const rawFat = blochSignal(0.92, 260, 65, effTr, effTe, effFlip);

    const maxSig = Math.max(rawCsf, rawGm, rawWm, rawFat, 0.12);
    const toGray = (sig: number) => {
      const norm = Math.min(1, Math.max(0.06, sig / maxSig));
      const v = Math.round(norm * 242);
      return `rgb(${v}, ${Math.min(255, v + 4)}, ${Math.min(255, v + 8)})`;
    };

    const drawBrainFrame = (offsetX: number, offsetY: number, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(offsetX, offsetY);

      ctx.fillStyle = toGray(rawFat);
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.37, h * 0.43, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0c1018';
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.34, h * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = toGray(rawCsf);
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.315, h * 0.375, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = toGray(rawGm);
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.3, h * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = toGray(rawCsf);
      ctx.lineWidth = 2.2;
      const sulciAngles = [0.4, 0.95, 1.5, 2.2, 2.7, 3.6, 4.15, 4.7, 5.4, 5.9];
      sulciAngles.forEach((ang) => {
        const x1 = cx + Math.cos(ang) * w * 0.3;
        const y1 = cy + Math.sin(ang) * h * 0.36;
        const x2 = cx + Math.cos(ang) * w * 0.24;
        const y2 = cy + Math.sin(ang) * h * 0.29;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });

      ctx.fillStyle = toGray(rawWm);
      ctx.beginPath();
      ctx.ellipse(cx - w * 0.09, cy, w * 0.13, h * 0.25, -0.08, 0, Math.PI * 2);
      ctx.ellipse(cx + w * 0.09, cy, w * 0.13, h * 0.25, 0.08, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = toGray(rawWm * 1.05);
      ctx.fillRect(cx - w * 0.07, cy - h * 0.09, w * 0.14, h * 0.16);

      ctx.fillStyle = toGray(rawGm);
      ctx.beginPath();
      ctx.ellipse(cx - w * 0.07, cy + h * 0.02, w * 0.055, h * 0.08, 0.2, 0, Math.PI * 2);
      ctx.ellipse(cx + w * 0.07, cy + h * 0.02, w * 0.055, h * 0.08, -0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = toGray(rawCsf);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - h * 0.36);
      ctx.lineTo(cx, cy + h * 0.36);
      ctx.stroke();

      ctx.fillStyle = toGray(rawCsf);
      ctx.beginPath();
      ctx.moveTo(cx - 2, cy - h * 0.02);
      ctx.quadraticCurveTo(cx - w * 0.07, cy - h * 0.16, cx - w * 0.09, cy - h * 0.05);
      ctx.quadraticCurveTo(cx - w * 0.06, cy + h * 0.02, cx - w * 0.08, cy + h * 0.1);
      ctx.quadraticCurveTo(cx - w * 0.03, cy + h * 0.08, cx - 2, cy + h * 0.02);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx + 2, cy - h * 0.02);
      ctx.quadraticCurveTo(cx + w * 0.07, cy - h * 0.16, cx + w * 0.09, cy - h * 0.05);
      ctx.quadraticCurveTo(cx + w * 0.06, cy + h * 0.02, cx + w * 0.08, cy + h * 0.1);
      ctx.quadraticCurveTo(cx + w * 0.03, cy + h * 0.08, cx + 2, cy + h * 0.02);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    };

    if (a1) {
      drawBrainFrame(-18, 0, 0.22);
      drawBrainFrame(18, 0, 0.22);
      drawBrainFrame(-9, 0, 0.35);
      drawBrainFrame(9, 0, 0.35);
    }

    drawBrainFrame(0, 0, 1.0);

    if (a2) {
      ctx.save();
      ctx.globalAlpha = 0.68;
      ctx.drawImage(canvas, w * 0.72, 0, w * 0.28, h, 0, 0, w * 0.22, h);
      ctx.drawImage(canvas, 0, 0, w * 0.28, h, w * 0.78, 0, w * 0.22, h);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.restore();
    }

    if (a3) {
      const mx = cx + w * 0.14;
      const my = cy - h * 0.12;
      const haloGrad = ctx.createRadialGradient(mx, my, 10, mx, my, 32);
      haloGrad.addColorStop(0, '#020408');
      haloGrad.addColorStop(0.55, '#020408');
      haloGrad.addColorStop(0.76, 'rgba(244, 63, 94, 0.85)');
      haloGrad.addColorStop(0.9, 'rgba(138, 235, 255, 0.65)');
      haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(mx, my, 32, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [modalityId, effTr, effTe, effFlip, a1, a2, a3, labVals]);

  return (
    <canvas
      ref={canvasRef}
      width={256}
      height={256}
      aria-label="Simulated 2D medical imaging diagnostic slice"
      className={`w-full h-full object-contain ${className}`}
    />
  );
}
