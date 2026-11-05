import {notFound,redirect} from 'next/navigation';
import {paginaCentral} from '@/engine/experiencias';
/** Compatibilidade com os links do pacote, usando o mesmo mandato e a mesma autenticação. */
export default function Experiencia({params}:{params:{experiencia:string[]}}){
 const pagina=params.experiencia.join('/')==='social/fantasma'?'fantasma':params.experiencia.length===1?params.experiencia[0]:null;
 if(!paginaCentral(pagina))notFound();redirect(`/jogo?secao=${pagina}`);
}
