"use client";

import * as THREE from "three";
import { useEffect, useRef, useState } from "react";

export type CosmicTopic = "space" | "rocket" | "blackhole" | "concept";

type TopicWorldProps = { topic: CosmicTopic; label: string; request: string };
type SolarWorld = { id: string; name: string; color: number; texture: string; orbit: number; size: number; speed: number; description: string; presence: string; satellites: string; moonCount: number; rings?: boolean };

const solarWorlds: SolarWorld[] = [
  { id: "mercury", name: "Mercury", color: 0xb9a596, texture: "2k_mercury.jpg", orbit: 1.65, size: 0.13, speed: 1.8, description: "The smallest and closest planet to the Sun.", presence: "No known life · visited by robotic spacecraft", satellites: "No moons", moonCount: 0 },
  { id: "venus", name: "Venus", color: 0xd9a56a, texture: "2k_venus_surface.jpg", orbit: 2.12, size: 0.2, speed: 1.4, description: "A rocky planet wrapped in a very hot, thick atmosphere.", presence: "No known life · robotic visitors only", satellites: "No moons", moonCount: 0 },
  { id: "earth", name: "Earth", color: 0x3d8ccb, texture: "2k_earth_daymap.jpg", orbit: 2.7, size: 0.28, speed: 1.12, description: "Our ocean world, with air, liquid water, and a protective magnetic field.", presence: "The only known world with life", satellites: "Moon + human-made satellites shown in blue", moonCount: 1 },
  { id: "mars", name: "Mars", color: 0xb9523c, texture: "2k_mars.jpg", orbit: 3.28, size: 0.21, speed: 0.9, description: "A cold, rocky desert with giant volcanoes and ancient river clues.", presence: "No known life · inhabited by robotic explorers", satellites: "Phobos and Deimos (natural moons)", moonCount: 2 },
  { id: "jupiter", name: "Jupiter", color: 0xd6a272, texture: "2k_jupiter.jpg", orbit: 4.25, size: 0.62, speed: 0.48, description: "The largest planet—a gas giant with storms bigger than Earth.", presence: "No solid surface for us to live on", satellites: "Many natural moons; four large ones are shown", moonCount: 4 },
  { id: "saturn", name: "Saturn", color: 0xe0c17d, texture: "2k_saturn.jpg", orbit: 5.25, size: 0.52, speed: 0.36, description: "A gas giant surrounded by an enormous system of icy rings.", presence: "No solid surface for us to live on", satellites: "Many natural moons; small moons are shown", moonCount: 3, rings: true },
  { id: "uranus", name: "Uranus", color: 0x87d1d4, texture: "2k_uranus.jpg", orbit: 6.2, size: 0.37, speed: 0.25, description: "An icy giant that rolls around the Sun tipped dramatically on its side.", presence: "No known life · no current human habitat", satellites: "Natural moons are shown", moonCount: 2 },
  { id: "neptune", name: "Neptune", color: 0x486fcb, texture: "2k_neptune.jpg", orbit: 7.05, size: 0.35, speed: 0.18, description: "A distant icy giant with extremely fast winds.", presence: "No known life · no human habitat", satellites: "Triton is its largest moon", moonCount: 1 },
];

function makeStars(count: number) {
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    const radius = 12 + Math.random() * 38;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[index * 3 + 1] = radius * Math.cos(phi);
    positions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xf7f1dd, size: 0.07, sizeAttenuation: true, transparent: true, opacity: 0.92 }));
}

function orbitPath(radius: number, color = 0x4a638d) {
  const points = Array.from({ length: 96 }, (_, index) => {
    const angle = (index / 95) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  });
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.4 }));
}

function addMoons(parent: THREE.Group, planetSize: number, count: number, color = 0xd9d4c8) {
  for (let index = 0; index < count; index += 1) {
    const moonOrbit = planetSize * (2.1 + index * 0.82);
    const moonAnchor = new THREE.Group();
    moonAnchor.rotation.y = index * 1.8;
    const moon = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.035, planetSize * (index === 0 ? 0.24 : 0.15)), 18, 18), new THREE.MeshStandardMaterial({ color, roughness: 1 }));
    moon.position.x = moonOrbit;
    moonAnchor.add(moon, orbitPath(moonOrbit, 0x7790b3));
    moonAnchor.scale.setScalar(0.4);
    parent.add(moonAnchor);
  }
}

