'use client';
/**
 * Plenário em 3D (NEXPÚBLICA): as cadeiras do semicírculo viram um anfiteatro com bancadas em degraus.
 * Só desenha o que o motor já decidiu: a cor de cada cadeira vem de `cores(i)`, a mesma função do Hemiciclo 2D.
 * Carregado apenas no navegador (ver PlenarioVotacao.tsx); nada aqui sorteia votos.
 */
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { assentos } from './basicos';

export interface Plenario3DProps {
  n: number;
  cores: (i: number) => string;
  versao?: unknown;
  onToque?: (i: number) => void;
  /** false quando o jogador pediu menos movimento: a câmera fica parada e as cadeiras não pulsam. */
  movimento: boolean;
  /** 'ouro' = paleta Nexium Prime da landing; padrão 'nex' (jogo). */
  tema?: 'nex' | 'ouro';
  /** Quando presente (0 a 1), a câmera segue a rolagem da página em vez do balanço automático. */
  progresso?: { current: number };
  /** Classe do contêiner; padrão: proporção fixa do jogo. */
  classe?: string;
  /** false pausa o desenho (cena fora da tela). Padrão: desenha sempre. */
  ativo?: boolean;
}

const RAIO = 10;

const TEMAS = {
  nex: { fundo: '#03060b', piso: '#04070c', grade1: '#0f3b4a', grade2: '#0a2430', anel: '#1aa6c4', anelFora: '#3ee7ff', mesa: '#0b1622', luz: '#3ee7ff', sol: '#cfe9ff' },
  ouro: { fundo: '#070504', piso: '#050403', grade1: '#3a2a10', grade2: '#1a1208', anel: '#8a6520', anelFora: '#e9b851', mesa: '#17110a', luz: '#ffcf70', sol: '#fff1d0' },
} as const;
type Tema = (typeof TEMAS)[keyof typeof TEMAS];

/** Converte a cor CSS (inclusive var(--x) e rgba) para THREE.Color, ignorando a transparência. */
function corCss(v: string, cache: Map<string, THREE.Color>): THREE.Color {
  const pronta = cache.get(v);
  if (pronta) return pronta;
  let bruto = v;
  if (bruto.startsWith('var(')) bruto = getComputedStyle(document.documentElement).getPropertyValue(bruto.slice(4, -1)).trim() || '#334';
  const rgba = bruto.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  const c = rgba ? new THREE.Color(+rgba[1] / 255, +rgba[2] / 255, +rgba[3] / 255) : new THREE.Color(bruto);
  cache.set(v, c);
  return c;
}

/** Posição 3D de cada cadeira: fileiras externas mais altas, como um anfiteatro. */
function posicoes(n: number) {
  return assentos(n).map((s) => {
    const r = Math.hypot(s.x, s.y);
    return new THREE.Vector3(s.x * RAIO, (r - 0.3) * 3.2, -s.y * RAIO);
  });
}

function Cadeiras({ n, cores, versao, onToque, movimento }: Plenario3DProps) {
  const corpo = useRef<THREE.InstancedMesh>(null);
  const halo = useRef<THREE.InstancedMesh>(null);
  const pos = useMemo(() => posicoes(n), [n]);
  const cache = useMemo(() => new Map<string, THREE.Color>(), []);
  const ultimaCor = useRef<string[]>([]);
  const mudou = useRef<Float32Array>(new Float32Array(n).fill(-10));
  const relogio = useRef(0);
  const tam = n > 200 ? 0.36 : 0.7;
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Vector3(), []);
  const pv = useMemo(() => new THREE.Vector3(), []);

  // Cores: atualiza só as cadeiras que mudaram e marca o instante para o pulso de luz.
  useLayoutEffect(() => {
    const a = corpo.current, h = halo.current;
    if (!a || !h) return;
    if (mudou.current.length !== n) mudou.current = new Float32Array(n).fill(-10);
    for (let i = 0; i < n; i++) {
      const v = cores(i);
      if (ultimaCor.current[i] === v) continue;
      if (ultimaCor.current[i] !== undefined) mudou.current[i] = relogio.current;
      ultimaCor.current[i] = v;
      const c = corCss(v, cache);
      a.setColorAt(i, c);
      h.setColorAt(i, c);
    }
    if (a.instanceColor) a.instanceColor.needsUpdate = true;
    if (h.instanceColor) h.instanceColor.needsUpdate = true;
  }, [cores, versao, n, cache]);

  useFrame((_, dt) => {
    relogio.current += dt;
    const a = corpo.current, h = halo.current;
    if (!a || !h) return;
    for (let i = 0; i < n; i++) {
      const p = pos[i];
      const idade = relogio.current - mudou.current[i];
      const pulso = movimento && idade < 0.6 ? Math.sin((idade / 0.6) * Math.PI) : 0;
      // A cadeira olha para a mesa no centro do plenário.
      q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.atan2(-p.x, -p.z));
      e.set(tam, tam * (0.9 + pulso * 1.6), tam);
      m.compose(pv.set(p.x, p.y + e.y / 2, p.z), q, e);
      a.setMatrixAt(i, m);
      const brilho = tam * (1.5 + pulso * 3.5);
      e.set(brilho, brilho, brilho);
      m.compose(pv.set(p.x, p.y + 0.02, p.z), q.identity(), e);
      h.setMatrixAt(i, m);
    }
    a.instanceMatrix.needsUpdate = true;
    h.instanceMatrix.needsUpdate = true;
  });

  const clique = (ev: ThreeEvent<MouseEvent>) => {
    if (!onToque || ev.instanceId === undefined) return;
    ev.stopPropagation();
    onToque(ev.instanceId);
  };

  return (
    <>
      <instancedMesh ref={corpo} args={[undefined, undefined, n]} onClick={clique}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.35} metalness={0.4} emissive="#ffffff" emissiveIntensity={0.03} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={halo} args={[undefined, undefined, n]} raycast={() => null}>
        <circleGeometry args={[0.5, 20]} />
        <meshBasicMaterial transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </instancedMesh>
    </>
  );
}

