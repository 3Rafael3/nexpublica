'use client';
/** A assinatura acompanha um ato já registrado. Não altera o motor nem dispara outra ação. */
export function AssinaturaAto({nome}:{nome:string}){
 return <div className="assinatura-ato-3d" role="img" aria-label={`Assinatura ilustrativa de ${nome}; ato já registrado`}><div className="assinatura-papel"><span>Presidência da República</span><svg viewBox="0 0 300 60" fill="none" aria-hidden="true"><path d="M12 40C40 10 20 8 22 38s29-30 36-22-14 31 1 20S80 9 86 22s-5 20 9 10 8-15 20-8 5 17 15 8 7-20 14-10 4 17 15 7 16-11 21-4 5 13 17 5 18-6 25-2 13 4 20 0M38 52l235-13"/></svg><b>{nome}</b><small>Registro ilustrativo · simulação</small></div><i className="assinatura-caneta" aria-hidden="true"/></div>;
}
