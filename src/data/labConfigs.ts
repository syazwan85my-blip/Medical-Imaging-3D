import { BilingualText, ModalityId } from '../types';

export interface SliderSpec {
  id: 'p1' | 'p2' | 'p3';
  label: BilingualText;
  tooltip: BilingualText;
  description: BilingualText;
  min: number;
  max: number;
  step: number;
  unit: string;
  defaultVal: number;
  optimalVal: number;
  resetVal: number;
  accent?: 'primary' | 'rf-orange';
}

export interface LabValues {
  p1: number;
  p2: number;
  p3: number;
  a1: boolean;
  a2: boolean;
  a3: boolean;
}

export interface ReadoutItem {
  label: BilingualText;
  value: string;
  colorClass: string;
}

export interface ModalityLabConfig {
  id: ModalityId;
  title: BilingualText;
  mechanismSubtitle: BilingualText;
  mechanismTitle: BilingualText;
  mechanismBadge: string;
  outputSubtitle: BilingualText;
  outputTitle: BilingualText;
  sliders: [SliderSpec, SliderSpec, SliderSpec];
  artifacts: [BilingualText, BilingualText, BilingualText];
  artifactIntro: BilingualText;
  challengePrompt: BilingualText;
  challengeHint: BilingualText;
  getBadge: (vals: LabValues, lang: 'en' | 'bm') => string;
  getReadouts: (vals: LabValues, lang: 'en' | 'bm') => [ReadoutItem, ReadoutItem, ReadoutItem];
  getMeterStatus: (
    vals: LabValues,
    lang: 'en' | 'bm'
  ) => { label: string; color: string; midOpacity: string; highOpacity: string };
  getChallengeScore: (vals: LabValues) => number;
}