/** Piso, degraus e mesa diretora com linhas de luz. */
function Arquitetura({ n, t }: { n: number; t: Tema }) {
  const aneis = useMemo(() => {
    const raios = Array.from(new Set(assentos(n).map((s) => Math.round(Math.hypot(s.x, s.y) * 1000) / 1000))).sort((a, b) => a - b);
    return raios.map((r) => ({ r: r * RAIO + 0.45, y: (r - 0.3) * 3.2 }));
  }, [n]);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.05}>
        <circleGeometry args={[RAIO * 1.6, 96]} />
        <meshStandardMaterial color={t.piso} roughness={0.9} />
      </mesh>
      <gridHelper args={[RAIO * 3.2, 48, t.grade1, t.grade2]} position-y={-0.04} />
      {aneis.map((a, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position-y={a.y + 0.01}>
          <ringGeometry args={[a.r - 0.04, a.r, 96, 1, 0, Math.PI]} />
          <meshBasicMaterial color={i === aneis.length - 1 ? t.anelFora : t.anel} transparent opacity={i === aneis.length - 1 ? 0.9 : 0.35} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
      <group position={[0, 0, 0.6]}>
        <mesh position-y={0.45}>
          <boxGeometry args={[4.2, 0.9, 1.1]} />
          <meshStandardMaterial color={t.mesa} metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.92, 0.56]}>
          <boxGeometry args={[4.2, 0.05, 0.02]} />
          <meshBasicMaterial color={t.anelFora} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/** Câmera: balanço leve no jogo; na landing, percorre o plenário conforme a rolagem (do alto até a mesa). */
const ROTA: [number, number, number, number, number, number][] = [
  // posição x,y,z · alvo y,z · (x do alvo é 0)
  [0, 25, 9, 0.5, -4.5, 0],
  [-13, 10.5, 13, 1, -3.6, 0],
  [4, 7, 15.5, 1.6, -4, 0],
  [0, 14, 16, 1.2, -4.2, 0],
];
function Camera({ movimento, progresso }: { movimento: boolean; progresso?: { current: number } }) {
  const suave = useRef(progresso?.current ?? 0);
  useFrame(({ camera, clock }, dt) => {
    if (progresso) {
      suave.current += (progresso.current - suave.current) * Math.min(1, dt * 5);
      const u = Math.min(0.9999, Math.max(0, suave.current)) * (ROTA.length - 1), i = Math.floor(u), k0 = u - i, k = k0 * k0 * (3 - 2 * k0);
      const a = ROTA[i], b = ROTA[i + 1];
      const L = (j: number) => a[j] + (b[j] - a[j]) * k;
      // Em tela estreita (celular em pé) a câmera recua para o plenário caber inteiro.
      const rec = (camera as THREE.PerspectiveCamera).aspect < 1 ? 1.22 : 1;
      camera.position.set(L(0) * rec, L(3) + (L(1) - L(3)) * rec, L(4) + (L(2) - L(4)) * rec);
      camera.lookAt(0, L(3), L(4));
      return;
    }
    const t = movimento ? clock.elapsedTime : 0;
    camera.position.set(Math.sin(t * 0.12) * 2.6, 13.5 + Math.sin(t * 0.21) * 0.5, 13.8);
    camera.lookAt(0, 1.4, -4.2);
  });
  return null;
}

export default function Plenario3D(props: Plenario3DProps) {
  const t = TEMAS[props.tema ?? 'nex'];
  return (
    <div className={props.classe ?? 'plenario-3d-cena'}>
      <Canvas frameloop={props.ativo === false ? 'never' : 'always'} dpr={[1, 2]} camera={{ fov: 50, near: 0.1, far: 120 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
        <color attach="background" args={[t.fundo]} />
        <fog attach="fog" args={[t.fundo, 22, 46]} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[6, 14, 8]} intensity={1.1} color={t.sol} />
        <pointLight position={[0, 4, 1]} intensity={30} distance={18} color={t.luz} />
        <Camera movimento={props.movimento} progresso={props.progresso} />
        <Arquitetura n={props.n} t={t} />
        <Cadeiras {...props} />
      </Canvas>
    </div>
  );
}
