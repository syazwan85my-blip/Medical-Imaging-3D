import { useState } from 'react';
import { ModalityData } from '../types';

interface ModalityThumbnailProps {
  modality: ModalityData;
  className?: string;
}

export function ModalityThumbnail({ modality, className = '' }: ModalityThumbnailProps) {
  const [imgError, setImgError] = useState(false);

  if (modality.thumbnailUrl && !imgError) {
    return (
      <img
        src={modality.thumbnailUrl}
        alt={`${modality.title.en} 3D cutaway illustration`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${className}`}
      />
    );
  }

  // Bespoke 3D-isometric scientific cutaway SVG illustrations for Fluoroscopy, Mammography, DEXA & fallback
  if (modality.id === 'fluoro') {
    return (
      <div className="w-full h-full bg-[#0a0e17] relative flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_55%_45%,rgba(34,211,238,0.16),transparent_65%)]" />
        <svg viewBox="0 0 320 180" className="w-full h-full">
          <defs>
            <linearGradient id="carmBeam" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#6af2de" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          {/* Operating room floor grid */}
          <path d="M 20 155 L 300 155" stroke="#3c494c" strokeOpacity="0.5" strokeWidth="1" />
          {/* C-arm base & stand */}
          <rect x="46" y="88" width="28" height="67" rx="4" fill="#1b2029" stroke="#3c494c" strokeWidth="1.5" />
          <rect x="34" y="145" width="52" height="10" rx="3" fill="#262a34" stroke="#859397" strokeOpacity="0.4" />
          {/* Curved C-arm arc */}
          <path
            d="M 188 28 C 102 22, 82 55, 82 92 C 82 128, 106 152, 188 148"
            fill="none"
            stroke="#31353f"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M 188 28 C 102 22, 82 55, 82 92 C 82 128, 106 152, 188 148"
            fill="none"
            stroke="#8aebff"
            strokeOpacity="0.35"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Top Image Intensifier / Flat Panel Detector */}
          <rect x="166" y="18" width="52" height="22" rx="4" fill="#1b2029" stroke="#22d3ee" strokeWidth="1.5" />
          <rect x="172" y="40" width="40" height="4" rx="1" fill="#6af2de" />
          {/* Under-table X-ray Tube */}
          <rect x="170" y="136" width="44" height="18" rx="4" fill="#1b2029" stroke="#F97316" strokeWidth="1.5" />
          <circle cx="192" cy="145" r="4" fill="#F97316" />
          {/* Patient Table & Phantom */}
          <rect x="122" y="96" width="142" height="8" rx="2" fill="#262a34" stroke="#859397" strokeOpacity="0.5" />
          <ellipse cx="192" cy="87" rx="34" ry="10" fill="#171c25" stroke="#6af2de" strokeOpacity="0.55" strokeWidth="1.2" />
          {/* Pulsed X-Ray Cone Beam */}
          <polygon points="192,136 168,44 216,44" fill="url(#carmBeam)" />
          <line x1="192" y1="136" x2="192" y2="44" stroke="#8aebff" strokeDasharray="3 3" strokeWidth="1.2" />
        </svg>
      </div>
    );
  }

  if (modality.id === 'mammo') {
    return (
      <div className="w-full h-full bg-[#0a0e17] relative flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_55%_45%,rgba(249,115,22,0.14),transparent_65%)]" />
        <svg viewBox="0 0 320 180" className="w-full h-full">
          <defs>
            <linearGradient id="mammoCone" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F97316" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.35" />
            </linearGradient>
          </defs>
          {/* Vertical gantry column */}
          <rect x="66" y="16" width="26" height="148" rx="4" fill="#1b2029" stroke="#3c494c" strokeWidth="1.5" />
          {/* Upper X-ray tube housing (Mo/Rh target) */}
          <path d="M 92 26 L 198 26 L 210 52 L 92 52 Z" fill="#262a34" stroke="#F97316" strokeOpacity="0.7" strokeWidth="1.5" />
          <circle cx="176" cy="39" r="7" fill="#F97316" fillOpacity="0.85" />
          <circle cx="176" cy="39" r="11" fill="none" stroke="#F97316" strokeOpacity="0.4" />
          {/* Low-kVp X-ray cone */}
          <polygon points="176,52 142,134 222,134" fill="url(#mammoCone)" />
          {/* Compression Paddle */}
          <rect x="132" y="88" width="96" height="5" rx="2" fill="#8aebff" fillOpacity="0.3" stroke="#22d3ee" strokeWidth="1.2" />
          <rect x="92" y="87" width="40" height="7" rx="2" fill="#31353f" />
          {/* Tissue phantom */}
          <path d="M 142 93 Q 196 93, 212 114 Q 196 132, 142 132 Z" fill="#171c25" stroke="#6af2de" strokeOpacity="0.6" strokeWidth="1.2" />
          <circle cx="178" cy="112" r="2.5" fill="#8aebff" />
          <circle cx="186" cy="116" r="1.8" fill="#8aebff" />
          {/* Direct a-Se Detector Bucky */}
          <rect x="92" y="134" width="138" height="16" rx="3" fill="#1b2029" stroke="#6af2de" strokeWidth="1.5" />
          <line x1="138" y1="137" x2="222" y2="137" stroke="#22d3ee" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#0a0e17] relative flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(106,242,222,0.16),transparent_65%)]" />
      <svg viewBox="0 0 320 180" className="w-full h-full">
        {/* DEXA Table */}
        <rect x="44" y="114" width="232" height="16" rx="4" fill="#1b2029" stroke="#3c494c" strokeWidth="1.5" />
        <rect x="74" y="130" width="24" height="34" rx="2" fill="#262a34" />
        <rect x="222" y="130" width="24" height="34" rx="2" fill="#262a34" />
        {/* Under-table Dual Energy Source */}
        <rect x="142" y="130" width="36" height="16" rx="3" fill="#171c25" stroke="#F97316" strokeWidth="1.4" />
        {/* Scanning Detector Arm */}
        <path d="M 48 114 L 48 40 L 188 40" fill="none" stroke="#31353f" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="142" y="30" width="44" height="16" rx="3" fill="#1b2029" stroke="#22d3ee" strokeWidth="1.5" />
        {/* Lumbar spine phantom on table */}
        <g fill="#262a34" stroke="#6af2de" strokeWidth="1.2">
          <rect x="134" y="102" width="12" height="10" rx="2" />
          <rect x="149" y="102" width="12" height="10" rx="2" />
          <rect x="164" y="102" width="12" height="10" rx="2" />
          <rect x="179" y="102" width="12" height="10" rx="2" />
        </g>
        {/* Dual-Energy Beams (70 kVp cyan + 140 kVp orange) */}
        <polygon points="160,130 148,46 172,46" fill="#22d3ee" fillOpacity="0.22" />
        <line x1="156" y1="130" x2="156" y2="46" stroke="#8aebff" strokeWidth="1.5" />
        <line x1="164" y1="130" x2="164" y2="46" stroke="#F97316" strokeDasharray="3 2" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
