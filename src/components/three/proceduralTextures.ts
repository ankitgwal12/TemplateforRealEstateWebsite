import * as THREE from 'three';

export interface ProceduralTextureSet {
  stoneMap: THREE.CanvasTexture;
  stoneRoughness: THREE.CanvasTexture;
  metalRoughness: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates zero-dependency procedural PBR textures for the architectural pavilion.
 * Color maps use SRGBColorSpace; roughness/data maps remain linear.
 */
export function createArchitecturalTextures(maxAnisotropy = 4): ProceduralTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Travertine / Architectural Limestone Albedo
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 512;
  stoneCanvas.height = 512;
  const sCtx = stoneCanvas.getContext('2d');
  if (sCtx) {
    sCtx.fillStyle = '#ddd7cb';
    sCtx.fillRect(0, 0, 512, 512);
    // Subtle horizontal sedimentary veining
    for (let y = 0; y < 512; y += 2) {
      const wave = Math.sin(y * 0.045) * 6 + Math.cos(y * 0.17) * 4;
      const shade = 210 + Math.round(wave + (Math.random() - 0.5) * 14);
      sCtx.fillStyle = `rgb(${shade}, ${shade - 6}, ${shade - 15})`;
      sCtx.fillRect(0, y, 512, 2);
    }
    // Delicate ashlar stone panel joints
    sCtx.strokeStyle = 'rgba(130, 122, 110, 0.22)';
    sCtx.lineWidth = 1.5;
    for (let y = 0; y < 512; y += 128) {
      sCtx.beginPath();
      sCtx.moveTo(0, y);
      sCtx.lineTo(512, y);
      sCtx.stroke();
      const offset = (y / 128) % 2 === 0 ? 0 : 128;
      for (let x = offset; x < 512; x += 256) {
        sCtx.beginPath();
        sCtx.moveTo(x, y);
        sCtx.lineTo(x, y + 128);
        sCtx.stroke();
      }
    }
  }
  const stoneMap = new THREE.CanvasTexture(stoneCanvas);
  stoneMap.wrapS = THREE.RepeatWrapping;
  stoneMap.wrapT = THREE.RepeatWrapping;
  stoneMap.repeat.set(2, 2);
  stoneMap.colorSpace = THREE.SRGBColorSpace;
  stoneMap.anisotropy = aniso;

  // 2. Stone Roughness Map (linear)
  const srCanvas = document.createElement('canvas');
  srCanvas.width = 256;
  srCanvas.height = 256;
  const srCtx = srCanvas.getContext('2d');
  if (srCtx) {
    srCtx.fillStyle = '#c8c8c8';
    srCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const v = 165 + Math.floor(Math.random() * 65);
      srCtx.fillStyle = `rgb(${v},${v},${v})`;
      srCtx.fillRect(x, y, 2, 1);
    }
  }
  const stoneRoughness = new THREE.CanvasTexture(srCanvas);
  stoneRoughness.wrapS = THREE.RepeatWrapping;
  stoneRoughness.wrapT = THREE.RepeatWrapping;
  stoneRoughness.repeat.set(2, 2);
  stoneRoughness.anisotropy = aniso;

  // 3. Brushed Metal Roughness Map (linear)
  const mrCanvas = document.createElement('canvas');
  mrCanvas.width = 256;
  mrCanvas.height = 256;
  const mrCtx = mrCanvas.getContext('2d');
  if (mrCtx) {
    mrCtx.fillStyle = '#5a5a5a';
    mrCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = 68 + Math.floor(Math.random() * 58);
      mrCtx.fillStyle = `rgb(${v},${v},${v})`;
      mrCtx.fillRect(0, y, 256, 1);
    }
  }
  const metalRoughness = new THREE.CanvasTexture(mrCanvas);
  metalRoughness.wrapS = THREE.RepeatWrapping;
  metalRoughness.wrapT = THREE.RepeatWrapping;
  metalRoughness.anisotropy = aniso;

  // 4. Soft Radial Contact Shadow Plane
  const csCanvas = document.createElement('canvas');
  csCanvas.width = 256;
  csCanvas.height = 256;
  const csCtx = csCanvas.getContext('2d');
  if (csCtx) {
    const grad = csCtx.createRadialGradient(128, 128, 14, 128, 128, 120);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    csCtx.fillStyle = grad;
    csCtx.fillRect(0, 0, 256, 256);
  }
  const contactShadow = new THREE.CanvasTexture(csCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 5. Subtle Rooftop Infinity Pool Surface Ripples (bump/roughness)
  const wCanvas = document.createElement('canvas');
  wCanvas.width = 256;
  wCanvas.height = 256;
  const wCtx = wCanvas.getContext('2d');
  if (wCtx) {
    wCtx.fillStyle = '#808080';
    wCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      for (let x = 0; x < 256; x += 3) {
        const val =
          128 +
          Math.round(
            Math.sin(x * 0.14 + Math.cos(y * 0.08) * 1.6) * 28 +
              Math.cos(y * 0.19 - x * 0.05) * 20
          );
        wCtx.fillStyle = `rgb(${val},${val},${val})`;
        wCtx.fillRect(x, y, 3, 3);
      }
    }
  }
  const waterNormal = new THREE.CanvasTexture(wCanvas);
  waterNormal.wrapS = THREE.RepeatWrapping;
  waterNormal.wrapT = THREE.RepeatWrapping;
  waterNormal.repeat.set(2, 2);

  return {
    stoneMap,
    stoneRoughness,
    metalRoughness,
    contactShadow,
    waterNormal,
    dispose: () => {
      stoneMap.dispose();
      stoneRoughness.dispose();
      metalRoughness.dispose();
      contactShadow.dispose();
      waterNormal.dispose();
    },
  };
}
