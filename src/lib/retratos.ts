import { fotoReal, realPorNome, TEM_CARICATURA_3D } from '@/engine/reais';
import { ehFeminino, hashTexto } from '@/engine/pessoas';

export const RETRATOS_GENERICOS = {
  masculino: [1,2,3].map(n=>`/rostos/genericos/masculino-${n}.webp`),
  feminino: [1,2,3].map(n=>`/rostos/genericos/feminino-${n}.webp`),
};

/** O papel não muda o rosto; nome, gênero e escolha do jogador definem a identidade. */
export function resolverRetrato(semente:string,fem?:boolean,variacao=0) {
  const nome=(semente.includes(':')?semente.slice(semente.indexOf(':')+1):semente).trim()||'Presidente';
  const chave=nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
  const reais=realPorNome(nome);
  const grupo=RETRATOS_GENERICOS[(fem??ehFeminino(nome))?'feminino':'masculino'];
  const escolha=Number.isFinite(variacao)?Math.trunc(variacao):0;
  const indice=((hashTexto(chave)+escolha)%grupo.length+grupo.length)%grupo.length;
  const alternativo=grupo[indice];
  const real=reais&&TEM_CARICATURA_3D.has(reais.id)?reais:undefined;
  return {nome:real?.nome??nome,personagem:real?.id??null,src:real?fotoReal(real):alternativo,alternativo};
}
