"use client";

import * as THREE from "three";
import { useEffect, useRef } from "react";

export type CosmicTopic = "space" | "rocket" | "concept";

type TopicWorldProps = {
  topic: CosmicTopic;
  label: string;
  request: string;
};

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
  return new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xf7f1dd, size: 0.08, sizeAttenuation: true, transparent: true, opacity: 0.9 }));
}

function addPlanet(scene: THREE.Scene) {
  const planet = new THREE.Group();
  const surface = new THREE.Mesh(
    new THREE.SphereGeometry(1.7, 64, 64),
    new THREE.MeshStandardMaterial({ color: 0x3d80b1, roughness: 0.82, metalness: 0.02 }),
  );
  const cloudBand = new THREE.Mesh(
    new THREE.SphereGeometry(1.735, 48, 48),
    new THREE.MeshStandardMaterial({ color: 0xdce9e8, transparent: true, opacity: 0.14, roughness: 1 }),
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.45, 0.026, 10, 96),
    new THREE.MeshBasicMaterial({ color: 0xf0c573, transparent: true, opacity: 0.58 }),
  );
  ring.rotation.x = Math.PI * 0.42;
  planet.add(surface, cloudBand, ring);
  scene.add(planet);
  return planet;
}

function addRocket(scene: THREE.Scene) {
  const rocket = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf4ede2, roughness: 0.42, metalness: 0.12 });
  const red = new THREE.MeshStandardMaterial({ color: 0xe35f58, roughness: 0.38, metalness: 0.08 });
  const windowMaterial = new THREE.MeshStandardMaterial({ color: 0x68bed9, roughness: 0.18, metalness: 0.28, emissive: 0x0b2135, emissiveIntensity: 0.45 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 2.8, 32), white);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.25, 32), red);
  nose.position.y = 2.02;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.63, 0.63, 0.24, 32), red);
  collar.position.y = 0.62;
  const porthole = new THREE.Mesh(new THREE.SphereGeometry(0.25, 28, 20), windowMaterial);
  porthole.position.set(0, 0.78, 0.56);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.25, 20), new THREE.MeshBasicMaterial({ color: 0xffc45e, transparent: true, opacity: 0.88 }));
  flame.position.y = -2.02;
  flame.rotation.x = Math.PI;
  rocket.add(body, nose, collar, porthole, flame);
  for (const angle of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.92, 3), red);
    fin.position.set(Math.cos(angle) * 0.62, -1.02, Math.sin(angle) * 0.62);
    fin.rotation.set(Math.PI * 0.5, 0, -angle);
    rocket.add(fin);
  }
  rocket.rotation.set(-0.16, -0.5, 0.08);
  scene.add(rocket);
  return { rocket, flame };
}

function addConcept(scene: THREE.Scene) {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.05, 3),
    new THREE.MeshStandardMaterial({ color: 0x9b83ed, emissive: 0x372664, emissiveIntensity: 0.65, roughness: 0.3, metalness: 0.18 }),
  );
  group.add(core);
  const lineMaterial = new THREE.LineBasicMaterial({ color: 0xe6bd78, transparent: true, opacity: 0.6 });
  for (let index = 0; index < 9; index += 1) {
    const angle = (index / 9) * Math.PI * 2;
    const radius = 2.1 + (index % 3) * 0.38;
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(0.16 + (index % 2) * 0.05, 20, 20),
      new THREE.MeshStandardMaterial({ color: index % 2 ? 0xf59f87 : 0x79bed5, emissive: index % 2 ? 0x4f1721 : 0x0e3345, emissiveIntensity: 0.6 }),
    );
    node.position.set(Math.cos(angle) * radius, Math.sin(angle * 2) * 0.56, Math.sin(angle) * radius * 0.42);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), node.position.clone()]), lineMaterial);
    group.add(node, line);
  }
  scene.add(group);
  return group;
}

export function TopicWorld({ topic, label, request }: TopicWorldProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 1.1, 8);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x9ebbe8, 0x0b0c1b, 1.2));
    const key = new THREE.DirectionalLight(0xffeed1, 2.3);
    key.position.set(4, 5, 6);
    scene.add(key);
    const rim = new THREE.PointLight(0x9682ff, 25, 15, 2);
    rim.position.set(-4, 2, -2);
    scene.add(rim, makeStars(900));

    const subject = topic === "space" ? addPlanet(scene) : topic === "rocket" ? addRocket(scene) : addConcept(scene);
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
      if (topic === "rocket") {
        const rocketSubject = subject as { rocket: THREE.Group; flame: THREE.Mesh };
        rocketSubject.rocket.rotation.y = -0.5 + Math.sin(seconds * 0.45) * 0.16;
        rocketSubject.rocket.position.y = Math.sin(seconds * 1.25) * 0.22;
        rocketSubject.flame.scale.y = 0.82 + Math.sin(seconds * 11) * 0.16;
      } else {
        const groupSubject = subject as THREE.Group;
        groupSubject.rotation.y += topic === "space" ? 0.002 : 0.0045;
        groupSubject.rotation.x = Math.sin(seconds * 0.35) * 0.08;
      }
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [topic]);

  const caption = topic === "space" ? "A playful 3D solar neighbourhood" : topic === "rocket" ? "A 3D rocket learning scene" : "A 3D idea constellation";
  return <div className={`topic-world topic-world-${topic}`} ref={mountRef} aria-label={`${label}: ${caption}`}>
    <div className="topic-world-caption"><span>{topic === "space" ? "✦" : topic === "rocket" ? "🚀" : "✧"}</span><div><small>{caption}</small><strong>{label}</strong>{topic === "concept" && <em>Built from your question: “{request}”</em>}</div></div>
  </div>;
}