export const LAB_CONFIGS: Record<ModalityId, ModalityLabConfig> = {
  mri: {
    id: 'mri',
    title: { en: 'MRI Interactive Parameter Lab', bm: 'Makmal Parameter Interaktif MRI' },
    mechanismSubtitle: { en: '3D Physical Mechanism', bm: 'Mekanisme Fizikal 3D' },
    mechanismTitle: { en: 'Proton Precession & RF Flip Angle', bm: 'Presesi Proton & Sudut Flip RF' },
    mechanismBadge: 'B₀ = 1.5 T',
    outputSubtitle: { en: 'Real-Time 2D Output', bm: 'Output 2D Masa Nyata' },
    outputTitle: { en: 'Axial Brain MRI Slice', bm: 'Hirisan MRI Otak Paksi' },
    sliders: [
      {
        id: 'p1',
        label: { en: 'TR (Repetition Time)', bm: 'TR (Masa Ulangan)' },
        tooltip: {
          en: 'Controls T1 recovery. Long TR (>2000 ms) minimizes T1 weighting and increases scan time.',
          bm: 'Mengawal pemulihan T1. TR panjang (>2000 ms) meminimumkan pemberatan T1 dan memanjangkan masa imbasan.',
        },
        description: {
          en: 'Controls T1 relaxation & total scan duration.',
          bm: 'Mengawal relaksasi T1 & jumlah tempoh imbasan.',
        },
        min: 100,
        max: 5000,
        step: 50,
        unit: 'ms',
        defaultVal: 3200,
        optimalVal: 3200,
        resetVal: 500,
      },
      {
        id: 'p2',
        label: { en: 'TE (Echo Time)', bm: 'TE (Masa Gema)' },
        tooltip: {
          en: 'Controls T2 decay. Long TE (>80 ms) maximizes T2 contrast (bright CSF) but lowers SNR.',
          bm: 'Mengawal pereputan T2. TE panjang (>80 ms) memaksimumkan kontras T2 tetapi merendahkan SNR.',
        },
        description: {
          en: 'Controls T2 decay & signal-to-noise ratio (SNR).',
          bm: 'Mengawal pereputan T2 & nisbah isyarat-ke-hingar (SNR).',
        },
        min: 10,
        max: 150,
        step: 5,
        unit: 'ms',
        defaultVal: 95,
        optimalVal: 95,
        resetVal: 15,
      },
      {
        id: 'p3',
        label: { en: 'Flip Angle (α)', bm: 'Sudut Flip (α)' },
        tooltip: {
          en: 'Determines transverse magnetization (M_xy). 90° maximizes spin-echo signal.',
          bm: 'Menentukan pemagnetan melintang (M_xy). 90° memaksimumkan isyarat spin-echo.',
        },
        description: {
          en: 'Adjusts RF excitation angle & SAR deposition.',
          bm: 'Melaraskan sudut pengujaan RF & pemendapan SAR.',
        },
        min: 10,
        max: 90,
        step: 5,
        unit: '°',
        defaultVal: 90,
        optimalVal: 90,
        resetVal: 90,
        accent: 'rf-orange',
      },
    ],
    artifacts: [
      { en: 'Motion Artifact', bm: 'Artifak Pergerakan' },
      { en: 'Aliasing (Wrap-around)', bm: 'Aliasing (Balutan Semula)' },
      { en: 'Metal Susceptibility', bm: 'Kerentanan Logam' },
    ],
    artifactIntro: {
      en: 'Toggle common clinical MRI artifacts to observe their 2D image degradation.',
      bm: 'Togol artifak MRI klinikal biasa untuk memerhati degradasi imej 2D.',
    },
    challengePrompt: {
      en: 'Challenge: Achieve T2-weighted contrast (CSF bright, grey matter > white matter) while keeping scan time under 3 minutes',
      bm: 'Cabaran: Capai kontras berpemberat T2 (CSF cerah, jirim kelabu > jirim putih) sambil mengekalkan masa imbasan bawah 3 minit',
    },
    challengeHint: {
      en: 'Try Long TR (2500–3400 ms) and Long TE (80–120 ms) to keep scan time under 3m 00s.',
      bm: 'Cuba TR Panjang (2500–3400 ms) dan TE Panjang (80–120 ms) untuk masa bawah 3m 00s.',
    },
    getBadge: (vals, lang) => {
      if (vals.p1 >= 2000 && vals.p2 >= 70) return lang === 'en' ? 'T2-Weighted' : 'Pemberat T2';
      if (vals.p1 <= 800 && vals.p2 <= 30) return lang === 'en' ? 'T1-Weighted' : 'Pemberat T1';
      return lang === 'en' ? 'Proton Density (PD)' : 'Ketumpatan Proton (PD)';
    },
    getReadouts: (vals, lang) => {
      const mxy = Math.round(Math.sin((vals.p3 * Math.PI) / 180) * 100);
      const totalSec = Math.round((vals.p1 / 1000) * 51.5);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      return [
        { label: { en: 'Flip Angle (α)', bm: 'Sudut Flip (α)' }, value: `${vals.p3}°`, colorClass: 'text-[#F97316]' },
        { label: { en: 'M_xy Signal', bm: 'Isyarat M_xy' }, value: `${mxy}%`, colorClass: 'text-[#8aebff]' },
        { label: { en: 'Scan Time', bm: 'Masa Imbasan' }, value: `${mins}m ${String(secs).padStart(2, '0')}s`, colorClass: 'text-[#6af2de]' },
      ];
    },
    getMeterStatus: (vals, lang) => {
      if (vals.a1 || vals.a2 || vals.a3) {
        return { label: lang === 'en' ? 'Artifact Degradation' : 'Degradasi Artifak', color: 'text-[#F59E0B]', midOpacity: 'bg-[#F59E0B]/85', highOpacity: 'bg-[#F43F5E]/40' };
      }
      if (vals.p2 > 125 || vals.p3 < 35) {
        return { label: lang === 'en' ? 'Low SNR Warning' : 'Amaran SNR Rendah', color: 'text-[#F59E0B]', midOpacity: 'bg-[#F59E0B]/85', highOpacity: 'bg-[#F43F5E]/30' };
      }
      if (vals.p1 < 600 && vals.p3 >= 80) {
        return { label: lang === 'en' ? 'Elevated SAR Load' : 'Beban SAR Tinggi', color: 'text-[#F43F5E]', midOpacity: 'bg-[#F59E0B]/70', highOpacity: 'bg-[#F43F5E]/85' };
      }
      return { label: lang === 'en' ? 'Optimal Balance' : 'Imbangan Optimum', color: 'text-[#10B981]', midOpacity: 'bg-[#F59E0B]/40', highOpacity: 'bg-[#F43F5E]/20' };
    },
    getChallengeScore: (vals) => {
      const totalSec = Math.round((vals.p1 / 1000) * 51.5);
      let score = 40;
      if (vals.p1 >= 2500 && vals.p1 <= 3500) score += 30;
      else if (vals.p1 >= 2000 && vals.p1 < 2500) score += 18;
      if (vals.p2 >= 80 && vals.p2 <= 120) score += 20;
      else if (vals.p2 >= 70 && vals.p2 < 80) score += 10;
      if (totalSec < 180) score += 10;
      return Math.min(100, score);
    },
  },

  ct: {
    id: 'ct',
    title: { en: 'CT Interactive Parameter Lab', bm: 'Makmal Parameter Interaktif CT' },
    mechanismSubtitle: { en: '3D Physical Mechanism', bm: 'Mekanisme Fizikal 3D' },
    mechanismTitle: { en: 'Helical Fan-Beam & Pitch Geometry', bm: 'Geometri Alur Kipas Heliks & Pic' },
    mechanismBadge: '64-Slice Helical',
    outputSubtitle: { en: 'Real-Time 2D Output', bm: 'Output 2D Masa Nyata' },
    outputTitle: { en: 'Axial Thoracic CT Slice (HU)', bm: 'Hirisan CT Toraks Paksi (HU)' },
    sliders: [
      {
        id: 'p1',
        label: { en: 'Tube Potential (kVp)', bm: 'Keupayaan Tiub (kVp)' },
        tooltip: { en: 'Higher kVp boosts photon penetration and reduces beam hardening, while lowering soft-tissue contrast.', bm: 'kVp lebih tinggi meningkatkan penembusan foton dan mengurangkan pengerasan alur.' },
        description: { en: 'Controls beam energy & photoelectric attenuation.', bm: 'Mengawal tenaga alur & pengecilan fotoelektrik.' },
        min: 80,
        max: 140,
        step: 10,
        unit: 'kVp',
        defaultVal: 120,
        optimalVal: 120,
        resetVal: 80,
      },
      {
        id: 'p2',
        label: { en: 'Tube Current-Time (mAs)', bm: 'Arus-Masa Tiub (mAs)' },
        tooltip: { en: 'Controls photon fluence. Higher mAs lowers quantum noise (σ ∝ 1/√mAs) but linearly increases dose.', bm: 'Mengawal fluks foton. mAs tinggi mengurangkan hingar kuantum tetapi meningkatkan dos secara linear.' },
        description: { en: 'Controls photon count, quantum noise & CTDIvol.', bm: 'Mengawal bilangan foton, hingar kuantum & CTDIvol.' },
        min: 50,
        max: 400,
        step: 10,
        unit: 'mAs',
        defaultVal: 180,
        optimalVal: 160,
        resetVal: 60,
      },
      {
        id: 'p3',
        label: { en: 'Helical Pitch', bm: 'Pic Heliks' },
        tooltip: { en: 'Ratio of table feed per rotation to collimated beam width. Pitch > 1 lowers dose and speeds up scan.', bm: 'Nisbah suapan meja setiap putaran kepada lebar alur. Pic > 1 mengurangkan dos.' },
        description: { en: 'Balances dose reduction against helical Z-sampling.', bm: 'Mengimbangi pengurangan dos dengan persampelan-Z heliks.' },
        min: 0.5,
        max: 2.0,
        step: 0.1,
        unit: '',
        defaultVal: 1.0,
        optimalVal: 1.2,
        resetVal: 0.6,
        accent: 'rf-orange',
      },
    ],
    artifacts: [
      { en: 'Ring Artifact (Detector Drift)', bm: 'Artifak Gelang (Hanyutan Pengesan)' },
      { en: 'Beam Hardening Streaks', bm: 'Jalur Pengerasan Alur' },
      { en: 'Helical Motion Blur', bm: 'Kekaburan Pergerakan Heliks' },
    ],
    artifactIntro: {
      en: 'Toggle clinical CT artifacts to inspect detector calibration and polychromatic beam effects.',
      bm: 'Togol artifak CT klinikal untuk memeriksa penentukuran pengesan dan kesan alur polikromatik.',
    },
    challengePrompt: {
      en: 'Challenge: Keep image noise under 10 HU while maintaining low radiation dose (CTDIvol < 12 mGy)',
      bm: 'Cabaran: Kekalkan hingar imej bawah 10 HU sambil mengekalkan dos radiasi rendah (CTDIvol < 12 mGy)',
    },
    challengeHint: {
      en: 'Set 110–120 kVp, moderate mAs (140–200 mAs), and Pitch ≥ 1.1.',
      bm: 'Tetapkan 110–120 kVp, mAs sederhana (140–200 mAs), dan Pic ≥ 1.1.',
    },
    getBadge: (vals, lang) => {
      const ctdi = ((vals.p1 / 120) ** 2 * (vals.p2 / 150) * 11.5) / vals.p3;
      if (ctdi < 9) return lang === 'en' ? 'Low-Dose Chest' : 'Toraks Dos Rendah';
      if (ctdi > 16) return lang === 'en' ? 'High-Dose Detail' : 'Perincian Dos Tinggi';
      return lang === 'en' ? 'Standard Helical' : 'Heliks Piawai';
    },
    getReadouts: (vals) => {
      const ctdi = (((vals.p1 / 120) ** 2 * (vals.p2 / 150) * 11.5) / vals.p3).toFixed(1);
      const noiseHu = (14.5 / Math.sqrt((vals.p2 / 100) * (vals.p1 / 100))).toFixed(1);
      const scanSec = (12 / vals.p3).toFixed(1);
      return [
        { label: { en: 'CTDIvol', bm: 'CTDIvol' }, value: `${ctdi} mGy`, colorClass: 'text-[#F97316]' },
        { label: { en: 'Noise (SD)', bm: 'Hingar (SD)' }, value: `${noiseHu} HU`, colorClass: 'text-[#8aebff]' },
        { label: { en: 'Scan Time', bm: 'Masa Imbasan' }, value: `${scanSec} s`, colorClass: 'text-[#6af2de]' },
      ];
    },
    getMeterStatus: (vals, lang) => {
      const ctdi = ((vals.p1 / 120) ** 2 * (vals.p2 / 150) * 11.5) / vals.p3;
      if (vals.a1 || vals.a2 || vals.a3) {
        return { label: lang === 'en' ? 'Artifact Degradation' : 'Degradasi Artifak', color: 'text-[#F59E0B]', midOpacity: 'bg-[#F59E0B]/85', highOpacity: 'bg-[#F43F5E]/40' };
      }
      if (ctdi > 16) {
        return { label: lang === 'en' ? 'High Dose Alert' : 'Amaran Dos Tinggi', color: 'text-[#F43F5E]', midOpacity: 'bg-[#F59E0B]/70', highOpacity: 'bg-[#F43F5E]/85' };
      }
      if (vals.p2 < 90) {
        return { label: lang === 'en' ? 'Quantum Noise Warning' : 'Amaran Hingar Kuantum', color: 'text-[#F59E0B]', midOpacity: 'bg-[#F59E0B]/85', highOpacity: 'bg-[#F43F5E]/30' };
      }
      return { label: lang === 'en' ? 'ALARA Optimal' : 'Optimum ALARA', color: 'text-[#10B981]', midOpacity: 'bg-[#F59E0B]/40', highOpacity: 'bg-[#F43F5E]/20' };
    },
    getChallengeScore: (vals) => {
      const ctdi = ((vals.p1 / 120) ** 2 * (vals.p2 / 150) * 11.5) / vals.p3;
      const noiseHu = 14.5 / Math.sqrt((vals.p2 / 100) * (vals.p1 / 100));
      let score = 40;
      if (noiseHu < 10.0) score += 25;
      if (ctdi < 12.0) score += 25;
      if (vals.p3 >= 1.0 && vals.p3 <= 1.5) score += 10;
      return Math.min(100, score);
    },
  },

  xray: {
    id: 'xray',
    title: { en: 'X-Ray Interactive Parameter Lab', bm: 'Makmal Parameter Interaktif Sinar-X' },
    mechanismSubtitle: { en: '3D Physical Mechanism', bm: 'Mekanisme Fizikal 3D' },
    mechanismTitle: { en: 'Bremsstrahlung Spectrum & Beam Geometry', bm: 'Spektrum Bremsstrahlung & Geometri Alur' },
    mechanismBadge: 'Tungsten Target',
    outputSubtitle: { en: 'Real-Time 2D Output', bm: 'Output 2D Masa Nyata' },
    outputTitle: { en: 'AP Thoracic Digital Radiograph', bm: 'Radiograf Digital Toraks AP' },
    sliders: [
      {
        id: 'p1',
        label: { en: 'Tube Voltage (kVp)', bm: 'Voltan Tiub (kVp)' },
        tooltip: { en: 'Governs peak electron kinetic energy and radiographic subject contrast.', bm: 'Mengawal tenaga kinetik puncak elektron dan kontras subjek radiografi.' },
        description: { en: 'Controls beam penetration & photoelectric contrast.', bm: 'Mengawal penembusan alur & kontras fotoelektrik.' },
        min: 50,
        max: 120,
        step: 2,
        unit: 'kVp',
        defaultVal: 78,
        optimalVal: 78,
        resetVal: 55,
      },
      {
        id: 'p2',
        label: { en: 'Exposure (mAs)', bm: 'Pendedahan (mAs)' },
        tooltip: { en: 'Product of tube current and exposure time; determines total X-ray photon count.', bm: 'Hasil darab arus tiub dan masa pendedahan; menentukan jumlah foton sinar-X.' },
        description: { en: 'Controls detector exposure & quantum mottle.', bm: 'Mengawal pendedahan pengesan & bintik kuantum.' },
        min: 2,
        max: 40,
        step: 1,
        unit: 'mAs',
        defaultVal: 12,
        optimalVal: 10,
        resetVal: 35,
      },
      {
        id: 'p3',
        label: { en: 'SID (Source-Image Dist.)', bm: 'SID (Jarak Sumber-Imej)' },
        tooltip: { en: 'Increasing SID reduces geometric penumbra blur and magnification distortion.', bm: 'Meningkatkan SID mengurangkan kekaburan penumbra geometri dan pembesaran.' },
        description: { en: 'Controls geometric sharpness & inverse-square intensity.', bm: 'Mengawal ketajaman geometri & keamatan kuasa dua songsang.' },
        min: 90,
        max: 180,
        step: 5,
        unit: 'cm',
        defaultVal: 160,
        optimalVal: 180,
        resetVal: 100,
        accent: 'rf-orange',
      },
    ],
    artifacts: [
      { en: 'Patient Motion Blur', bm: 'Kekaburan Pergerakan Pesakit' },
      { en: 'Compton Scatter Fog', bm: 'Kabut Serakan Compton' },
      { en: 'Anode Heel Effect', bm: 'Kesan Tumit Anod' },
    ],
    artifactIntro: {
      en: 'Toggle radiographic artifacts to observe scatter fog, motion unsharpness, and heel intensity gradients.',
      bm: 'Togol artifak radiografi untuk melihat kabut serakan, kekaburan pergerakan dan kesan tumit.',
    },
    challengePrompt: {
      en: 'Challenge: Achieve crisp bone-soft tissue contrast (70–85 kVp) with Entrance Skin Dose < 0.8 mGy and SID ≥ 150 cm',
      bm: 'Cabaran: Capai kontras tulang-tisu lembut yang jelas (70–85 kVp) dengan Dos Kulit < 0.8 mGy dan SID ≥ 150 cm',
    },
    challengeHint: {
      en: 'Use 74–82 kVp, 6–12 mAs, and SID ≥ 150 cm.',
      bm: 'Gunakan 74–82 kVp, 6–12 mAs, dan SID ≥ 150 cm.',
    },
    getBadge: (vals, lang) => {
      if (vals.p1 >= 95) return lang === 'en' ? 'High-kVp Wide Scale' : 'Skala Luas kVp Tinggi';
      if (vals.p1 <= 65) return lang === 'en' ? 'High-Contrast Low kVp' : 'Kontras Tinggi kVp Rendah';
      return lang === 'en' ? 'Diagnostic Chest/Bone' : 'Diagnostik Dada/Tulang';
    },
    getReadouts: (vals) => {
      const esd = (((vals.p1 / 80) ** 2 * vals.p2 * 0.055) * ((100 / vals.p3) ** 2) * 2.2).toFixed(2);
      const sharpness = Math.min(99, Math.round(55 + ((vals.p3 - 90) / 90) * 44));
      return [
        { label: { en: 'Tube Energy', bm: 'Tenaga Tiub' }, value: `${vals.p1} kVp`, colorClass: 'text-[#F97316]' },
        { label: { en: 'Skin Dose', bm: 'Dos Kulit' }, value: `${esd} mGy`, colorClass: 'text-[#8aebff]' },
        { label: { en: 'Sharpness', bm: 'Ketajaman' }, value: `${sharpness}%`, colorClass: 'text-[#6af2de]' },
      ];
    },
    getMeterStatus: (vals, lang) => {
      const esd = ((vals.p1 / 80) ** 2 * vals.p2 * 0.055) * ((100 / vals.p3) ** 2) * 2.2;
      if (vals.a1 || vals.a2 || vals.a3) {
        return { label: lang === 'en' ? 'Artifact Degradation' : 'Degradasi Artifak', color: 'text-[#F59E0B]', midOpacity: 'bg-[#F59E0B]/85', highOpacity: 'bg-[#F43F5E]/40' };
      }
      if (esd > 1.0) {
        return { label: lang === 'en' ? 'Elevated Skin Dose' : 'Dos Kulit Tinggi', color: 'text-[#F43F5E]', midOpacity: 'bg-[#F59E0B]/70', highOpacity: 'bg-[#F43F5E]/85' };
      }
      return { label: lang === 'en' ? 'Optimal Exposure' : 'Pendedahan Optimum', color: 'text-[#10B981]', midOpacity: 'bg-[#F59E0B]/40', highOpacity: 'bg-[#F43F5E]/20' };
    },
    getChallengeScore: (vals) => {
      const esd = ((vals.p1 / 80) ** 2 * vals.p2 * 0.055) * ((100 / vals.p3) ** 2) * 2.2;
      let score = 40;
      if (vals.p1 >= 70 && vals.p1 <= 85) score += 25;
      if (esd < 0.8) score += 20;
      if (vals.p3 >= 150) score += 15;
      return Math.min(100, score);
    },
  },

  us: {
    id: 'us',
    title: { en: 'Ultrasound Interactive Parameter Lab', bm: 'Makmal Parameter Interaktif Ultrabunyi' },
    mechanismSubtitle: { en: '3D Physical Mechanism', bm: 'Mekanisme Fizikal 3D' },
    mechanismTitle: { en: 'PZT Pulse-Echo & Acoustic Attenuation', bm: 'Denyut-Gema PZT & Pengecilan Akustik' },
    mechanismBadge: '1540 m/s Soft Tissue',
    outputSubtitle: { en: 'Real-Time 2D Output', bm: 'Output 2D Masa Nyata' },
    outputTitle: { en: 'B-Mode Sector Ultrasound', bm: 'Ultrabunyi Sektor Mod-B' },
    sliders: [
      {
        id: 'p1',
        label: { en: 'Probe Frequency', bm: 'Frekuensi Prob' },
        tooltip: { en: 'Higher MHz shortens wavelength for sharper axial resolution, but increases tissue attenuation.', bm: 'MHz lebih tinggi memendekkan panjang gelombang untuk resolusi paksi lebih tajam tetapi meningkatkan pengecilan.' },
        description: { en: 'Trades off axial resolution vs penetration depth.', bm: 'Mengimbangi resolusi paksi berbanding kedalaman penembusan.' },
        min: 2,
        max: 15,
        step: 0.5,
        unit: 'MHz',
        defaultVal: 10,
        optimalVal: 12,
        resetVal: 3,
      },
      {
        id: 'p2',
        label: { en: 'Imaging Depth', bm: 'Kedalaman Pengimejan' },
        tooltip: { en: 'Round-trip acoustic time-of-flight t = 2d/c limits maximum Pulse Repetition Frequency (PRF).', bm: 'Masa penerbangan akustik t = 2d/c mengehadkan Frekuensi Ulangan Denyut maksimum.' },
        description: { en: 'Controls field of view depth & frame rate.', bm: 'Mengawal kedalaman medan pandangan & kadar bingkai.' },
        min: 4,
        max: 20,
        step: 1,
        unit: 'cm',
        defaultVal: 6,
        optimalVal: 6,
        resetVal: 16,
      },
      {
        id: 'p3',
        label: { en: 'Overall Gain', bm: 'Gandaan Keseluruhan' },
        tooltip: { en: 'Amplifies returning echo voltages uniformly across all depths.', bm: 'Menguatkan voltan gema yang kembali secara seragam.' },
        description: { en: 'Adjusts receiver echo amplification (dB).', bm: 'Melaraskan penguatan gema penerima (dB).' },
        min: 30,
        max: 90,
        step: 2,
        unit: 'dB',
        defaultVal: 60,
        optimalVal: 62,
        resetVal: 86,
        accent: 'rf-orange',
      },
    ],
    artifacts: [
      { en: 'Acoustic Shadowing', bm: 'Bayangan Akustik' },
      { en: 'Reverberation Comet-Tail', bm: 'Ekor Komet Gema Berganda' },
      { en: 'Posterior Enhancement', bm: 'Peningkatan Posterior' },
    ],
    artifactIntro: {
      en: 'Toggle classic acoustic artifacts caused by strong reflectors or low-attenuation fluid cysts.',
      bm: 'Togol artifak akustik klasik yang disebabkan oleh pemantul kuat atau sista cecair.',
    },
    challengePrompt: {
      en: 'Challenge: Resolve superficial vascular anatomy (Axial Res < 0.25 mm) with balanced gain (50–70 dB) and depth ≤ 8 cm',
      bm: 'Cabaran: Selesaikan anatomi vaskular cetek (Resolusi Paksi < 0.25 mm) dengan gandaan seimbang (50–70 dB) dan kedalaman ≤ 8 cm',
    },
    challengeHint: {
      en: 'Select Freq ≥ 10 MHz, Depth ≤ 8 cm, and Gain between 50–70 dB.',
      bm: 'Pilih Frekuensi ≥ 10 MHz, Kedalaman ≤ 8 cm, dan Gandaan antara 50–70 dB.',
    },
    getBadge: (vals, lang) => {
      if (vals.p1 >= 10) return lang === 'en' ? 'High-Freq Vascular' : 'Vaskular Frek. Tinggi';
      if (vals.p1 <= 4.5) return lang === 'en' ? 'Deep Abdominal' : 'Abdomen Dalam';
      return lang === 'en' ? 'General B-Mode' : 'Mod-B Umum';
    },
    getReadouts: (vals) => {
      const axialRes = (2.3 / vals.p1).toFixed(2);
      const prfHz = Math.round(77000 / vals.p2 / 100);
      return [
        { label: { en: 'Axial Res.', bm: 'Resolusi Paksi' }, value: `${axialRes} mm`, colorClass: 'text-[#8aebff]' },
        { label: { en: 'Frame Rate', bm: 'Kadar Bingkai' }, value: `${prfHz} Hz`, colorClass: 'text-[#6af2de]' },
        { label: { en: 'Gain', bm: 'Gandaan' }, value: `${vals.p3} dB`, colorClass: 'text-[#F97316]' },
      ];
    },
    getMeterStatus: (vals, lang) => {
      if (vals.a1 || vals.a2 || vals.a3) {
        return { label: lang === 'en' ? 'Acoustic Artifact Active' : 'Artifak Akustik Aktif', color: 'text-[#F59E0B]', midOpacity: 'bg-[#F59E0B]/85', highOpacity: 'bg-[#F43F5E]/40' };
      }
      if (vals.p3 > 78) {
        return { label: lang === 'en' ? 'Echo Saturation' : 'Ketepuan Gema', color: 'text-[#F59E0B]', midOpacity: 'bg-[#F59E0B]/85', highOpacity: 'bg-[#F43F5E]/30' };
      }
      return { label: lang === 'en' ? 'MI / TI Safe' : 'Selamat MI / TI', color: 'text-[#10B981]', midOpacity: 'bg-[#F59E0B]/40', highOpacity: 'bg-[#F43F5E]/20' };
    },
    getChallengeScore: (vals) => {
      const axialRes = 2.3 / vals.p1;
      let score = 40;
      if (axialRes < 0.25) score += 25;
      if (vals.p2 <= 8) score += 20;
      if (vals.p3 >= 50 && vals.p3 <= 70) score += 15;
      return Math.min(100, score);
    },
  },

  spect: {
    id: 'spect',
    title: { en: 'SPECT Interactive Parameter Lab', bm: 'Makmal Parameter Interaktif SPECT' },
    mechanismSubtitle: { en: '3D Physical Mechanism', bm: 'Mekanisme Fizikal 3D' },
    mechanismTitle: { en: 'Gamma Collimation & NaI(Tl) Scintillation', bm: 'Kolimasi Gama & Sintilasi NaI(Tl)' },
    mechanismBadge: 'Tc-99m • 140 keV',
    outputSubtitle: { en: 'Real-Time 2D Output', bm: 'Output 2D Masa Nyata' },
    outputTitle: { en: 'SPECT Organ Uptake Slice', bm: 'Hirisan Serapan Organ SPECT' },
    sliders: [
      {
        id: 'p1',
        label: { en: 'Activity (Tc-99m)', bm: 'Aktiviti (Tc-99m)' },
        tooltip: { en: 'Higher MBq activity increases detected gamma photon count rate and effective dose.', bm: 'Aktiviti MBq tinggi meningkatkan kadar kiraan foton gama dan dos berkesan.' },
        description: { en: 'Controls radiotracer photon flux & patient dose.', bm: 'Mengawal fluks foton radiopengesan & dos pesakit.' },
        min: 150,
        max: 900,
        step: 25,
        unit: 'MBq',
        defaultVal: 450,
        optimalVal: 450,
        resetVal: 850,
      },
      {
        id: 'p2',
        label: { en: 'Collimator Bore Size', bm: 'Saiz Lubang Kolimator' },
        tooltip: { en: 'Smaller bores improve spatial resolution but reduce geometric sensitivity.', bm: 'Lubang lebih kecil menajamkan resolusi ruang tetapi mengurangkan kepekaan geometri.' },
        description: { en: 'Balances geometric efficiency vs spatial sharpness.', bm: 'Mengimbangi kecekapan geometri berbanding ketajaman ruang.' },
        min: 1.2,
        max: 3.6,
        step: 0.2,
        unit: 'mm',
        defaultVal: 1.8,
        optimalVal: 1.6,
        resetVal: 3.4,
      },
      {
        id: 'p3',
        label: { en: 'PHA Energy Window', bm: 'Tetingkap Tenaga PHA' },
        tooltip: { en: 'Pulse Height Analyzer window centered at 140 keV rejects Compton scatter photons.', bm: 'Tetingkap PHA berpusat pada 140 keV menolak foton serakan Compton.' },
        description: { en: 'Rejects lower-energy Compton scatter.', bm: 'Menolak serakan Compton bertenaga rendah.' },
        min: 10,
        max: 30,
        step: 2,
        unit: '%',
        defaultVal: 14,
        optimalVal: 14,
        resetVal: 28,
        accent: 'rf-orange',
      },
    ],
    artifacts: [
      { en: 'Compton Scatter Haze', bm: 'Kabut Serakan Compton' },
      { en: 'COR Rotation Shift', bm: 'Anjakan Pusat Putaran (COR)' },
      { en: 'PMT Flood Non-Uniformity', bm: 'Ketidakseragaman Banjir PMT' },
    ],
    artifactIntro: {
      en: 'Toggle gamma camera quality-control faults to observe functional image distortion.',
      bm: 'Togol kerosakan kawalan kualiti kamera gama untuk melihat herotan imej fungsi.',
    },
    challengePrompt: {
      en: 'Challenge: Achieve sharp SPECT resolution (≤ 7.5 mm) and tight scatter rejection (Window ≤ 16%) with dose < 6 mSv',
      bm: 'Cabaran: Capai resolusi SPECT tajam (≤ 7.5 mm) dan penolakan serakan ketat (Tetingkap ≤ 16%) dengan dos < 6 mSv',
    },
    challengeHint: {
      en: 'Keep Activity ≤ 550 MBq, Bore Size ≤ 2.0 mm, and Energy Window ≤ 16%.',
      bm: 'Kekalkan Aktiviti ≤ 550 MBq, Saiz Lubang ≤ 2.0 mm, dan Tetingkap Tenaga ≤ 16%.',
    },
    getBadge: (vals, lang) => (vals.p2 <= 1.8 ? (lang === 'en' ? 'LEHR High-Res' : 'Resolusi Tinggi LEHR') : lang === 'en' ? 'LEAP General' : 'Umum LEAP'),
    getReadouts: (vals) => {
      const resMm = (4.2 + vals.p2 * 1.5).toFixed(1);
      const counts = Math.round((vals.p1 / 10) * (vals.p2 / 1.5));
      const dose = (vals.p1 * 0.0095).toFixed(1);
      return [
        { label: { en: 'Spatial Res.', bm: 'Resolusi Ruang' }, value: `${resMm} mm`, colorClass: 'text-[#8aebff]' },
        { label: { en: 'Count Rate', bm: 'Kadar Kiraan' }, value: `${counts} kcps`, colorClass: 'text-[#6af2de]' },
        { label: { en: 'Eff. Dose', bm: 'Dos Berkesan' }, value: `${dose} mSv`, colorClass: 'text-[#F97316]' },
      ];
    },
    getMeterStatus: (vals, lang) => {
      if (vals.a1 || vals.a2 || vals.a3) {
        return { label: lang === 'en' ? 'QC Fault Active' : 'Ralat QC Aktif', color: 'text-[#F59E0B]', midOpacity: 'bg-[#F59E0B]/85', highOpacity: 'bg-[#F43F5E]/40' };
      }
      if (vals.p1 > 650) {
        return { label: lang === 'en' ? 'Elevated Tracer Dose' : 'Dos Pengesan Tinggi', color: 'text-[#F43F5E]', midOpacity: 'bg-[#F59E0B]/70', highOpacity: 'bg-[#F43F5E]/85' };
      }
      return { label: lang === 'en' ? 'Uniformity Optimal' : 'Keseragaman Optimum', color: 'text-[#10B981]', midOpacity: 'bg-[#F59E0B]/40', highOpacity: 'bg-[#F43F5E]/20' };
    },
    getChallengeScore: (vals) => {
      const resMm = 4.2 + vals.p2 * 1.5;
      const dose = vals.p1 * 0.0095;
      let score = 40;
      if (resMm <= 7.5) score += 25;
      if (vals.p3 <= 16) score += 20;
      if (dose < 6.0) score += 15;
      return Math.min(100, score);
    },
  },

  pet: {
    id: 'pet',
    title: { en: 'PET/CT Interactive Parameter Lab', bm: 'Makmal Parameter Interaktif PET/CT' },
    mechanismSubtitle: { en: '3D Physical Mechanism', bm: 'Mekanisme Fizikal 3D' },
    mechanismTitle: { en: '511 keV Annihilation & Coincidence Timing', bm: 'Pemusnahan 511 keV & Pemasaan Kebetulan' },
    mechanismBadge: 'F-18 FDG • 511 keV',
    outputSubtitle: { en: 'Real-Time 2D Output', bm: 'Output 2D Masa Nyata' },
    outputTitle: { en: 'Fused PET/CT SUV Map', bm: 'Peta SUV Gabungan PET/CT' },
    sliders: [
      {
        id: 'p1',
        label: { en: 'Coincidence Window (2τ)', bm: 'Tetingkap Kebetulan (2τ)' },
        tooltip: { en: 'Narrower nanosecond timing windows suppress false random coincidences.', bm: 'Tetingkap masa nanosaat lebih sempit menindas kebetulan rawak palsu.' },
        description: { en: 'Controls true-vs-random LOR pairing.', bm: 'Mengawal gandingan LOR sebenar berbanding rawak.' },
        min: 2.0,
        max: 10.0,
        step: 0.5,
        unit: 'ns',
        defaultVal: 4.0,
        optimalVal: 4.0,
        resetVal: 9.0,
      },
      {
        id: 'p2',
        label: { en: 'FDG Activity', bm: 'Aktiviti FDG' },
        tooltip: { en: 'Administered F-18 FDG activity increases true coincidences but raises randoms as A².', bm: 'Aktiviti FDG meningkatkan kebetulan sebenar tetapi menaikkan rawak mengikut A².' },
        description: { en: 'Controls positron emission rate & patient dose.', bm: 'Mengawal kadar pemancaran positron & dos pesakit.' },
        min: 150,
        max: 450,
        step: 15,
        unit: 'MBq',
        defaultVal: 300,
        optimalVal: 300,
        resetVal: 165,
      },
      {
        id: 'p3',
        label: { en: 'Scan Time / Bed', bm: 'Masa Imbasan / Katil' },
        tooltip: { en: 'Longer bed acquisition reduces statistical Poisson noise in SUV quantification.', bm: 'Pemerolehan katil lebih lama mengurangkan hingar statistik Poisson dalam pengiraan SUV.' },
        description: { en: 'Controls total count statistics & SUV precision.', bm: 'Mengawal statistik kiraan & ketepatan SUV.' },
        min: 60,
        max: 240,
        step: 15,
        unit: 's',
        defaultVal: 120,
        optimalVal: 135,
        resetVal: 60,
        accent: 'rf-orange',
      },
    ],
    artifacts: [
      { en: 'Random Coincidence Haze', bm: 'Kabut Kebetulan Rawak' },
      { en: 'CT-AC Misregistration', bm: 'Salah Pendaftaran CT-AC' },
      { en: 'Respiratory Motion Blur', bm: 'Kekaburan Pergerakan Pernafasan' },
    ],
    artifactIntro: {
      en: 'Toggle PET/CT artifacts to inspect randoms contamination and attenuation-correction mismatch.',
      bm: 'Togol artifak PET/CT untuk memeriksa pencemaran rawak dan ketidakpadanan pembetulan pengecilan.',
    },
    challengePrompt: {
      en: 'Challenge: Maximize Noise Equivalent Counts (True/Random > 3.5) with FDG 250–360 MBq and bed time ≤ 150 s',
      bm: 'Cabaran: Maksimumkan Kiraan Setara Hingar (Benar/Rawak > 3.5) dengan FDG 250–360 MBq dan masa katil ≤ 150 s',
    },
    challengeHint: {
      en: 'Set Coincidence Window ≤ 4.5 ns, FDG 270–345 MBq, and Bed Time 105–150 s.',
      bm: 'Tetapkan Tetingkap Kebetulan ≤ 4.5 ns, FDG 270–345 MBq, dan Masa Katil 105–150 s.',
    },
    getBadge: (vals, lang) => (vals.p1 <= 4.5 ? (lang === 'en' ? 'TOF Precision' : 'Ketepatan TOF') : lang === 'en' ? 'Wide Coincidence' : 'Kebetulan Luas'),
    getReadouts: (vals) => {
      const trRatio = (12.0 / vals.p1 * (300 / vals.p2) * 1.4).toFixed(1);
      const suvErr = Math.max(2, Math.round(18 - vals.p3 / 16 - (vals.p2 - 150) / 80));
      return [
        { label: { en: 'True/Random', bm: 'Benar/Rawak' }, value: `${trRatio}:1`, colorClass: 'text-[#8aebff]' },
        { label: { en: 'SUV Error', bm: 'Ralat SUV' }, value: `±${suvErr}%`, colorClass: 'text-[#6af2de]' },
        { label: { en: 'Bed Time', bm: 'Masa Katil' }, value: `${vals.p3} s`, colorClass: 'text-[#F97316]' },
      ];
    },
    getMeterStatus: (vals, lang) => {
      if (vals.a1 || vals.a2 || vals.a3) {
        return { label: lang === 'en' ? 'SUV Bias Detected' : 'Bias SUV Dikesan', color: 'text-[#F59E0B]', midOpacity: 'bg-[#F59E0B]/85', highOpacity: 'bg-[#F43F5E]/40' };
      }
      if (vals.p1 > 7) {
        return { label: lang === 'en' ? 'High Randoms Fraction' : 'Pecahan Rawak Tinggi', color: 'text-[#F59E0B]', midOpacity: 'bg-[#F59E0B]/85', highOpacity: 'bg-[#F43F5E]/30' };
      }
      return { label: lang === 'en' ? 'NEC Optimal' : 'NEC Optimum', color: 'text-[#10B981]', midOpacity: 'bg-[#F59E0B]/40', highOpacity: 'bg-[#F43F5E]/20' };
    },
    getChallengeScore: (vals) => {
      const trRatio = 12.0 / vals.p1 * (300 / vals.p2) * 1.4;
      let score = 40;
      if (trRatio > 3.5) score += 25;
      if (vals.p2 >= 250 && vals.p2 <= 360) score += 20;
      if (vals.p3 >= 105 && vals.p3 <= 150) score += 15;
      return Math.min(100, score);
    },
  },

  fluoro: {
    id: 'fluoro',
    title: { en: 'Fluoroscopy & C-Arm Parameter Lab', bm: 'Makmal Parameter Fluoroskopi & Lengan-C' },
    mechanismSubtitle: { en: '3D Physical Mechanism', bm: 'Mekanisme Fizikal 3D' },
    mechanismTitle: { en: 'Pulsed C-Arm Beam & ABC Loop', bm: 'Alur Berdenyut Lengan-C & Gelung ABC' },
    mechanismBadge: 'Under-Table Tube',
    outputSubtitle: { en: 'Real-Time 2D Output', bm: 'Output 2D Masa Nyata' },
    outputTitle: { en: 'Live Interventional Fluoro Frame', bm: 'Bingkai Fluoro Intervensi Langsung' },
    sliders: [
      {
        id: 'p1',
        label: { en: 'Pulse Rate', bm: 'Kadar Denyutan' },
        tooltip: { en: 'Reducing pulses per second cuts cumulative patient and operator dose proportionally.', bm: 'Mengurangkan denyutan sesaat menurunkan dos kumulatif pesakit secara berkadar.' },
        description: { en: 'Controls temporal smoothness vs radiation rate.', bm: 'Mengawal kelancaran masa berbanding kadar sinaran.' },
        min: 3.75,
        max: 30,
        step: 3.75,
        unit: 'pps',
        defaultVal: 15,
        optimalVal: 7.5,
        resetVal: 30,
      },
      {
        id: 'p2',
        label: { en: 'Tube Current (mA)', bm: 'Arus Tiub (mA)' },
        tooltip: { en: 'Automatic Brightness Control scales mA to preserve image SNR.', bm: 'Kawalan Kecerahan Automatik melaraskan mA untuk mengekalkan SNR imej.' },
        description: { en: 'Controls photon flux per pulse.', bm: 'Mengawal fluks foton setiap denyutan.' },
        min: 1.0,
        max: 8.0,
        step: 0.5,
        unit: 'mA',
        defaultVal: 3.0,
        optimalVal: 2.5,
        resetVal: 7.5,
      },
      {
        id: 'p3',
        label: { en: 'SSD (Source-Skin Dist.)', bm: 'SSD (Jarak Sumber-Kulit)' },
        tooltip: { en: 'Maximizing SSD decreases entrance skin air kerma via the inverse-square law.', bm: 'Memaksimumkan SSD mengurangkan kerma udara kulit masuk melalui hukum kuasa dua songsang.' },
        description: { en: 'Maintains safe skin distance from X-ray port.', bm: 'Mengekalkan jarak kulit selamat daripada port sinar-X.' },
        min: 30,
        max: 65,
        step: 5,
        unit: 'cm',
        defaultVal: 45,
        optimalVal: 55,
        resetVal: 30,
        accent: 'rf-orange',
      },
    ],
    artifacts: [
      { en: 'Quantum Mottle', bm: 'Bintik Kuantum' },
      { en: 'Pincushion Distortion', bm: 'Herotan Bantal Jarum' },
      { en: 'Image Lag / Ghosting', bm: 'Sisa / Bayangan Imej' },
    ],
    artifactIntro: {
      en: 'Toggle fluoroscopic imaging artifacts across the image intensifier / flat-panel chain.',
      bm: 'Togol artifak pengimejan fluoroskopi pada rantaian penguat imej / panel rata.',
    },
    challengePrompt: {
      en: 'Challenge: Keep Entrance Air Kerma Rate under 15 mGy/min using pulsed fluoro (≤ 15 pps) and safe SSD ≥ 45 cm',
      bm: 'Cabaran: Kekalkan Kadar Kerma Udara Masuk bawah 15 mGy/min menggunakan fluoro berdenyut (≤ 15 pps) dan SSD ≥ 45 cm',
    },
    challengeHint: {
      en: 'Use Pulse Rate ≤ 15 pps, Tube Current ≤ 3.5 mA, and SSD ≥ 45 cm.',
      bm: 'Gunakan Kadar Denyutan ≤ 15 pps, Arus Tiub ≤ 3.5 mA, dan SSD ≥ 45 cm.',
    },
    getBadge: (vals, lang) => (vals.p1 <= 15 ? (lang === 'en' ? 'Low-Dose Pulsed' : 'Berdenyut Dos Rendah') : lang === 'en' ? 'Cine / High Rate' : 'Cine / Kadar Tinggi'),
    getReadouts: (vals) => {
      const kerma = (((vals.p1 / 15) * vals.p2 * 4.5) * ((45 / vals.p3) ** 2)).toFixed(1);
      return [
        { label: { en: 'Air Kerma', bm: 'Kerma Udara' }, value: `${kerma} mGy/m`, colorClass: 'text-[#F97316]' },
        { label: { en: 'Frame Rate', bm: 'Kadar Bingkai' }, value: `${vals.p1} pps`, colorClass: 'text-[#8aebff]' },
        { label: { en: 'Skin Dist.', bm: 'Jarak Kulit' }, value: `${vals.p3} cm`, colorClass: 'text-[#6af2de]' },
      ];
    },
    getMeterStatus: (vals, lang) => {
      const kerma = (vals.p1 / 15) * vals.p2 * 4.5 * ((45 / vals.p3) ** 2);
      if (vals.a1 || vals.a2 || vals.a3) {
        return { label: lang === 'en' ? 'Artifact Degradation' : 'Degradasi Artifak', color: 'text-[#F59E0B]', midOpacity: 'bg-[#F59E0B]/85', highOpacity: 'bg-[#F43F5E]/40' };
      }
      if (kerma > 22) {
        return { label: lang === 'en' ? 'High Skin Dose Risk' : 'Risiko Dos Kulit Tinggi', color: 'text-[#F43F5E]', midOpacity: 'bg-[#F59E0B]/70', highOpacity: 'bg-[#F43F5E]/85' };
      }
      return { label: lang === 'en' ? 'ALARA Compliant' : 'Mematuhi ALARA', color: 'text-[#10B981]', midOpacity: 'bg-[#F59E0B]/40', highOpacity: 'bg-[#F43F5E]/20' };
    },
    getChallengeScore: (vals) => {
      const kerma = (vals.p1 / 15) * vals.p2 * 4.5 * ((45 / vals.p3) ** 2);
      let score = 40;
      if (kerma < 15.0) score += 25;
      if (vals.p1 <= 15) score += 20;
      if (vals.p3 >= 45) score += 15;
      return Math.min(100, score);
    },
  },

  mammo: {
    id: 'mammo',
    title: { en: 'Mammography Interactive Parameter Lab', bm: 'Makmal Parameter Interaktif Mamografi' },
    mechanismSubtitle: { en: '3D Physical Mechanism', bm: 'Mekanisme Fizikal 3D' },
    mechanismTitle: { en: 'Mo/Rh Characteristic Beam & Compression', bm: 'Alur Berkarakteristik Mo/Rh & Mampatan' },
    mechanismBadge: '50 μm a-Se Detector',
    outputSubtitle: { en: 'Real-Time 2D Output', bm: 'Output 2D Masa Nyata' },
    outputTitle: { en: 'High-Res Digital Mammogram', bm: 'Mamogram Digital Resolusi Tinggi' },
    sliders: [
      {
        id: 'p1',
        label: { en: 'Low-Energy kVp', bm: 'kVp Tenaga Rendah' },
        tooltip: { en: '25–30 kVp maximizes photoelectric contrast between glandular and adipose tissue.', bm: '25–30 kVp memaksimumkan kontras fotoelektrik antara tisu kelenjar dan lemak.' },
        description: { en: 'Controls soft-tissue contrast & K-edge spectrum.', bm: 'Mengawal kontras tisu lembut & spektrum tepi-K.' },
        min: 24,
        max: 34,
        step: 1,
        unit: 'kVp',
        defaultVal: 28,
        optimalVal: 28,
        resetVal: 34,
      },
      {
        id: 'p2',
        label: { en: 'Compression Force', bm: 'Daya Mampatan' },
        tooltip: { en: 'Uniform compression reduces tissue thickness, scatter, and Mean Glandular Dose.', bm: 'Mampatan seragam mengurangkan ketebalan tisu, serakan dan Dos Kelenjar Min.' },
        description: { en: 'Reduces thickness, scatter & motion blur.', bm: 'Mengurangkan ketebalan, serakan & kekaburan.' },
        min: 60,
        max: 200,
        step: 10,
        unit: 'N',
        defaultVal: 150,
        optimalVal: 150,
        resetVal: 70,
      },
      {
        id: 'p3',
        label: { en: 'Exposure (mAs)', bm: 'Pendedahan (mAs)' },
        tooltip: { en: 'AEC regulates mAs for compressed thickness to maintain constant detector SNR.', bm: 'AEC mengawal selia mAs bagi ketebalan termampat untuk mengekalkan SNR pengesan.' },
        description: { en: 'Adjusts photon fluence & glandular dose.', bm: 'Melaraskan fluks foton & dos kelenjar.' },
        min: 30,
        max: 140,
        step: 5,
        unit: 'mAs',
        defaultVal: 65,
        optimalVal: 65,
        resetVal: 130,
        accent: 'rf-orange',
      },
    ],
    artifacts: [
      { en: 'Motion Unsharpness', bm: 'Ketidaktajaman Pergerakan' },
      { en: 'Skin-Fold Artifact', bm: 'Artifak Lipatan Kulit' },
      { en: 'Grid Line Pattern', bm: 'Corak Garisan Grid' },
    ],
    artifactIntro: {
      en: 'Toggle mammography artifacts affecting 100 μm micro-calcification visibility.',
      bm: 'Togol artifak mamografi yang menjejaskan keterlihatan mikrokalsifikasi 100 μm.',
    },
    challengePrompt: {
      en: 'Challenge: Keep Mean Glandular Dose < 2.0 mGy while preserving high soft-tissue contrast (26–29 kVp, Compression ≥ 130 N)',
      bm: 'Cabaran: Kekalkan Dos Kelenjar Min < 2.0 mGy sambil mengekalkan kontras tisu lembut tinggi (26–29 kVp, Mampatan ≥ 130 N)',
    },
    challengeHint: {
      en: 'Use 26–29 kVp, Compression ≥ 130 N, and 50–80 mAs.',
      bm: 'Gunakan 26–29 kVp, Mampatan ≥ 130 N, dan 50–80 mAs.',
    },
    getBadge: (vals, lang) => (vals.p1 <= 29 ? (lang === 'en' ? 'Mo/Mo High Contrast' : 'Kontras Tinggi Mo/Mo') : lang === 'en' ? 'Rh/Rh Dense Breast' : 'Rh/Rh Tisu Padat'),
    getReadouts: (vals) => {
      const thickness = Math.round(72 - (vals.p2 - 60) * 0.22);
      const mgd = (((vals.p1 / 28) ** 2 * (vals.p3 / 65) * 1.45) * (thickness / 48)).toFixed(2);
      return [
        { label: { en: 'Mean Gland. Dose', bm: 'Dos Kelenjar Min' }, value: `${mgd} mGy`, colorClass: 'text-[#F97316]' },
        { label: { en: 'Thickness', bm: 'Ketebalan' }, value: `${thickness} mm`, colorClass: 'text-[#8aebff]' },
        { label: { en: 'Pixel Pitch', bm: 'Pic Piksel' }, value: '50 μm', colorClass: 'text-[#6af2de]' },
      ];
    },
    getMeterStatus: (vals, lang) => {
      const thickness = Math.round(72 - (vals.p2 - 60) * 0.22);
      const mgd = ((vals.p1 / 28) ** 2 * (vals.p3 / 65) * 1.45) * (thickness / 48);
      if (vals.a1 || vals.a2 || vals.a3) {
        return { label: lang === 'en' ? 'Artifact Degradation' : 'Degradasi Artifak', color: 'text-[#F59E0B]', midOpacity: 'bg-[#F59E0B]/85', highOpacity: 'bg-[#F43F5E]/40' };
      }
      if (mgd > 2.5) {
        return { label: lang === 'en' ? 'High MGD Warning' : 'Amaran MGD Tinggi', color: 'text-[#F43F5E]', midOpacity: 'bg-[#F59E0B]/70', highOpacity: 'bg-[#F43F5E]/85' };
      }
      return { label: lang === 'en' ? 'MQSA Compliant' : 'Mematuhi MQSA', color: 'text-[#10B981]', midOpacity: 'bg-[#F59E0B]/40', highOpacity: 'bg-[#F43F5E]/20' };
    },
    getChallengeScore: (vals) => {
      const thickness = Math.round(72 - (vals.p2 - 60) * 0.22);
      const mgd = ((vals.p1 / 28) ** 2 * (vals.p3 / 65) * 1.45) * (thickness / 48);
      let score = 40;
      if (mgd < 2.0) score += 25;
      if (vals.p1 >= 26 && vals.p1 <= 29) score += 20;
      if (vals.p2 >= 130) score += 15;
      return Math.min(100, score);
    },
  },

  dexa: {
    id: 'dexa',
    title: { en: 'DEXA Interactive Parameter Lab', bm: 'Makmal Parameter Interaktif DEXA' },
    mechanismSubtitle: { en: '3D Physical Mechanism', bm: 'Mekanisme Fizikal 3D' },
    mechanismTitle: { en: 'Dual-Energy (70 / 140 kVp) Attenuation Subtraction', bm: 'Penolakan Pengecilan Dwi-Tenaga (70 / 140 kVp)' },
    mechanismBadge: 'Ultra-Low Dose (<5 μSv)',
    outputSubtitle: { en: 'Real-Time 2D Output', bm: 'Output 2D Masa Nyata' },
    outputTitle: { en: 'Lumbar Spine L1–L4 BMD Scan', bm: 'Imbasan BMD Tulang Belakang L1–L4' },
    sliders: [
      {
        id: 'p1',
        label: { en: 'Energy Separation (kVp Ratio)', bm: 'Pemisahan Tenaga (Nisbah kVp)' },
        tooltip: { en: 'Greater keV separation cleanly isolates bone mineral from overlying soft tissue.', bm: 'Pemisahan keV yang lebih besar memisahkan mineral tulang daripada tisu lembut dengan tepat.' },
        description: { en: 'Controls dual-energy algebraic bone isolation.', bm: 'Mengawal pengasingan tulang algebra dwi-tenaga.' },
        min: 1.2,
        max: 2.4,
        step: 0.1,
        unit: '×',
        defaultVal: 2.0,
        optimalVal: 2.0,
        resetVal: 1.3,
      },
      {
        id: 'p2',
        label: { en: 'Scan Sweep Speed', bm: 'Kelajuan Sapuan Imbasan' },
        tooltip: { en: 'Slower sweeps collect more photons per pixel, improving precision CV%.', bm: 'Sapuan lebih perlahan mengumpul lebih banyak foton setiap piksel untuk ketepatan CV%.' },
        description: { en: 'Trades scan duration against BMD precision.', bm: 'Mengimbangi tempoh imbasan berbanding ketepatan BMD.' },
        min: 1,
        max: 5,
        step: 0.5,
        unit: 'mm/s',
        defaultVal: 2.0,
        optimalVal: 2.0,
        resetVal: 4.5,
      },
      {
        id: 'p3',
        label: { en: 'ROI Calibration Offset', bm: 'Ofset Penentukuran ROI' },
        tooltip: { en: 'Simulates phantom calibration drift or soft-tissue baseline offset.', bm: 'Mensimulasikan hanyutan penentukuran fantom atau ofset garis dasar tisu lembut.' },
        description: { en: 'Tests sensitivity to daily phantom QC.', bm: 'Menguji kepekaan terhadap QC fantom harian.' },
        min: -10,
        max: 10,
        step: 1,
        unit: '%',
        defaultVal: 0,
        optimalVal: 0,
        resetVal: 7,
        accent: 'rf-orange',
      },
    ],
    artifacts: [
      { en: 'Aortic Calcification Overlap', bm: 'Pertindihan Kalsifikasi Aorta' },
      { en: 'Metallic Prosthesis ROI', bm: 'ROI Prostesis Logam' },
      { en: 'Patient Spine Rotation', bm: 'Putaran Tulang Belakang' },
    ],
    artifactIntro: {
      en: 'Toggle clinical confounders that falsely elevate or distort areal BMD and WHO T-scores.',
      bm: 'Togol faktor pengganggu klinikal yang menaikkan atau memesongkan BMD dan skor-T WHO secara palsu.',
    },
    challengePrompt: {
      en: 'Challenge: Achieve clinical precision error CV < 1.0% with calibrated ROI (Offset = 0%) and clean dual-energy separation (≥ 1.9×)',
      bm: 'Cabaran: Capai ralat ketepatan klinikal CV < 1.0% dengan ROI tertentukur (Ofset = 0%) dan pemisahan dwi-tenaga bersih (≥ 1.9×)',
    },
    challengeHint: {
      en: 'Set Energy Ratio ≥ 1.9×, Scan Speed ≤ 2.5 mm/s, and Calibration Offset = 0%.',
      bm: 'Tetapkan Nisbah Tenaga ≥ 1.9×, Kelajuan Imbasan ≤ 2.5 mm/s, dan Ofset = 0%.',
    },
    getBadge: (vals, lang) => {
      const bmd = 1.05 * (1 + vals.p3 / 100);
      const tScore = (bmd - 1.18) / 0.12;
      if (tScore >= -1.0) return lang === 'en' ? 'Normal BMD' : 'BMD Normal';
      if (tScore > -2.5) return lang === 'en' ? 'Osteopenia' : 'Osteopenia';
      return lang === 'en' ? 'Osteoporosis' : 'Osteoporosis';
    },
    getReadouts: (vals) => {
      const bmd = (1.05 * (1 + vals.p3 / 100)).toFixed(2);
      const tScore = ((Number(bmd) - 1.18) / 0.12).toFixed(1);
      const cv = (0.4 + vals.p2 * 0.22 + Math.abs(vals.p3) * 0.08 + (2.4 - vals.p1) * 0.3).toFixed(2);
      return [
        { label: { en: 'Lumbar BMD', bm: 'BMD Lumbar' }, value: `${bmd} g/cm²`, colorClass: 'text-[#8aebff]' },
        { label: { en: 'T-Score', bm: 'Skor-T' }, value: tScore, colorClass: 'text-[#6af2de]' },
        { label: { en: 'Precision CV', bm: 'Ketepatan CV' }, value: `${cv}%`, colorClass: 'text-[#F97316]' },
      ];
    },
    getMeterStatus: (vals, lang) => {
      const cv = 0.4 + vals.p2 * 0.22 + Math.abs(vals.p3) * 0.08 + (2.4 - vals.p1) * 0.3;
      if (vals.a1 || vals.a2 || vals.a3) {
        return { label: lang === 'en' ? 'False BMD Elevation' : 'Kenaikan BMD Palsu', color: 'text-[#F59E0B]', midOpacity: 'bg-[#F59E0B]/85', highOpacity: 'bg-[#F43F5E]/40' };
      }
      if (cv > 1.2 || Math.abs(vals.p3) > 3) {
        return { label: lang === 'en' ? 'Calibration Drift' : 'Hanyutan Penentukuran', color: 'text-[#F43F5E]', midOpacity: 'bg-[#F59E0B]/70', highOpacity: 'bg-[#F43F5E]/85' };
      }
      return { label: lang === 'en' ? 'ISCD QC Valid' : 'Sah QC ISCD', color: 'text-[#10B981]', midOpacity: 'bg-[#F59E0B]/40', highOpacity: 'bg-[#F43F5E]/20' };
    },
    getChallengeScore: (vals) => {
      const cv = 0.4 + vals.p2 * 0.22 + Math.abs(vals.p3) * 0.08 + (2.4 - vals.p1) * 0.3;
      let score = 40;
      if (cv < 1.0) score += 25;
      if (vals.p3 === 0) score += 20;
      if (vals.p1 >= 1.9) score += 15;
      return Math.min(100, score);
    },
  },
};