function addSatellite(parent: THREE.Group, planetSize: number) {
  const satelliteOrbit = planetSize * 2.8;
  const anchor = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.09), new THREE.MeshStandardMaterial({ color: 0xe7edf6, metalness: 0.75, roughness: 0.28 }));
  const panelMaterial = new THREE.MeshStandardMaterial({ color: 0x4ca4d9, emissive: 0x09273e, emissiveIntensity: 0.6, metalness: 0.5, roughness: 0.25 });
  const leftPanel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.07), panelMaterial);
  const rightPanel = leftPanel.clone();
  leftPanel.position.x = -0.14;
  rightPanel.position.x = 0.14;
  const satellite = new THREE.Group();
  satellite.add(body, leftPanel, rightPanel);
  satellite.position.x = satelliteOrbit;
  anchor.add(satellite, orbitPath(satelliteOrbit, 0x58b8e7));
  anchor.scale.setScalar(0.48);
  parent.add(anchor);
  return anchor;
}

type SolarScene = { update: (seconds: number) => void };

function loadColorTexture(loader: THREE.TextureLoader, file: string) {
  const texture = loader.load(`/textures/solar-system/${file}`);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function addAsteroidBelt(system: THREE.Group) {
  const count = 720;
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 3.7 + Math.random() * 0.3;
    positions[index * 3] = Math.cos(angle) * radius;
    positions[index * 3 + 1] = (Math.random() - 0.5) * 0.055;
    positions[index * 3 + 2] = Math.sin(angle) * radius;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  system.add(new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xb9a28d, size: 0.018, transparent: true, opacity: 0.72, sizeAttenuation: true })));
}

