'use client';
import { useState } from 'react';
import { resolverRetrato } from '@/lib/retratos';

type PropsRosto = { semente: string; fem?: boolean; cor?: string; humor?: number; tamanho?: number; variacao?: number; titulo?: string; fundo?: boolean };

/** Toda identidade usa um retrato 3D publicado, inclusive personagens personalizados. */
export function Caricatura({semente,fem,variacao=0,tamanho=56,humor=0,cor='#F2C14E',titulo}:PropsRosto) {
  const retrato=resolverRetrato(semente,fem,variacao);
  const [falhou,setFalhou]=useState<string|null>(null);
  const src=falhou===retrato.src?retrato.alternativo:retrato.src;
  const anel=humor>0.25?'var(--verde)':humor< -0.25?'var(--red)':'var(--ouro)';
  return <span className="rosto-real" style={{width:tamanho,height:tamanho,['--anel' as string]:anel,['--partido' as string]:cor}} title={titulo??retrato.nome}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={src} alt={titulo??`Caricatura 3D de ${retrato.nome}`} width={tamanho} height={tamanho} loading="lazy" decoding="async" onError={src!==retrato.alternativo?()=>setFalhou(retrato.src):undefined}/>
  </span>;
}
