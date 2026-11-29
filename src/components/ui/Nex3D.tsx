'use client';
/**
 * NEX, o gato assessor, modelado em 3D com formas simples (sem arquivo de modelo): cabeça, orelhas, olhos que
 * piscam e acompanham o cursor, bigodes e a faixa presidencial no peito. `humor` muda o olhar e as orelhas.
 */
import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

export type HumorNex = 'alerta' | 'bom' | 'neutro';
const OLHO = { alerta: '#ffb347', bom: '#9df0b8', neutro: '#f3dfae' } as const;

function Gato({ humor, movimento }: { humor: HumorNex; movimento: boolean }) {
  const corpo = useRef<THREE.Group>(null), cabeca = useRef<THREE.Group>(null);
  const olhoE = useRef<THREE.Mesh>(null), olhoD = useRef<THREE.Mesh>(null);
  const orelhaE = useRef<THREE.Group>(null), orelhaD = useRef<THREE.Group>(null), rabo = useRef<THREE.Mesh>(null);
  const alvo = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const mover = (e: PointerEvent) => { alvo.current.x = (e.clientX / innerWidth) * 2 - 1; alvo.current.y = (e.clientY / innerHeight) * 2 - 1; };
    addEventListener('pointermove', mover, { passive: true });
    return () => removeEventListener('pointermove', mover);
  }, []);
  const pelo = useMemo(() => new THREE.MeshStandardMaterial({ color: '#17150f', metalness: 0.55, roughness: 0.42 }), []);
  const ouro = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d6b26e', metalness: 0.9, roughness: 0.25, emissive: '#6b5220', emissiveIntensity: 0.35 }), []);
  const brilho = useMemo(() => new THREE.MeshBasicMaterial({ color: OLHO.neutro, toneMapped: false }), []);
  const bigodes = useMemo(() => {
    const p: number[] = [];
    for (const lado of [-1, 1]) for (const dy of [-0.07, 0, 0.07]) p.push(lado * 0.2, -0.16 + dy * 0.4, 0.86, lado * 0.95, -0.16 + dy * 2.2, 0.62);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g;
  }, []);
  const cor = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime, k = Math.min(1, dt * 5);
    if (cabeca.current) {
      cabeca.current.rotation.y += ((movimento ? alvo.current.x * 0.55 : 0) - cabeca.current.rotation.y) * k;
      cabeca.current.rotation.x += ((movimento ? alvo.current.y * 0.3 : 0) - cabeca.current.rotation.x) * k;
      cabeca.current.rotation.z = movimento ? Math.sin(t * 0.7) * 0.04 + (humor === 'alerta' ? 0.09 : 0) : 0;
    }
    if (corpo.current) corpo.current.position.y = movimento ? Math.sin(t * 1.4) * 0.045 : 0;
    // pisca a cada ~4 s; no bom humor, olhos semicerrados de satisfação
    const fase = t % 4.2, piscando = movimento && fase > 4.02;
    const abertura = piscando ? 0.08 : humor === 'bom' ? 0.42 : humor === 'alerta' ? 1.12 : 1;
    for (const o of [olhoE.current, olhoD.current]) if (o) o.scale.y += (abertura - o.scale.y) * Math.min(1, dt * 18);
    brilho.color.lerp(cor.set(OLHO[humor]), k);
    const abano = movimento && (t % 6.5) < 0.5 ? Math.sin(t * 34) * 0.16 : 0;
    if (orelhaE.current) orelhaE.current.rotation.z = 0.2 + (humor === 'alerta' ? -0.14 : 0) + abano;
    if (orelhaD.current) orelhaD.current.rotation.z = -0.2 + (humor === 'alerta' ? 0.14 : 0);
    if (rabo.current) rabo.current.rotation.z = movimento ? Math.sin(t * (humor === 'alerta' ? 4 : 1.6)) * 0.22 : 0;
  });
  return (
    <group ref={corpo} position={[0, -0.25, 0]}>
      {/* tronco e peito */}
      <mesh material={pelo} position={[0, -1.05, 0]} scale={[0.86, 1, 0.74]}><sphereGeometry args={[0.8, 32, 24]} /></mesh>
      {/* faixa presidencial */}
      <mesh material={ouro} position={[0, -0.86, 0.02]} rotation={[0.05, 0, -0.72]} scale={[1, 1, 0.9]}><torusGeometry args={[0.72, 0.085, 10, 48, Math.PI * 1.02]} /></mesh>
      <mesh ref={rabo} material={pelo} position={[0.62, -1.2, -0.25]} rotation={[0, 0, -0.5]}><torusGeometry args={[0.42, 0.075, 10, 24, Math.PI * 1.1]} /></mesh>
      <group ref={cabeca} position={[0, 0.12, 0.05]}>
        <mesh material={pelo} scale={[1.06, 0.9, 0.94]}><sphereGeometry args={[0.86, 40, 32]} /></mesh>
        {([[-1, orelhaE], [1, orelhaD]] as const).map(([lado, ref]) => (
          <group key={lado} ref={ref} position={[lado * 0.52, 0.62, 0]}>
            <mesh material={pelo} position={[0, 0.2, 0]}><coneGeometry args={[0.3, 0.62, 4]} /></mesh>
            <mesh material={ouro} position={[0, 0.17, 0.11]} scale={[0.55, 0.62, 0.3]}><coneGeometry args={[0.3, 0.62, 4]} /></mesh>
          </group>
        ))}
        <mesh ref={olhoE} material={brilho} position={[-0.33, 0.1, 0.74]} scale={[1, 1, 0.35]}><sphereGeometry args={[0.135, 20, 16]} /></mesh>
        <mesh ref={olhoD} material={brilho} position={[0.33, 0.1, 0.74]} scale={[1, 1, 0.35]}><sphereGeometry args={[0.135, 20, 16]} /></mesh>
        <mesh position={[-0.33, 0.1, 0.8]} scale={[0.28, 1, 0.3]}><sphereGeometry args={[0.12, 12, 12]} /><meshBasicMaterial color="#0b0b0d" /></mesh>
        <mesh position={[0.33, 0.1, 0.8]} scale={[0.28, 1, 0.3]}><sphereGeometry args={[0.12, 12, 12]} /><meshBasicMaterial color="#0b0b0d" /></mesh>
        <mesh material={ouro} position={[0, -0.13, 0.86]} rotation={[Math.PI, 0, 0]} scale={[1, 0.7, 0.6]}><coneGeometry args={[0.075, 0.1, 3]} /></mesh>
        <lineSegments geometry={bigodes}><lineBasicMaterial color="#cfd0cd" transparent opacity={0.7} /></lineSegments>
      </group>
    </group>
  );
}

export default function Nex3D({ humor = 'neutro', movimento = true, ativo = true }: { humor?: HumorNex; movimento?: boolean; ativo?: boolean }) {
  return (
    <Canvas frameloop={ativo ? 'always' : 'demand'} dpr={[1, 2]} camera={{ fov: 30, position: [0, 0.05, 6.4] }} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 4, 5]} intensity={2.4} color="#fff1d0" />
      <directionalLight position={[-4, 2, -3]} intensity={3} color="#d6b26e" />
      <pointLight position={[0, -1.5, 3]} intensity={6} color="#cfd0cd" />
      <Gato humor={humor} movimento={movimento} />
    </Canvas>
  );
}
