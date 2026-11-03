import type { Dispositivo } from './processo';
import type { Etapa } from './jogo';

export type TemaFederativo = 'saude' | 'emprego' | 'infraestrutura';
export interface AcordoFederativo { id: number; tema: TemaFederativo; mes: number; prazo: number; concluido?: number }
export interface EstadoFederativo { relacao: number; ultimaConversa?: number; acordos: AcordoFederativo[] }
export interface ProjetoPersistente {
  id: string; medida: string; protocolo: number; casa: 'camara' | 'senado'; turno: number;
  fase: 'comissao' | 'plenario' | 'encerrado'; prontoEm: number; pautado: boolean;
  substitutivo: boolean; revisado: boolean; retorno: boolean;
  acrescimos: Dispositivo[]; historico: (Etapa & { mes: number })[];
  origemMedida?:string;
  textos?:{mes:number;casa:'camara'|'senado';acao:string;antes:string;depois:string;idAnterior:string}[];
  consultasUF?: string[];
  desfecho?: 'aprovado' | 'rejeitado';
}
export interface Gestao {
  agenda: { mes: number; atividades: { tipo: string; descricao: string }[] };
  despachos: { mes: number; medida: string }[];
  estados: Record<string, EstadoFederativo>;
  projetos: ProjetoPersistente[];
}
