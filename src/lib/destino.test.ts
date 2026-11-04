import { describe, expect, it } from 'vitest';
import { destinoSeguro } from './destino';

describe('destino seguro depois do login', () => {
  it('aceita caminhos internos conhecidos', () => {
    expect(destinoSeguro('/jogo')).toBe('/jogo');
    expect(destinoSeguro('/conta?aba=historico')).toBe('/conta?aba=historico');
    expect(destinoSeguro('/redefinir-senha')).toBe('/redefinir-senha');
  });
  it('recusa redirecionamento para outro domínio', () => {
    for (const x of ['//mal.com', '/\\mal.com', 'https://mal.com', '/\t/mal.com', 'javascript:alert(1)', '/%2F%2Fmal.com/../jogo', '/admin', '/redefinir-senha.evil.com']) expect(destinoSeguro(x)).toBe('/jogo');
  });
});
