import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { getLetter, getMovableLine, getRowCol } from '../utils/puzzle';

function getBoardMetrics(cols, rows) {
  const maxDim = Math.max(cols, rows);
  if (maxDim >= 6) {
    return { tileSize: 0.68, tileGap: 0.065, tileDepth: 0.18 };
  }
  if (maxDim === 4) {
    return { tileSize: 0.88, tileGap: 0.08, tileDepth: 0.21 };
  }
  return { tileSize: 1.08, tileGap: 0.1, tileDepth: 0.24 };
}

function gridToWorld(row, col, cols, rows, tilePitch) {
  const offsetX = ((cols - 1) * tilePitch) / 2;
  const offsetY = ((rows - 1) * tilePitch) / 2;
  return {
    x: col * tilePitch - offsetX,
    y: -(row * tilePitch - offsetY),
  };
}

function createRoundedRectShape(width, height, radius) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function createLetterTexture(tileNum, isCorrect, theme) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = isCorrect ? theme.tileCorrect : theme.tileBase;
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(
    size * 0.35,
    size * 0.3,
    size * 0.05,
    size * 0.5,
    size * 0.5,
    size * 0.75
  );
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.10)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.18)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const pad = 26;
  const r = 44;
  ctx.strokeStyle = isCorrect ? theme.tileCorrectBorder : theme.tileBorder;
  ctx.lineWidth = isCorrect ? 9 : 5;
  ctx.beginPath();
  ctx.roundRect(pad, pad, size - pad * 2, size - pad * 2, r);
  ctx.stroke();

  // Subtle alphabetical index (1..26) in top-left
  ctx.fillStyle = theme.subTextColor;
  ctx.globalAlpha = 0.65;
  ctx.font = '600 48px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(String(tileNum), 54, 50);
  ctx.globalAlpha = 1;

  // Main uppercase letter
  const letter = getLetter(tileNum);
  ctx.fillStyle = isCorrect ? theme.textCorrectColor : theme.textColor;
  ctx.font = '700 232px "Space Grotesk", "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, size / 2, size / 2 + 12);

  // Correct-position indicator dot
  if (isCorrect) {
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.arc(size - 64, 64, 15, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function createCapTexture(theme) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = theme.capBase;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = theme.capBorder;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(18, 18, size - 36, size - 36, 28);
  ctx.stroke();

  ctx.fillStyle = theme.subTextColor;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 12, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export default function PuzzleBoard3D({
  board,
  cols,
  rows,
  letterCount,
  onTileClick,
  isWon,
  theme,
  showCorrectHighlight = true,
}) {
  const containerRef = useRef(null);
  const boardRef = useRef(board);
  const colsRef = useRef(cols);
  const onTileClickRef = useRef(onTileClick);
  const isWonRef = useRef(isWon);
  const themeRef = useRef(theme);
  const highlightRef = useRef(showCorrectHighlight);

  boardRef.current = board;
  colsRef.current = cols;
  onTileClickRef.current = onTileClick;
  isWonRef.current = isWon;
  themeRef.current = theme;
  highlightRef.current = showCorrectHighlight;

  const sceneStateRef = useRef(null);

  // Initialize / rebuild Three.js Scene when grid dimensions change
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const { tileSize, tileGap, tileDepth } = getBoardMetrics(cols, rows);
    const tilePitch = tileSize + tileGap;
    const frameWidth = cols * tilePitch + 0.38;
    const frameHeight = rows * tilePitch + 0.38;

    const scene = new THREE.Scene();

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 460;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    const computeCameraZ = (w, h) => {
      const aspect = Math.max(w / Math.max(h, 1), 0.5);
      const tanHalfFov = Math.tan((38 * Math.PI) / 360);
      const distV = (frameHeight / 2) / (tanHalfFov * 0.8);
      const distH = (frameWidth / 2) / (tanHalfFov * aspect * 0.84);
      return Math.max(distV, distH, 5.6);
    };

    camera.position.set(0, -1.05, computeCameraZ(width, height));
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.78);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(themeRef.current.keyLightColor, 1.85);
    keyLight.position.set(3.4, 4.8, 7.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    const shadowBound = Math.max(frameWidth, frameHeight) * 0.65;
    keyLight.shadow.camera.left = -shadowBound;
    keyLight.shadow.camera.right = shadowBound;
    keyLight.shadow.camera.top = shadowBound;
    keyLight.shadow.camera.bottom = -shadowBound;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(themeRef.current.rimLightColor, 0.85);
    rimLight.position.set(-4.5, -3.5, 3.2);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xffffff, 0.5, 16);
    fillLight.position.set(0, 0, 6);
    scene.add(fillLight);

    const boardGroup = new THREE.Group();
    scene.add(boardGroup);

    // Outer frame
    const frameGeo = new RoundedBoxGeometry(frameWidth, frameHeight, 0.34, 4, 0.14);
    const frameMat = new THREE.MeshStandardMaterial({
      color: themeRef.current.boardColor,
      roughness: 0.45,
      metalness: 0.35,
    });
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.z = -0.21;
    frameMesh.receiveShadow = true;
    frameMesh.castShadow = true;
    boardGroup.add(frameMesh);

    // Recessed inner tray
    const trayWidth = cols * tilePitch + 0.08;
    const trayHeight = rows * tilePitch + 0.08;
    const trayGeo = new RoundedBoxGeometry(trayWidth, trayHeight, 0.1, 2, 0.06);
    const trayMat = new THREE.MeshStandardMaterial({
      color: themeRef.current.slotColor,
      roughness: 0.75,
      metalness: 0.15,
    });
    const trayMesh = new THREE.Mesh(trayGeo, trayMat);
    trayMesh.position.z = -0.07;
    trayMesh.receiveShadow = true;
    boardGroup.add(trayMesh);

    // Subtle slot markers on the tray
    const slotGeo = new RoundedBoxGeometry(tileSize * 0.94, tileSize * 0.94, 0.02, 2, 0.05);
    const slotMat = new THREE.MeshStandardMaterial({
      color: themeRef.current.boardRimColor,
      roughness: 0.65,
      metalness: 0.25,
      transparent: true,
      opacity: 0.25,
    });
    for (let i = 0; i < cols * rows; i++) {
      const { row, col } = getRowCol(i, cols);
      const { x, y } = gridToWorld(row, col, cols, rows, tilePitch);
      const slotMesh = new THREE.Mesh(slotGeo, slotMat);
      slotMesh.position.set(x, y, -0.015);
      slotMesh.receiveShadow = true;
      boardGroup.add(slotMesh);
    }

    // Fixed end-cap blocks (for non-rectangular letter counts like 26 in 6x5)
    const capMeshes = [];
    const capGeo = new RoundedBoxGeometry(tileSize * 0.96, tileSize * 0.96, tileDepth * 0.52, 3, 0.06);
    const capFaceSize = tileSize * 0.96 - 0.06;
    const capFaceShape = createRoundedRectShape(capFaceSize, capFaceSize, 0.05);
    const capFaceGeo = new THREE.ShapeGeometry(capFaceShape, 6);
    const capPosAttr = capFaceGeo.attributes.position;
    const capUvs = new Float32Array(capPosAttr.count * 2);
    for (let i = 0; i < capPosAttr.count; i++) {
      capUvs[i * 2] = (capPosAttr.getX(i) + capFaceSize / 2) / capFaceSize;
      capUvs[i * 2 + 1] = (capPosAttr.getY(i) + capFaceSize / 2) / capFaceSize;
    }
    capFaceGeo.setAttribute('uv', new THREE.BufferAttribute(capUvs, 2));

    const capMat = new THREE.MeshStandardMaterial({
      color: themeRef.current.capBase,
      roughness: 0.6,
      metalness: 0.25,
    });
    const capFaceMat = new THREE.MeshStandardMaterial({
      roughness: 0.6,
      metalness: 0.15,
    });

    boardRef.current.forEach((val, idx) => {
      if (val !== -1) return;
      const { row, col } = getRowCol(idx, cols);
      const { x, y } = gridToWorld(row, col, cols, rows, tilePitch);
      const capGroup = new THREE.Group();
      const body = new THREE.Mesh(capGeo, capMat);
      body.receiveShadow = true;
      const face = new THREE.Mesh(capFaceGeo, capFaceMat);
      face.position.z = (tileDepth * 0.52) / 2 + 0.002;
      capGroup.add(body);
      capGroup.add(face);
      capGroup.position.set(x, y, (tileDepth * 0.52) / 2);
      boardGroup.add(capGroup);
      capMeshes.push(capGroup);
    });

    // Create movable 3D letter tiles
    const tileBodyGeo = new RoundedBoxGeometry(tileSize, tileSize, tileDepth, 4, 0.075);
    const faceSize = tileSize - 0.06;
    const faceShape = createRoundedRectShape(faceSize, faceSize, 0.055);
    const faceGeo = new THREE.ShapeGeometry(faceShape, 6);

    const posAttr = faceGeo.attributes.position;
    const uvs = new Float32Array(posAttr.count * 2);
    for (let i = 0; i < posAttr.count; i++) {
      uvs[i * 2] = (posAttr.getX(i) + faceSize / 2) / faceSize;
      uvs[i * 2 + 1] = (posAttr.getY(i) + faceSize / 2) / faceSize;
    }
    faceGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

    const tiles = new Map();
    const pickableMeshes = [];

    for (let num = 1; num <= letterCount; num++) {
      const tileGroup = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: themeRef.current.tileBase,
        roughness: 0.32,
        metalness: 0.28,
      });
      const bodyMesh = new THREE.Mesh(tileBodyGeo, bodyMat);
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      bodyMesh.userData.tileNumber = num;

      const faceMat = new THREE.MeshStandardMaterial({
        roughness: 0.35,
        metalness: 0.08,
      });
      const faceMesh = new THREE.Mesh(faceGeo, faceMat);
      faceMesh.position.z = tileDepth / 2 + 0.002;
      faceMesh.receiveShadow = true;
      faceMesh.userData.tileNumber = num;

      tileGroup.add(bodyMesh);
      tileGroup.add(faceMesh);
      boardGroup.add(tileGroup);

      pickableMeshes.push(bodyMesh, faceMesh);

      tiles.set(num, {
        num,
        group: tileGroup,
        bodyMat,
        faceMat,
        texture: null,
        lastCorrectState: null,
        lastThemeId: null,
        targetPos: new THREE.Vector3(0, 0, tileDepth / 2),
      });
    }

    sceneStateRef.current = {
      scene,
      camera,
      renderer,
      boardGroup,
      frameMat,
      trayMat,
      slotMat,
      capMat,
      capFaceMat,
      capTexture: null,
      lastCapThemeId: null,
      keyLight,
      rimLight,
      tiles,
      tilePitch,
      tileDepth,
    };

    // Interaction state
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hoveredTileNum = null;
    let targetTiltX = 0;
    let targetTiltY = 0;
    let pointerDownPos = null;

    const updatePointer = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const getHitTileNumber = () => {
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);
      if (hits.length > 0) {
        return hits[0].object.userData.tileNumber;
      }
      return null;
    };

    const handlePointerMove = (e) => {
      updatePointer(e.clientX, e.clientY);
      targetTiltY = pointer.x * 0.12;
      targetTiltX = -pointer.y * 0.09;

      const hitNum = getHitTileNumber();
      if (hitNum !== null && !isWonRef.current) {
        const idx = boardRef.current.indexOf(hitNum);
        const movable = getMovableLine(boardRef.current, idx, colsRef.current) !== null;
        hoveredTileNum = movable ? hitNum : null;
        renderer.domElement.style.cursor = movable ? 'pointer' : 'default';
      } else {
        hoveredTileNum = null;
        renderer.domElement.style.cursor = 'default';
      }
    };

    const handlePointerLeave = () => {
      targetTiltX = 0;
      targetTiltY = 0;
      hoveredTileNum = null;
      renderer.domElement.style.cursor = 'default';
    };

    const handlePointerDown = (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      updatePointer(e.clientX, e.clientY);
    };

    const handlePointerUp = (e) => {
      if (!pointerDownPos) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      pointerDownPos = null;
      if (Math.hypot(dx, dy) > 12) return;

      updatePointer(e.clientX, e.clientY);
      const hitNum = getHitTileNumber();
      if (hitNum !== null) {
        const idx = boardRef.current.indexOf(hitNum);
        if (idx !== -1) {
          onTileClickRef.current(idx);
        }
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointermove', handlePointerMove);
    domEl.addEventListener('pointerleave', handlePointerLeave);
    domEl.addEventListener('pointerdown', handlePointerDown);
    domEl.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w === 0 || h === 0) continue;
        camera.aspect = w / h;
        camera.position.z = computeCameraZ(w, h);
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const lerpFactor = 1 - Math.exp(-18 * dt);

      boardGroup.rotation.x += (targetTiltX - boardGroup.rotation.x) * (1 - Math.exp(-8 * dt));
      boardGroup.rotation.y += (targetTiltY - boardGroup.rotation.y) * (1 - Math.exp(-8 * dt));

      tiles.forEach((tile) => {
        const isHovered = tile.num === hoveredTileNum && !isWonRef.current;
        let desiredZ = tileDepth / 2 + (isHovered ? 0.065 : 0);

        if (isWonRef.current) {
          desiredZ += Math.sin(elapsed * 4.2 + tile.num * 0.45) * 0.07 + 0.04;
        }

        tile.group.position.x += (tile.targetPos.x - tile.group.position.x) * lerpFactor;
        tile.group.position.y += (tile.targetPos.y - tile.group.position.y) * lerpFactor;
        tile.group.position.z += (desiredZ - tile.group.position.z) * lerpFactor;
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointermove', handlePointerMove);
      domEl.removeEventListener('pointerleave', handlePointerLeave);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('pointerup', handlePointerUp);

      tiles.forEach((tile) => {
        if (tile.texture) tile.texture.dispose();
        tile.bodyMat.dispose();
        tile.faceMat.dispose();
      });
      if (sceneStateRef.current?.capTexture) {
        sceneStateRef.current.capTexture.dispose();
      }
      sceneStateRef.current = null;

      capGeo.dispose();
      capFaceGeo.dispose();
      capMat.dispose();
      capFaceMat.dispose();
      tileBodyGeo.dispose();
      faceGeo.dispose();
      frameGeo.dispose();
      frameMat.dispose();
      trayGeo.dispose();
      trayMat.dispose();
      slotGeo.dispose();
      slotMat.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [cols, rows, letterCount]);

  // Sync board positions, theme, and textures whenever state changes
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state) return;

    const {
      frameMat,
      trayMat,
      slotMat,
      capMat,
      capFaceMat,
      keyLight,
      rimLight,
      tiles,
      tilePitch,
      tileDepth,
    } = state;

    frameMat.color.setHex(theme.boardColor);
    trayMat.color.setHex(theme.slotColor);
    slotMat.color.setHex(theme.boardRimColor);
    capMat.color.set(theme.capBase);
    keyLight.color.setHex(theme.keyLightColor);
    rimLight.color.setHex(theme.rimLightColor);

    if (state.lastCapThemeId !== theme.id) {
      const nextCapTex = createCapTexture(theme);
      if (state.capTexture) state.capTexture.dispose();
      state.capTexture = nextCapTex;
      capFaceMat.map = nextCapTex;
      capFaceMat.needsUpdate = true;
      state.lastCapThemeId = theme.id;
    }

    board.forEach((num, idx) => {
      if (num <= 0) return;
      const tile = tiles.get(num);
      if (!tile) return;

      const { row, col } = getRowCol(idx, cols);
      const { x, y } = gridToWorld(row, col, cols, rows, tilePitch);
      tile.targetPos.set(x, y, tileDepth / 2);

      if (tile.lastThemeId === null) {
        tile.group.position.copy(tile.targetPos);
      }

      const isCorrect = showCorrectHighlight && num === idx + 1;
      if (tile.lastCorrectState !== isCorrect || tile.lastThemeId !== theme.id) {
        tile.bodyMat.color.set(isCorrect ? theme.tileCorrectBorder : theme.tileBase);
        const nextTex = createLetterTexture(num, isCorrect, theme);
        if (tile.texture) tile.texture.dispose();
        tile.texture = nextTex;
        tile.faceMat.map = nextTex;
        tile.faceMat.needsUpdate = true;
        tile.lastCorrectState = isCorrect;
        tile.lastThemeId = theme.id;
      }
    });
  }, [board, cols, rows, theme, showCorrectHighlight]);

  return (
    <div
      ref={containerRef}
      className="board-3d-canvas"
      aria-label={`${cols} by ${rows} 3D alphabet sliding puzzle board`}
    />
  );
}
