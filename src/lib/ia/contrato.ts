import { DESPESAS, RECEITAS } from '@/engine/economia';
import { PASTAS } from '@/engine/dados';
import { SIGLAS_UF } from '@/engine/eleicao';

const str = {type: 'string'};
const arr = (items: unknown) => ({type: 'array', items});
const en = (values: readonly string[]) => ({type: 'string', enum: values});
const object = (properties: Record<string, unknown>) => ({type: 'object', properties, required: Object.keys(properties), additionalProperties: false});
/** Schema fechado da Responses API; validação independente também ocorre depois da geração. */
export const SCHEMA_GABINETE = object({
  titulo: str, resumo: str, viabilidade: en(['viavel', 'parcial', 'inviavel', 'esclarecer']), justificativa: str,
  premissas: arr(str), riscos: arr(str), perguntas: arr(str),
  componentes: arr(object({
    titulo: str, instrumento: en(['Decreto', 'MP', 'PL', 'PLP', 'PEC']), justificativaRito: str,
    natureza: en(['administrativa', 'politica_publica', 'tributaria', 'constitucional']),
    exigeComplementar: {type: 'boolean'}, urgente: {type: 'boolean'},
    gastos: arr(object({rubrica: en(DESPESAS), delta: {type: 'number'}})),
    tributos: arr(object({rubrica: en(RECEITAS), delta: {type: 'number'}})),
    uf: {type: ['string', 'null'], enum: [...SIGLAS_UF, null]}, revoga: {type: ['string', 'null']},
    etapas: arr(str), efeitosNaoModelados: arr(str),
  })),
  pareceres: arr(object({pasta: en([...PASTAS.map(p => p.id), 'agu']), posicao: en(['favoravel', 'ressalvas', 'contrario']), analise: str, condicao: str})),
});