function addSolarSystem(scene: THREE.Scene, focusRef: React.MutableRefObject<string | null>, camera: THREE.PerspectiveCamera) {
  const system = new THREE.Group();
  system.rotation.x = 0.46;
  const loader = new THREE.TextureLoader();
  const moonTexture = loadColorTexture(loader, "2k_moon.jpg");
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.72, 64, 64), new THREE.MeshBasicMaterial({ map: loadColorTexture(loader, "2k_sun.jpg") }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.98, 64, 64), new THREE.MeshBasicMaterial({ color: 0xffa342, transparent: true, opacity: 0.14, side: THREE.BackSide, blending: THREE.AdditiveBlending }));
  const innerGlow = new THREE.PointLight(0xffc165, 44, 30, 2);
  system.add(sun, halo, innerGlow);
  addAsteroidBelt(system);
  const bodies = solarWorlds.map((world, index) => {
    const anchor = new THREE.Group();
    const planetGroup = new THREE.Group();
    const material = new THREE.MeshPhysicalMaterial({ map: loadColorTexture(loader, world.texture), color: 0xffffff, roughness: world.id === "earth" ? 0.46 : 0.7, metalness: 0.02, clearcoat: world.id === "earth" ? 0.16 : 0, clearcoatRoughness: 0.38, emissive: 0x000000 });
    const planet = new THREE.Mesh(new THREE.SphereGeometry(world.size, 64, 64), material);
    planetGroup.add(planet);
    if (world.rings) {
      const ringMap = loader.load("/textures/solar-system/2k_saturn_ring_alpha.png");
      const rings = new THREE.Mesh(new THREE.RingGeometry(world.size * 1.28, world.size * 2.28, 128), new THREE.MeshBasicMaterial({ color: 0xe8d59f, map: ringMap, alphaMap: ringMap, transparent: true, opacity: 0.88, side: THREE.DoubleSide }));
      rings.rotation.set(Math.PI * 0.5, 0.18, 0.32);
      planetGroup.add(rings);
    }
    if (world.moonCount) addMoons(planetGroup, world.size, world.moonCount, 0xd9d4c8);
    planetGroup.traverse((object) => {
      if (object instanceof THREE.Mesh && object !== planet && object.material instanceof THREE.MeshStandardMaterial && !object.material.map) object.material.map = moonTexture;
    });
    const satellite = world.id === "earth" ? addSatellite(planetGroup, world.size) : null;
    anchor.add(planetGroup);
    system.add(orbitPath(world.orbit), anchor);
    return { world, anchor, planetGroup, planet, material, satellite, phase: index * 0.77 };
  });
  scene.add(system);
  const lookAt = new THREE.Vector3();
  const worldPosition = new THREE.Vector3();
  const targetCamera = new THREE.Vector3(0, 7.7, 14.3);
  return {
    update(seconds: number) {
      sun.rotation.y += 0.002;
      let focusedBody: (typeof bodies)[number] | undefined;
      bodies.forEach((body) => {
        const angle = seconds * body.world.speed * 0.16 + body.phase;
        body.anchor.position.set(Math.cos(angle) * body.world.orbit, 0, Math.sin(angle) * body.world.orbit);
        body.planetGroup.rotation.y += 0.012;
        body.planetGroup.rotation.z = Math.sin(seconds * 0.4 + body.phase) * 0.08;
        if (body.satellite) body.satellite.rotation.y = seconds * 2.1;
        const focused = focusRef.current === body.world.id;
        const nextScale = focused ? 1.6 : 1;
        body.planetGroup.scale.x = THREE.MathUtils.lerp(body.planetGroup.scale.x, nextScale, 0.1);
        body.planetGroup.scale.y = THREE.MathUtils.lerp(body.planetGroup.scale.y, nextScale, 0.1);
        body.planetGroup.scale.z = THREE.MathUtils.lerp(body.planetGroup.scale.z, nextScale, 0.1);
        body.material.emissive.setHex(focused ? 0x24334f : 0x000000);
        body.material.emissiveIntensity = focused ? 0.65 : 0;
        if (focused) focusedBody = body;
      });
      if (focusedBody) {
        focusedBody.anchor.getWorldPosition(worldPosition);
        const renderedRadius = focusedBody.world.size * 1.6;
        targetCamera.copy(worldPosition).add(new THREE.Vector3(0, Math.max(1.25, renderedRadius * 2.3), Math.max(2.7, renderedRadius * 7.4)));
        camera.position.lerp(targetCamera, 0.038);
        lookAt.lerp(worldPosition, 0.08);
      } else {
        targetCamera.set(0, 7.7, 14.3);
        camera.position.lerp(targetCamera, 0.035);
        lookAt.lerp(new THREE.Vector3(), 0.065);
      }
      camera.lookAt(lookAt);
    },
  } satisfies SolarScene;
}

function makeAccretionDiskMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 point = vUv * 2.0 - 1.0;
        float radius = length(point);
        float angle = atan(point.y, point.x);
        float outerEdge = 1.0 - smoothstep(0.88, 1.0, radius);
        float innerEdge = smoothstep(0.30, 0.35, radius);
        float ring = outerEdge * innerEdge;
        float spiral = 0.94 + 0.06 * sin(angle * 7.0 - radius * 20.0 + uTime * 0.95);
        float grain = 0.97 + 0.03 * sin(angle * 27.0 + radius * 13.0 - uTime * 1.4);
        float innerHeat = exp(-25.0 * pow(radius - 0.37, 2.0));
        float outerFade = 1.0 - smoothstep(0.35, 0.98, radius);
        vec3 ember = mix(vec3(0.48, 0.012, 0.002), vec3(1.0, 0.31, 0.025), outerFade);
        vec3 color = mix(ember, vec3(1.0, 0.84, 0.39), innerHeat);
        float alpha = ring * (0.46 + 0.54 * spiral) * grain;
        if (alpha < 0.015) discard;
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}

function makeEventHorizonTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) return new THREE.CanvasTexture(canvas);
  const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, "rgba(0, 0, 0, 1)");
  gradient.addColorStop(0.7, "rgba(0, 0, 0, 1)");
  gradient.addColorStop(0.88, "rgba(0, 0, 0, 0.98)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function addBlackHole(scene: THREE.Scene) {
  const group = new THREE.Group();
  const diskTilt = 1.32;
  const diskMaterial = makeAccretionDiskMaterial();
  const disk = new THREE.Mesh(new THREE.CircleGeometry(2.82, 256), diskMaterial);
  disk.rotation.x = diskTilt;
  disk.renderOrder = 1;

  // This luminous rim is the very hot inner edge of the accretion disk.
  const outerRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.52, 0.018, 8, 180),
    new THREE.MeshBasicMaterial({ color: 0xd23a13, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  outerRim.rotation.x = diskTilt;
  outerRim.renderOrder = 1;

  // A black hole is shown as a circular shadow, not a ball: light cannot reach us from inside it.
  const eventHorizon = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeEventHorizonTexture(), transparent: true, depthWrite: false, depthTest: false }));
  eventHorizon.scale.set(1.88, 1.88, 1);
  eventHorizon.renderOrder = 8;

  group.add(disk, outerRim, eventHorizon);
  group.userData.update = (seconds: number) => {
    diskMaterial.uniforms.uTime.value = seconds;
    group.position.y = Math.sin(seconds * 0.55) * 0.025;
  };
  scene.add(group);
  return group;
}

function addConcept(scene: THREE.Scene) {
  const group = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 3), new THREE.MeshStandardMaterial({ color: 0x9b83ed, emissive: 0x372664, emissiveIntensity: 0.65, roughness: 0.3, metalness: 0.18 }));
  group.add(core);
  const lineMaterial = new THREE.LineBasicMaterial({ color: 0xe6bd78, transparent: true, opacity: 0.6 });
  for (let index = 0; index < 9; index += 1) {
    const angle = (index / 9) * Math.PI * 2;
    const radius = 2.1 + (index % 3) * 0.38;
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (index % 2) * 0.05, 20, 20), new THREE.MeshStandardMaterial({ color: index % 2 ? 0xf59f87 : 0x79bed5, emissive: index % 2 ? 0x4f1721 : 0x0e3345, emissiveIntensity: 0.6 }));
    node.position.set(Math.cos(angle) * radius, Math.sin(angle * 2) * 0.56, Math.sin(angle) * radius * 0.42);
    group.add(node, new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), node.position.clone()]), lineMaterial));
  }
  scene.add(group);
  return group;
}

