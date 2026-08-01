/**
 * three-scene.js
 *
 * Creates a visible 3D Earth scene with:
 * - a real-looking Earth sphere
 * - subtle atmosphere glow
 * - light clouds
 * - orbital rings
 * - green debris points distributed across the globe
 */

const SpaceViz = (() => {
  let scene, camera, renderer, controls, container;
  let earthMesh, atmosphereMesh, cloudsMesh, activeShellRing, debrisPoints, stars;
  const shellRings = [];

  const EARTH_RADIUS = 1.6;
  const MAX_SHELL_RADIUS = 4.6;
  const REFERENCE_SHELLS_KM = [400, 800, 1200, 1600, 2000];

  const COLOR_ACCENT = 0x5ee6d6;
  const COLOR_DANGER = 0xff7a59;

  function kmToRadius(km) {
    return EARTH_RADIUS + (km / 2000) * (MAX_SHELL_RADIUS - EARTH_RADIUS);
  }

  function setTextureColorSpace(texture) {
    if (!texture) return texture;

    if (typeof THREE.SRGBColorSpace !== "undefined") {
      texture.colorSpace = THREE.SRGBColorSpace;
    } else if (typeof THREE.sRGBEncoding !== "undefined") {
      texture.encoding = THREE.sRGBEncoding;
    }

    texture.needsUpdate = true;
    return texture;
  }

  function createCircleLine(radius, color, opacity = 0.6) {
    const points = [];
    const segments = 120;

    for (let i = 0; i <= segments; i += 1) {
      const angle = (i / segments) * Math.PI * 2;
      points.push(
        new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
      );
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false
    });

    return new THREE.LineLoop(geometry, material);
  }

  function updateCircleLine(line, radius, color, opacity = 0.6) {
    const points = [];
    const segments = 120;

    for (let i = 0; i <= segments; i += 1) {
      const angle = (i / segments) * Math.PI * 2;
      points.push(
        new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
      );
    }

    line.geometry.dispose();
    line.geometry = new THREE.BufferGeometry().setFromPoints(points);
    line.material.color.set(color);
    line.material.opacity = opacity;
  }

  function createDebrisPoints(count, shellRadius) {
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i += 1) {
      const u = Math.random();
      const v = Math.random();

      const phi = Math.acos(2 * u - 1);
      const theta = 2 * Math.PI * v;

      const radius = shellRadius + (Math.random() - 0.5) * 0.04;
      const height = (Math.random() - 0.5) * 0.04;

      const x = Math.sin(phi) * Math.cos(theta) * radius;
      const y = Math.cos(phi) * radius + height;
      const z = Math.sin(phi) * Math.sin(theta) * radius;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: COLOR_ACCENT,
      size: 0.05,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    });

    return new THREE.Points(geometry, material);
  }

  function createEarthTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");

    const oceanGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    oceanGradient.addColorStop(0, "#0d2f58");
    oceanGradient.addColorStop(0.5, "#1a5a93");
    oceanGradient.addColorStop(1, "#09213c");
    ctx.fillStyle = oceanGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const continents = [
      {
        points: [
          [0.18, 0.28],
          [0.12, 0.34],
          [0.14, 0.42],
          [0.20, 0.46],
          [0.27, 0.44],
          [0.31, 0.38],
          [0.28, 0.30],
          [0.22, 0.24]
        ],
        fill: "#2e7b43",
        outline: "#113820"
      },
      {
        points: [
          [0.35, 0.58],
          [0.31, 0.66],
          [0.27, 0.74],
          [0.31, 0.83],
          [0.39, 0.84],
          [0.43, 0.77],
          [0.42, 0.67],
          [0.39, 0.60]
        ],
        fill: "#3a8d4c",
        outline: "#123b21"
      },
      {
        points: [
          [0.53, 0.28],
          [0.49, 0.33],
          [0.49, 0.42],
          [0.56, 0.48],
          [0.63, 0.45],
          [0.67, 0.40],
          [0.67, 0.32],
          [0.61, 0.26]
        ],
        fill: "#2e7b43",
        outline: "#113820"
      },
      {
        points: [
          [0.67, 0.30],
          [0.63, 0.35],
          [0.63, 0.48],
          [0.71, 0.52],
          [0.77, 0.46],
          [0.80, 0.39],
          [0.77, 0.32]
        ],
        fill: "#3f914f",
        outline: "#123b21"
      },
      {
        points: [
          [0.72, 0.64],
          [0.70, 0.70],
          [0.74, 0.77],
          [0.79, 0.80],
          [0.82, 0.74],
          [0.80, 0.68],
          [0.76, 0.62]
        ],
        fill: "#3f914f",
        outline: "#123b21"
      },
      {
        points: [
          [0.24, 0.74],
          [0.20, 0.79],
          [0.23, 0.87],
          [0.30, 0.90],
          [0.34, 0.84],
          [0.31, 0.77]
        ],
        fill: "#3f914f",
        outline: "#123b21"
      }
    ];

    continents.forEach((continent) => {
      ctx.beginPath();
      ctx.moveTo(continent.points[0][0] * canvas.width, continent.points[0][1] * canvas.height);

      for (let i = 1; i < continent.points.length; i += 1) {
        ctx.lineTo(continent.points[i][0] * canvas.width, continent.points[i][1] * canvas.height);
      }
      ctx.closePath();

      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, continent.fill);
      gradient.addColorStop(1, "#1d5a31");

      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.strokeStyle = continent.outline;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    });

    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 5000; i += 1) {
      const x = Math.random() * canvas.width;
      const y = Math.random() * canvas.height;
      const size = 1 + Math.random() * 2;
      ctx.fillRect(x, y, size, size);
    }
    ctx.restore();

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.anisotropy = 8;
    return setTextureColorSpace(texture);
  }

  function createBumpTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");

    const image = ctx.createImageData(canvas.width, canvas.height);
    const data = image.data;

    for (let y = 0; y < canvas.height; y += 1) {
      for (let x = 0; x < canvas.width; x += 1) {
        const nx = x / canvas.width;
        const ny = y / canvas.height;

        const wave =
          Math.sin(nx * 12 + ny * 6) * 0.5 +
          Math.cos(nx * 7 - ny * 3) * 0.25 +
          0.5;

        const value = Math.min(255, Math.max(0, Math.floor(wave * 150 + 40)));

        const i = (y * canvas.width + x) * 4;
        data[i] = value;
        data[i + 1] = value;
        data[i + 2] = value;
        data[i + 3] = 255;
      }
    }

    ctx.putImageData(image, 0, 0);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
    return texture;
  }

  function createCloudTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < 80; i += 1) {
      const x = Math.random() * canvas.width;
      const y = Math.random() * canvas.height;
      const radius = 30 + Math.random() * 70;

      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, `rgba(255,255,255,${0.06 + Math.random() * 0.1})`);
      gradient.addColorStop(1, "rgba(255,255,255,0)");

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
    return setTextureColorSpace(texture);
  }

  function createStarField() {
    const count = 1600;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i += 1) {
      const radius = 14 + Math.random() * 16;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      const color = new THREE.Color();
      color.setHSL(0.6 + Math.random() * 0.2, 0.3, 0.7 + Math.random() * 0.25);

      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.05,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      vertexColors: true
    });

    return new THREE.Points(geometry, material);
  }

  function init() {
    if (typeof THREE === "undefined") {
      console.error("Three.js is not loaded.");
      return;
    }

    if (!container) {
      container = document.getElementById("three-container");
    }

    if (!container) {
      container = document.createElement("div");
      container.id = "three-container";
      container.style.width = "100%";
      container.style.height = "100%";
      document.body.appendChild(container);
    }

    if (scene) {
      onWindowResize();
      return;
    }

    const width = Math.max(container.clientWidth || 900, 300);
    const height = Math.max(container.clientHeight || 520, 300);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020611);

    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.2, 7.6);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x020611, 1);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";

    if (typeof THREE.SRGBColorSpace !== "undefined") {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    if (typeof THREE.OrbitControls !== "undefined") {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.minDistance = 4.5;
      controls.maxDistance = 16;
      controls.enablePan = false;
      controls.target.set(0, 0, 0);
    } else {
      controls = null;
    }

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(4, 5, 6);
    scene.add(dirLight);

    const hemiLight = new THREE.HemisphereLight(0x8ec5ff, 0x1a2a3a, 0.45);
    scene.add(hemiLight);

    const earthTexture = createEarthTexture();
    const earthBumpTexture = createBumpTexture();
    const cloudTexture = createCloudTexture();

    const earthGeometry = new THREE.SphereGeometry(EARTH_RADIUS, 96, 96);
    const earthMaterial = new THREE.MeshStandardMaterial({
      map: earthTexture,
      bumpMap: earthBumpTexture,
      bumpScale: 0.03,
      roughness: 0.95,
      metalness: 0.0,
      emissive: new THREE.Color(0x081426),
      emissiveIntensity: 0.04
    });

    earthMesh = new THREE.Mesh(earthGeometry, earthMaterial);
    earthMesh.rotation.y = 0.3;
    scene.add(earthMesh);

    const atmosphereGeometry = new THREE.SphereGeometry(EARTH_RADIUS * 1.03, 64, 64);
    const atmosphereMaterial = new THREE.MeshBasicMaterial({
      color: 0x6ab8ff,
      transparent: true,
      opacity: 0.09,
      side: THREE.BackSide
    });

    atmosphereMesh = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    scene.add(atmosphereMesh);

    const cloudGeometry = new THREE.SphereGeometry(EARTH_RADIUS * 1.012, 64, 64);
    const cloudMaterial = new THREE.MeshStandardMaterial({
      map: cloudTexture,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      roughness: 0.95,
      metalness: 0.0
    });

    cloudsMesh = new THREE.Mesh(cloudGeometry, cloudMaterial);
    scene.add(cloudsMesh);

    stars = createStarField();
    scene.add(stars);

    REFERENCE_SHELLS_KM.forEach((km) => {
      const shell = createCircleLine(kmToRadius(km), COLOR_ACCENT, 0.16);
      scene.add(shell);
      shellRings.push(shell);
    });

    activeShellRing = createCircleLine(kmToRadius(0), COLOR_DANGER, 0.9);
    scene.add(activeShellRing);

    debrisPoints = createDebrisPoints(0, EARTH_RADIUS);
    scene.add(debrisPoints);

    const animate = () => {
      requestAnimationFrame(animate);

      if (earthMesh) {
        earthMesh.rotation.y += 0.0014;
      }

      if (cloudsMesh) {
        cloudsMesh.rotation.y += 0.00025;
      }

      if (stars) {
        stars.rotation.y += 0.00005;
      }

      if (controls) {
        controls.update();
      }

      renderer.render(scene, camera);
    };

    animate();
    window.addEventListener("resize", onWindowResize);
  }

  function onWindowResize() {
    if (!container || !camera || !renderer) return;

    const width = Math.max(container.clientWidth || 900, 300);
    const height = Math.max(container.clientHeight || 520, 300);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }

  function update(altitudeKm, fragmentCount, isCatastrophic) {
    init();

    if (!scene || !activeShellRing || !debrisPoints) return;

    const radius = kmToRadius(altitudeKm);

    updateCircleLine(
      activeShellRing,
      radius,
      isCatastrophic ? COLOR_DANGER : COLOR_ACCENT,
      isCatastrophic ? 0.95 : 0.8
    );

    const count = Math.max(0, Math.min(300, fragmentCount || 0));

    if (count > 0) {
      const nextPoints = createDebrisPoints(count, radius);

      debrisPoints.geometry.dispose();
      debrisPoints.material.dispose();

      debrisPoints.geometry = nextPoints.geometry;
      debrisPoints.material = nextPoints.material;
      debrisPoints.visible = true;
    } else {
      debrisPoints.visible = false;
    }
  }

  return {
    init,
    update
  };
})();

window.SpaceViz = SpaceViz;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    SpaceViz.init();
  });
} else {
  SpaceViz.init();
}