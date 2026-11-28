'use client';
import { useEffect, useRef, useState } from 'react';
import { criaClienteNavegador, supabaseConfigurado } from '@/lib/supabase/client';
import { GoogleG, Simbolo, TemaToggle } from '@/components/ui/basicos';
import { destinoSeguro } from '@/lib/destino';

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '');
const TURNSTILE = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** Na prévia publicada não há servidor de contas: os campos ficam desligados e nada é enviado. */
export interface Previa { jogo: string; inicio: string; entrar: string; cadastro: string }

function Captcha({ onToken }: { onToken: (t: string | null) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!TURNSTILE || !ref.current) return;
    const w = window as unknown as { turnstile?: { render: (el: HTMLElement, o: object) => string } };
    const montar = () => w.turnstile?.render(ref.current!, { sitekey: TURNSTILE, callback: onToken, 'expired-callback': () => onToken(null), theme: 'auto', language: 'pt-br' });
    if (w.turnstile) { montar(); return; }
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true; s.onload = montar;
    document.head.appendChild(s);
  }, [onToken]);
  if (!TURNSTILE) return null;
  return <div ref={ref} />;
}

const BENEFICIOS = ['Economia calibrada com dados oficiais do IBGE e do Banco Central', '513 deputados e 81 senadores votando um a um', 'Mandatos salvos na nuvem, em qualquer aparelho'];

