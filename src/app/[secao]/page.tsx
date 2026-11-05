import {notFound,redirect} from 'next/navigation';
import {paginaCentral} from '@/engine/experiencias';
/** URLs mencionadas no prompt apontam para o jogo existente, sem outro store paralelo. */
export default function Atalho({params}:{params:{secao:string}}){
 if(params.secao==='dashboard')redirect('/jogo');
 if(!paginaCentral(params.secao))notFound();redirect(`/jogo?secao=${params.secao}`);
}
