/**
 * Destino seguro depois do login: só caminhos internos conhecidos.
 * Bloqueia "//site", "/\site", esquemas e caracteres de controle, que o navegador transformaria em outro domínio.
 */
const PERMITIDOS = ['/jogo', '/conta', '/redefinir-senha'];
export function destinoSeguro(bruto: string | null | undefined, padrao = '/jogo'): string {
  if (!bruto || bruto.length > 200) return padrao;
  if (!/^\/[A-Za-z0-9\-_/?=&.%]*$/.test(bruto) || bruto.startsWith('//') || bruto.includes('\\')) return padrao;
  return PERMITIDOS.some((p) => bruto === p || bruto.startsWith(`${p}/`) || bruto.startsWith(`${p}?`)) ? bruto : padrao;
}