function Moldura({ titulo, sub, children, rodape, previa }: { titulo: string; sub?: string; children: React.ReactNode; rodape?: React.ReactNode; previa?: Previa }) {
  const inicio = previa?.inicio ?? '/';
  return (
    <main className="br auth2">
      <aside className="auth2-marca">
        <a className="logo" href={inicio} style={{ color: '#fff' }}><Simbolo /><span>Nex<span className="lg-pub">pública</span></span></a>
        <div className="stack" style={{ gap: 18 }}>
          <h2>O Brasil está em suas mãos.</h2>
          <div className="stack lista-marca" style={{ gap: 10 }}>
            {BENEFICIOS.map((b) => <div key={b} className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start', gap: 10, fontSize: 15 }}><span style={{ width: 10, height: 10, marginTop: 7, flex: 'none', background: 'var(--ouro)', transform: 'rotate(45deg)' }} />{b}</div>)}
          </div>
        </div>
        <span className="lista-marca" style={{ fontSize: 13, opacity: 0.8 }}>Simulador da Presidência · 2027–2030</span>
        <div className="globo" aria-hidden="true" />
      </aside>
      <section className="auth2-form">
        <div className="auth2-box">
          <div className="between"><a href={inicio} className="muted" style={{ fontSize: 13, textDecoration: 'none' }}>← Voltar ao site</a><TemaToggle /></div>
          <div><h1>{titulo}</h1>{sub && <p className="muted" style={{ marginTop: 6, fontSize: 14.5 }}>{sub}</p>}</div>
          {previa && (
            <div className="aviso-previa">
              Esta é a prévia do site: as contas só funcionam na versão publicada. Para conhecer o jogo agora, jogue sem conta, salvando neste navegador.
              <a className="btn gold wide" style={{ marginTop: 10 }} href={previa.jogo}>Jogar a prévia sem conta</a>
            </div>
          )}
          {!previa && !supabaseConfigurado && <p className="erro">O login ainda não foi configurado neste servidor. Veja o passo 2 do README.</p>}
          {children}
          {rodape && <div className="muted" style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', fontSize: 13.5 }}>{rodape}</div>}
        </div>
      </section>
    </main>
  );
}

const traduz = (m: string) => {
  if (/invalid login/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/email not confirmed/i.test(m)) return 'Confirme seu e-mail antes de entrar. Procure a mensagem na sua caixa de entrada.';
  if (/already registered|already been registered/i.test(m)) return 'Já existe uma conta com esse e-mail. Use "Entrar".';
  if (/captcha/i.test(m)) return 'Confirme que você não é um robô e tente de novo.';
  if (/rate limit|too many/i.test(m)) return 'Muitas tentativas seguidas. Espere alguns minutos.';
  if (/provider is not enabled|unsupported provider/i.test(m)) return 'O login com Google ainda não foi ativado neste servidor.';
  if (/password/i.test(m) && /6|8|short|weak/i.test(m)) return 'Escolha uma senha mais forte, com pelo menos 8 caracteres.';
  return 'Não foi possível concluir agora. Tente de novo em instantes.';
};
const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
function forcaSenha(s: string) {
  let p = 0;
  if (s.length >= 8) p++;
  if (s.length >= 12) p++;
  if (/[A-Z]/.test(s) && /[a-z]/.test(s)) p++;
  if (/\d/.test(s) && /[^A-Za-z0-9]/.test(s)) p++;
  return p;
}
const NOME_FORCA = ['Muito fraca', 'Fraca', 'Razoável', 'Boa', 'Forte'];
const COR_FORCA = ['#D8372C', '#D8372C', '#E0A100', 'var(--br-verde)', 'var(--br-verde)'];

function BotaoGoogle({ destino, desligado, onErro }: { destino: string; desligado?: boolean; onErro: (m: string) => void }) {
  const [indo, setIndo] = useState(false);
  const entrar = async () => {
    setIndo(true);
    const { error } = await criaClienteNavegador().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${SITE()}/auth/callback?next=${encodeURIComponent(destino)}`, queryParams: { prompt: 'select_account' } },
    });
    if (error) { setIndo(false); onErro(traduz(error.message)); }
  };
  return <button type="button" className="btn-google" onClick={entrar} disabled={desligado || indo || !supabaseConfigurado}><GoogleG />{indo ? 'Abrindo o Google…' : 'Continuar com Google'}</button>;
}

export function FormCadastro({ previa }: { previa?: Previa }) {
  const [nome, setNome] = useState(''); const [email, setEmail] = useState(''); const [senha, setSenha] = useState(''); const [senha2, setSenha2] = useState('');
  const [aceite, setAceite] = useState(false);
  const [erro, setErro] = useState(''); const [enviando, setEnviando] = useState(false); const [enviado, setEnviado] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const fz = forcaSenha(senha);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setErro('');
    if (previa) return;
    if (nome.trim().length < 2) return setErro('Digite seu nome.');
    if (!emailValido(email)) return setErro('Digite um e-mail válido.');
    if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.');
    if (senha !== senha2) return setErro('As senhas não conferem.');
    if (!aceite) return setErro('Aceite os termos de uso para continuar.');
    if (TURNSTILE && !captcha) return setErro('Confirme que você não é um robô.');
    setEnviando(true);
    const { error } = await criaClienteNavegador().auth.signUp({
      email: email.trim(), password: senha,
      options: { data: { nome: nome.trim() }, emailRedirectTo: `${SITE()}/auth/callback?next=/jogo`, captchaToken: captcha ?? undefined },
    });
    setEnviando(false);
    if (error) return setErro(traduz(error.message));
    setEnviado(true);
  };
  const entrarHref = previa?.entrar ?? '/entrar';
  if (enviado) return (
    <Moldura titulo="Confira seu e-mail" sub={`Enviamos um link de confirmação para ${email.trim()}.`}>
      <p style={{ fontSize: 15 }}>Abra a mensagem e toque em <b>Confirmar conta</b>. Depois disso você entra direto no Palácio.</p>
      <p className="muted" style={{ fontSize: 13 }}>Não chegou em alguns minutos? Veja a caixa de spam ou promoções.</p>
      <a className="btn ghost wide" href={entrarHref}>Já confirmei, quero entrar</a>
    </Moldura>
  );
  return (
    <Moldura previa={previa} titulo="Crie sua conta" sub="É de graça. Seus mandatos ficam salvos na nuvem." rodape={<span>Já tem conta? <a href={entrarHref}>Entrar</a></span>}>
      <BotaoGoogle destino="/jogo" desligado={!!previa} onErro={setErro} />
      <div className="ou">ou com e-mail</div>
      <form onSubmit={enviar} className="stack" noValidate>
        <fieldset disabled={!!previa} style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="campo-f"><label htmlFor="c-nome">Seu nome</label><input id="c-nome" type="text" autoComplete="name" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} /></div>
          <div className="campo-f"><label htmlFor="c-email">E-mail</label><input id="c-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="campo-f"><label htmlFor="c-senha">Senha</label><input id="c-senha" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
            <div className="forca" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} style={i < fz ? { background: COR_FORCA[fz] } : undefined} />)}</div>
            <span className="muted" style={{ fontSize: 12.5 }}>{senha ? `${NOME_FORCA[fz]}. ` : ''}Pelo menos 8 caracteres; misture letras, números e símbolos.</span></div>
          <div className="campo-f"><label htmlFor="c-senha2">Repita a senha</label><input id="c-senha2" type="password" autoComplete="new-password" value={senha2} onChange={(e) => setSenha2(e.target.value)} /></div>
          <label className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start', gap: 10, fontSize: 13.5 }}><input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} style={{ marginTop: 3, accentColor: 'var(--br-verde)' }} />Li e aceito os termos de uso e a política de privacidade.</label>
          <Captcha onToken={setCaptcha} />
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button className="btn gold wide" disabled={enviando || (!previa && !supabaseConfigurado)}>{enviando ? 'Criando conta…' : 'Criar conta'}</button>
        </fieldset>
      </form>
    </Moldura>
  );
}

export function FormEntrar({ destino, aviso, previa }: { destino?: string; aviso?: string; previa?: Previa }) {
  const [email, setEmail] = useState(''); const [senha, setSenha] = useState(''); const [ver, setVer] = useState(false);
  const [erro, setErro] = useState(''); const [enviando, setEnviando] = useState(false); const [captcha, setCaptcha] = useState<string | null>(null);
  const alvo = destinoSeguro(destino);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setErro('');
    if (previa) return;
    if (!emailValido(email)) return setErro('Digite um e-mail válido.');
    if (!senha) return setErro('Digite sua senha.');
    if (TURNSTILE && !captcha) return setErro('Confirme que você não é um robô.');
    setEnviando(true);
    const { error } = await criaClienteNavegador().auth.signInWithPassword({ email: email.trim(), password: senha, options: { captchaToken: captcha ?? undefined } });
    if (error) { setEnviando(false); return setErro(traduz(error.message)); }
    window.location.assign(alvo);
  };
  return (
    <Moldura previa={previa} titulo="Bem-vindo de volta" sub="Entre para continuar seu mandato." rodape={<><span>Não tem conta? <a href={previa?.cadastro ?? '/cadastro'}>Criar conta</a></span><a href={previa ? '#' : '/recuperar'}>Esqueci a senha</a></>}>
      {aviso && <p className="ok-msg">{aviso}</p>}
      <BotaoGoogle destino={alvo} desligado={!!previa} onErro={setErro} />
      <div className="ou">ou com e-mail</div>
      <form onSubmit={enviar} className="stack" noValidate>
        <fieldset disabled={!!previa} style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="campo-f"><label htmlFor="e-email">E-mail</label><input id="e-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="campo-f"><label htmlFor="e-senha">Senha</label>
            <div style={{ position: 'relative' }}>
              <input id="e-senha" type={ver ? 'text' : 'password'} autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} style={{ paddingRight: 70 }} />
              <button type="button" onClick={() => setVer((v) => !v)} className="muted" style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 13, fontWeight: 600 }}>{ver ? 'Ocultar' : 'Mostrar'}</button>
            </div></div>
          <Captcha onToken={setCaptcha} />
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button className="btn gold wide" disabled={enviando || (!previa && !supabaseConfigurado)}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        </fieldset>
      </form>
    </Moldura>
  );
}

export function FormRecuperar() {
  const [email, setEmail] = useState(''); const [erro, setErro] = useState(''); const [enviando, setEnviando] = useState(false); const [ok, setOk] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setErro('');
    if (!emailValido(email)) return setErro('Digite um e-mail válido.');
    setEnviando(true);
    const { error } = await criaClienteNavegador().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${SITE()}/auth/callback?next=/redefinir-senha`, captchaToken: captcha ?? undefined });
    setEnviando(false);
    if (error) return setErro(traduz(error.message));
    setOk(true);
  };
  return (
    <Moldura titulo="Recuperar acesso" sub="Enviamos um link para você criar uma senha nova." rodape={<a href="/entrar">Voltar para Entrar</a>}>
      {ok ? <p className="ok-msg">Se existir uma conta com esse e-mail, o link chega em alguns minutos. Ele vale por uma hora.</p> : (
        <form onSubmit={enviar} className="stack" noValidate>
          <div className="campo-f"><label htmlFor="r-email">E-mail da conta</label><input id="r-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <p className="muted" style={{ fontSize: 13 }}>Entrou com o Google? Não é preciso senha: use o botão do Google na tela de entrada.</p>
          <Captcha onToken={setCaptcha} />
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button className="btn gold wide" disabled={enviando || !supabaseConfigurado}>{enviando ? 'Enviando…' : 'Enviar link'}</button>
        </form>
      )}
    </Moldura>
  );
}

export function FormNovaSenha() {
  const [senha, setSenha] = useState(''); const [senha2, setSenha2] = useState(''); const [erro, setErro] = useState(''); const [enviando, setEnviando] = useState(false);
  const fz = forcaSenha(senha);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setErro('');
    if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.');
    if (senha !== senha2) return setErro('As senhas não conferem.');
    setEnviando(true);
    const sb = criaClienteNavegador();
    const { error } = await sb.auth.updateUser({ password: senha });
    if (error) { setEnviando(false); return setErro(/session/i.test(error.message) ? 'O link expirou. Peça um novo em "Esqueci a senha".' : traduz(error.message)); }
    await sb.auth.signOut({ scope: 'others' });
    window.location.assign('/jogo');
  };
  return (
    <Moldura titulo="Crie uma senha nova" sub="Depois disso, as outras sessões abertas da sua conta são encerradas.">
      <form onSubmit={enviar} className="stack" noValidate>
        <div className="campo-f"><label htmlFor="n-senha">Senha nova</label><input id="n-senha" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
          <div className="forca" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} style={i < fz ? { background: COR_FORCA[fz] } : undefined} />)}</div></div>
        <div className="campo-f"><label htmlFor="n-senha2">Repita a senha</label><input id="n-senha2" type="password" autoComplete="new-password" value={senha2} onChange={(e) => setSenha2(e.target.value)} /></div>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="btn gold wide" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar senha'}</button>
      </form>
    </Moldura>
  );
}
