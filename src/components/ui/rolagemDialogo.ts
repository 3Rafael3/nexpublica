/** Trava compartilhada para janelas sobrepostas, inclusive no Safari móvel. */
let travas=0;
let restaurar:(()=>void)|null=null;
export function travarFundoDoDialogo() {
  if(travas++===0) {
    const body=document.body,root=document.documentElement,y=window.scrollY;
    const antigo={position:body.style.position,top:body.style.top,width:body.style.width,overflow:body.style.overflow,paddingRight:body.style.paddingRight};
    const barra=window.innerWidth-root.clientWidth;
    body.style.position='fixed';body.style.top=`-${y}px`;body.style.width='100%';body.style.overflow='hidden';
    if(barra>0)body.style.paddingRight=`${barra}px`;
    root.dataset.dialogo='aberto';
    restaurar=()=>{Object.assign(body.style,antigo);delete root.dataset.dialogo;window.scrollTo({top:y,behavior:'instant' as ScrollBehavior});};
  }
  let ativa=true;
  return ()=>{if(!ativa)return;ativa=false;if(--travas===0){restaurar?.();restaurar=null;}};
}
