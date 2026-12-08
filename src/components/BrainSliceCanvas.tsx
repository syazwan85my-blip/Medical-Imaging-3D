import { useEffect, useRef } from 'react';
import { ModalityId } from '../types';

interface BrainSliceCanvasProps {
  modalityId?: ModalityId;
  tr?: number;
  te?: number;
  flipAngle?: number;
  motionArtifact?: boolean;
  aliasingArtifact?: boolean;
  metalArtifact?: boolean;
  className?: string;
}

// Bloch Spin-Echo/GRE signal intensity model
function blochSignal(pd: number, t1: number, t2: number, tr: number, te: number, flipDeg: number): number {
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
  className = '',
}: BrainSliceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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
      // Modality-appropriate crisp 2D diagnostic rendering for non-MRI modules
      ctx.save();
      if (modalityId === 'ct' || modalityId === 'dexa') {
        // Axial CT Phantom / Abdomen-Chest HU slice
        ctx.strokeStyle = '#3c494c';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, w * 0.42, 0, Math.PI * 2);
        ctx.stroke();

        // Body contour
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.ellipse(cx, cy, w * 0.36, h * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();

        // Lungs (dark air)
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(cx - w * 0.14, cy - h * 0.02, w * 0.12, h * 0.16, -0.15, 0, Math.PI * 2);
        ctx.ellipse(cx + w * 0.14, cy - h * 0.02, w * 0.12, h * 0.16, 0.15, 0, Math.PI * 2);
        ctx.fill();

        // Spine & Ribs (bright bone +1000 HU)
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(cx, cy + h * 0.16, w * 0.06, 0, Math.PI * 2);
        ctx.fill();

        // Heart / Mediastinum (+45 HU)
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.ellipse(cx + w * 0.03, cy - h * 0.04, w * 0.09, h * 0.1, 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (modalityId === 'us') {
        // Ultrasound B-mode phased-array sector scan
        ctx.beginPath();
        ctx.moveTo(cx, h * 0.1);
        ctx.arc(cx, h * 0.1, w * 0.78, Math.PI * 0.28, Math.PI * 0.72);
        ctx.closePath();
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.clip();
        // Tissue speckle striations
        for (let i = 0; i < 6; i++) {
          ctx.strokeStyle = `rgba(148, 163, 184, ${0.15 + (i % 2) * 0.12})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, h * 0.1, w * (0.2 + i * 0.1), Math.PI * 0.25, Math.PI * 0.75);
          ctx.stroke();
        }
        // Anechoic cyst / vessel
        ctx.fillStyle = '#030712';
        ctx.beginPath();
        ctx.ellipse(cx - 10, cy + 16, 22, 16, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6af2de';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (modalityId === 'spect' || modalityId === 'pet') {
        // Hot-spot tracer uptake overlay
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(cx, cy, w * 0.34, h * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();

        const grad = ctx.createRadialGradient(cx + 16, cy - 12, 4, cx + 16, cy - 12, 42);
        grad.addColorStop(0, '#F97316');
        grad.addColorStop(0.45, 'rgba(34, 211, 238, 0.7)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx + 16, cy - 12, 42, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#8aebff';
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(cx - 48, cy - 52);
        ctx.lineTo(cx + 62, cy + 28);
        ctx.stroke();
      } else {
        // X-ray / Fluoro / Mammo projection radiograph
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(cx - w * 0.3, cy - h * 0.36, w * 0.6, h * 0.72, 18);
        ctx.fill();
        // Thoracic / bone silhouette
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 4;
        for (let r = -2; r <= 2; r++) {
          ctx.beginPath();
          ctx.ellipse(cx, cy + r * 18, w * 0.22, h * 0.06, 0, 0, Math.PI);
          ctx.stroke();
        }
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(cx - 5, cy - h * 0.28, 10, h * 0.56);
      }
      ctx.restore();
      return;
    }

    // Compute tissue signals using Bloch equations
    // CSF: PD=1.0, T1=4000ms, T2=2000ms
    // Gray Matter: PD=0.85, T1=950ms, T2=100ms
    // White Matter: PD=0.72, T1=600ms, T2=80ms
    // Scalp/Fat: PD=0.90, T1=260ms, T2=60ms
    const rawCsf = blochSignal(1.0, 4000, 2000, tr, te, flipAngle);
    const rawGm = blochSignal(0.86, 950, 100, tr, te, flipAngle);
    const rawWm = blochSignal(0.74, 600, 80, tr, te, flipAngle);
    const rawFat = blochSignal(0.92, 260, 65, tr, te, flipAngle);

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

      // Outer Scalp / Subcutaneous Fat ring
      ctx.fillStyle = toGray(rawFat);
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.37, h * 0.43, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cortical Bone (dark signal void)
      ctx.fillStyle = '#0c1018';
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.34, h * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Outer Subarachnoid CSF rim
      ctx.fillStyle = toGray(rawCsf);
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.315, h * 0.375, 0, 0, Math.PI * 2);
      ctx.fill();

      // Gray Matter Cortex
      ctx.fillStyle = toGray(rawGm);
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.3, h * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cortical Sulci indentations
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

      // White Matter Centrum Semiovale (bilateral lobes)
      ctx.fillStyle = toGray(rawWm);
      ctx.beginPath();
      ctx.ellipse(cx - w * 0.09, cy, w * 0.13, h * 0.25, -0.08, 0, Math.PI * 2);
      ctx.ellipse(cx + w * 0.09, cy, w * 0.13, h * 0.25, 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Corpus Callosum bridge
      ctx.fillStyle = toGray(rawWm * 1.05);
      ctx.fillRect(cx - w * 0.07, cy - h * 0.09, w * 0.14, h * 0.16);

      // Deep Gray Matter (Thalami / Basal Ganglia)
      ctx.fillStyle = toGray(rawGm);
      ctx.beginPath();
      ctx.ellipse(cx - w * 0.07, cy + h * 0.02, w * 0.055, h * 0.08, 0.2, 0, Math.PI * 2);
      ctx.ellipse(cx + w * 0.07, cy + h * 0.02, w * 0.055, h * 0.08, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Interhemispheric Fissure
      ctx.strokeStyle = toGray(rawCsf);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - h * 0.36);
      ctx.lineTo(cx, cy + h * 0.36);
      ctx.stroke();

      // Lateral Ventricles (butterfly CSF chambers)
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

    // Motion artifact adds phase-encode ghosting replicates
    if (motionArtifact) {
      drawBrainFrame(-18, 0, 0.22);
      drawBrainFrame(18, 0, 0.22);
      drawBrainFrame(-9, 0, 0.35);
      drawBrainFrame(9, 0, 0.35);
    }

    drawBrainFrame(0, 0, 1.0);

    // Aliasing (wrap-around) folds left/right edges onto opposite sides
    if (aliasingArtifact) {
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

    // Metal susceptibility dipole void & bright pile-up halo
    if (metalArtifact) {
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
  }, [modalityId, tr, te, flipAngle, motionArtifact, aliasingArtifact, metalArtifact]);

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
