'use client';
/**
 * Mapa do Brasil em 3D para a landing: cada UF é extrudada da malha do IBGE (malha-uf.ts) e sobe conforme
 * o valor recebido (0 a 1). Só desenha; os números vêm de quem chama, com a fonte indicada na página.
 */
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { MALHA_UF } from '@/components/jogo/malha-uf';

export interface MapaBrasil3DProps { valores: Record<string, number>; selecionada: string; onSelecionar: (uf: string) => void; movimento: boolean; ativo?: boolean; /** Aproxima a câmera (1 = enquadramento da landing). */ zoom?: number }

const ESC = 1 / 30, ALT = 3;
const ESCURO = new THREE.Color('#2b1e0c'), OURO = new THREE.Color('#e9b851'), CLARO = new THREE.Color('#fff1c4');

function geometrias() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg">${Object.entries(MALHA_UF).map(([k, m]) => `<path id="${k}" d="${m.d}"/>`).join('')}</svg>`;
  const dados = new SVGLoader().parse(svg);
  const itens = dados.paths.map((caminho) => {
    const uf = (caminho.userData?.node as Element | undefined)?.id ?? '';
    const formas = SVGLoader.createShapes(caminho);
    const corpo = new THREE.ExtrudeGeometry(formas, { depth: 1, bevelEnabled: false, curveSegments: 1 });
    const pts: number[] = [];
    formas.forEach((f) => { const p = f.getPoints(1); p.forEach((a, i) => { const b = p[(i + 1) % p.length]; pts.push(a.x, a.y, 1.002, b.x, b.y, 1.002); }); });
    const borda = new THREE.BufferGeometry();
    borda.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return { uf, corpo, borda };
  }).filter((g) => g.uf);
  // Centro real do país na malha, para o mapa ficar no meio da cena.
  const caixa = new THREE.Box3();
  itens.forEach((g) => { g.corpo.computeBoundingBox(); caixa.union(g.corpo.boundingBox!); });
  const centro = caixa.getCenter(new THREE.Vector3());
  return { itens, cx: centro.x, cy: centro.y };
}

function Estado({ g, valor, ativa, onSelecionar }: { g: ReturnType<typeof geometrias>['itens'][number]; valor: number; ativa: boolean; onSelecionar: (uf: string) => void }) {
  const grupo = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const cor = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    const gr = grupo.current, m = mat.current;
    if (!gr || !m) return;
    const alvo = 0.12 + valor * ALT + (ativa ? 0.25 : 0);
    gr.scale.z += (alvo / ESC - gr.scale.z) * Math.min(1, dt * 4);
    cor.copy(ESCURO).lerp(OURO, Math.pow(valor, 0.85));
    if (ativa) cor.lerp(CLARO, 0.55);
    m.color.lerp(cor, Math.min(1, dt * 6));
    m.emissiveIntensity += ((ativa ? 0.35 : 0.04) - m.emissiveIntensity) * Math.min(1, dt * 6);
  });
  const sobre = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); onSelecionar(g.uf); };
  return (
    <group ref={grupo} scale={[1, 1, 0.12 / ESC]}>
      <mesh geometry={g.corpo} onPointerOver={sobre} onPointerDown={sobre}>
        <meshStandardMaterial ref={mat} color="#2b1e0c" metalness={0.75} roughness={0.38} emissive="#e9b851" emissiveIntensity={0.04} side={THREE.DoubleSide} />
      </mesh>
      <lineSegments geometry={g.borda} raycast={() => null}>
        <lineBasicMaterial color={ativa ? '#fff6d2' : '#c9952f'} transparent opacity={ativa ? 1 : 0.55} toneMapped={false} />
      </lineSegments>
    </group>
  );
}

function Pais({ valores, selecionada, onSelecionar, movimento }: MapaBrasil3DProps) {
  const gs = useMemo(geometrias, []);
  const giro = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (giro.current) giro.current.rotation.y = movimento ? Math.sin(clock.elapsedTime * 0.18) * 0.32 - 0.12 : -0.12; });
  return (
    <group ref={giro}>
      {/* SVG: y cresce para o sul. Espelha em y e deita o plano; a extrusão (z) vira altura. */}
      <group rotation-x={-Math.PI / 2} scale={[ESC, -ESC, ESC]} position={[-gs.cx * ESC, 0, -gs.cy * ESC]}>
        {gs.itens.map((g) => <Estado key={g.uf} g={g} valor={valores[g.uf] ?? 0} ativa={g.uf === selecionada} onSelecionar={onSelecionar} />)}
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02}>
        <ringGeometry args={[10, 10.05, 128]} />
        <meshBasicMaterial color="#8a6520" transparent opacity={0.6} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.03}>
        <circleGeometry args={[10, 96]} />
        <meshStandardMaterial color="#0a0806" metalness={0.6} roughness={0.5} />
      </mesh>
    </group>
  );
}

export default function MapaBrasil3D(props: MapaBrasil3DProps) {
  return (
    <div className="np-mapa-cena">
      <Canvas frameloop={props.ativo === false ? 'never' : 'always'} dpr={[1, 2]} camera={{ fov: 34, near: 0.1, far: 100, position: [0, 22.5 / (props.zoom ?? 1), 23.5 / (props.zoom ?? 1)] }} gl={{ antialias: true, alpha: true }} onCreated={({ camera }) => camera.lookAt(0, 0, 0.4)}>
        <ambientLight intensity={0.55} />
        <directionalLight position={[-8, 14, 6]} intensity={2.2} color="#fff1d0" />
        <pointLight position={[7, 5, 8]} intensity={60} distance={30} color="#ffb84a" />
        <Pais {...props} />
      </Canvas>
    </div>
  );
}