export function TopicWorld({ topic, label, request }: TopicWorldProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedWorld, setSelectedWorld] = useState<string | null>(null);
  const selectedWorldRef = useRef(selectedWorld);
  useEffect(() => { selectedWorldRef.current = selectedWorld; }, [selectedWorld]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || topic === "rocket") return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(topic === "space" ? 49 : 38, 1, 0.1, 100);
    const cameraPosition: [number, number, number] = topic === "space" ? [0, 7.7, 14.3] : topic === "blackhole" ? [0, 0.24, 8.8] : [0, 1.1, 8];
    camera.position.set(...cameraPosition);
    camera.lookAt(0, 0, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = topic === "space" ? 1.24 : topic === "blackhole" ? 1.2 : 1;
    mount.appendChild(renderer.domElement);
    if (topic === "space" || topic === "blackhole") {
      const background = new THREE.TextureLoader().load("/textures/solar-system/2k_stars_milky_way.jpg");
      background.colorSpace = THREE.SRGBColorSpace;
      background.mapping = THREE.EquirectangularReflectionMapping;
      scene.background = background;
    }
    scene.add(new THREE.HemisphereLight(0x9ebbe8, 0x0b0c1b, 1.2), makeStars(topic === "space" ? 360 : 900));
    const key = new THREE.DirectionalLight(0xffeed1, 2.5);
    key.position.set(4, 5, 6);
    scene.add(key);
    const rim = new THREE.PointLight(topic === "blackhole" ? 0xff8a3b : 0x9682ff, 30, 18, 2);
    rim.position.set(-4, 2, -2);
    scene.add(rim);
    const subject = topic === "space" ? addSolarSystem(scene, selectedWorldRef, camera) : topic === "blackhole" ? addBlackHole(scene) : addConcept(scene);
    let frame = 0;
    const resize = () => {
      const width = Math.max(1, mount.clientWidth);
      const height = Math.max(1, mount.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();
    const render = (time: number) => {
      const seconds = time / 1000;
      if (topic === "space") (subject as SolarScene).update(seconds);
      else if (topic === "blackhole") {
        const group = subject as THREE.Group;
        const update = group.userData.update as ((seconds: number) => void) | undefined;
        update?.(seconds);
      } else {
        const group = subject as THREE.Group;
        group.rotation.y += 0.0045;
        group.rotation.x += Math.sin(seconds * 0.35) * 0.0008;
      }
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); renderer.dispose(); mount.removeChild(renderer.domElement); };
  }, [topic]);

  if (topic === "rocket") return <div className="topic-world topic-world-rocket topic-world-rocket-embed" aria-label="Interactive 3D Falcon 9 and Dragon 2 model"><iframe title="SpaceX Falcon 9 and Dragon 2, interactive 3D model" src="https://sketchfab.com/models/f709fc945bb2413faf2878aa613cde3d/embed?ui_theme=dark&ui_infos=0&ui_inspector=0&ui_watermark=0" allow="autoplay; fullscreen; xr-spatial-tracking" allowFullScreen /><div className="topic-rocket-credit">Falcon 9 &amp; Dragon 2 model by <a href="https://sketchfab.com/ForestKatsch" target="_blank" rel="noreferrer">Forest Katsch</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></div></div>;

  if (topic === "space") {
    const active = solarWorlds.find((world) => world.id === selectedWorld);
    const detail = active ?? { id: "overview", name: "The Solar System", color: 0xffc25d, description: "An interactive orrery: real surface maps on the planets, but the distances and planet sizes are adjusted so you can see them together.", presence: "Earth is the only world known to have life.", satellites: "Tap a planet to fly in, see its moons, and compare its neighborhood." };
    return <div className="topic-world topic-world-space" aria-label="Interactive solar system"><div ref={mountRef} className="topic-world-canvas" /><section className="solar-explorer"><div className="solar-explorer-head"><span>Solar system map</span><small>Not to scale · moving positions are illustrative</small></div><div className="solar-planet-grid"><button onClick={() => setSelectedWorld(null)} className={!selectedWorld ? "active" : ""} style={{ "--planet-color": "#ffc25d" } as React.CSSProperties}><i /><span>Overview</span></button>{solarWorlds.map((world) => <button key={world.id} onClick={() => setSelectedWorld(world.id)} className={world.id === active?.id ? "active" : ""} style={{ "--planet-color": `#${world.color.toString(16).padStart(6, "0")}` } as React.CSSProperties}><i /><span>{world.name}</span></button>)}</div><article><header><i style={{ background: `#${detail.color.toString(16).padStart(6, "0")}` }} /><div><strong>{detail.name}</strong><small>{detail.description}</small></div></header><p><b>Who is there?</b> {detail.presence}</p><p><b>Orbiting it:</b> {detail.satellites}</p><footer><span className="natural-dot" /> natural moons <span className="satellite-dot" /> human-made satellite <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer">Textures: Solar System Scope · CC BY 4.0</a></footer></article></section><div className="topic-world-caption"><span>☀</span><div><small>Interactive 3D solar system</small><strong>Eight textured planets, moons &amp; satellites</strong></div></div></div>;
  }

  const caption = topic === "blackhole" ? "A 3D black-hole learning scene" : "A 3D idea constellation";
  return <div className={`topic-world topic-world-${topic}`} ref={mountRef} aria-label={`${label}: ${caption}`}><div className="topic-world-caption"><span>{topic === "blackhole" ? "◉" : "✧"}</span><div><small>{caption}</small><strong>{label}</strong>{topic === "blackhole" ? <em>Superheated gas circles outside the dark event horizon.</em> : <em>Built from your question: “{request}”</em>}</div></div></div>;
}
