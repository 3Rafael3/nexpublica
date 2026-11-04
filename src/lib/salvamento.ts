export type StatusSalvamento = 'salvo' | 'salvando' | 'erro' | 'conflito';

export class ConflitoSalvamento extends Error {
  constructor() { super('Este mandato foi alterado em outra aba ou aparelho.'); }
}

interface Lote<E, D> { estado: E; decisoes: D[]; operacao: string }

/** Uma gravação por vez. Uma resposta perdida repete o mesmo lote e o mesmo identificador. */
export class FilaSalvamento<E, D> {
  private pendente: { estado: E; decisoes: D[] } | null = null;
  private lote: Lote<E, D> | null = null;
  private ultimoEstado: E | undefined;
  private enviando: Promise<boolean> | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private falhas = 0;
  private bloqueada = false;
  private encerrada = false;

  constructor(
    private enviar: (estado: E, decisoes: D[], operacao: string) => Promise<void>,
    private status: (s: StatusSalvamento) => void,
    private criarOperacao = () => crypto.randomUUID() as string,
  ) {}

  get temPendencias() { return !!(this.pendente || this.lote); }

  agendar(estado: E, decisoes: D[] = []) {
    if (this.encerrada) return;
    if (!decisoes.length && estado === (this.pendente?.estado ?? this.lote?.estado ?? this.ultimoEstado)) return;
    this.pendente = { estado, decisoes: [...(this.pendente?.decisoes ?? []), ...decisoes] };
    if (!this.bloqueada) {
      this.status(this.falhas ? 'erro' : 'salvando');
      this.programar(this.falhas ? Math.min(30_000, 1000 * 2 ** (this.falhas - 1)) : 900);
    }
  }

  private programar(ms: number) {
    clearTimeout(this.timer);
    if (!this.encerrada) this.timer = setTimeout(() => { void this.salvarAgora(); }, ms);
  }

  salvarAgora(): Promise<boolean> {
    clearTimeout(this.timer);
    if (this.encerrada || this.bloqueada) return Promise.resolve(false);
    if (this.enviando) return this.enviando;
    // O início em microtarefa também captura falhas síncronas do adaptador.
    this.enviando = Promise.resolve().then(() => this.drenar()).finally(() => { this.enviando = null; });
    return this.enviando;
  }

  private async drenar(): Promise<boolean> {
    while (!this.encerrada && (this.lote || this.pendente)) {
      if (!this.lote) {
        this.lote = { ...this.pendente!, operacao: this.criarOperacao() };
        this.pendente = null;
      }
      const lote = this.lote;
      this.status('salvando');
      try {
        await this.enviar(lote.estado, lote.decisoes, lote.operacao);
        this.ultimoEstado = lote.estado;
        this.lote = null;
        this.falhas = 0;
      } catch (e) {
        if (this.encerrada) return false;
        this.bloqueada = e instanceof ConflitoSalvamento;
        this.status(this.bloqueada ? 'conflito' : 'erro');
        if (!this.bloqueada) this.programar(Math.min(30_000, 1000 * 2 ** Math.min(this.falhas++, 5)));
        return false;
      }
    }
    clearTimeout(this.timer);
    if (this.encerrada) return false;
    this.status('salvo');
    return true;
  }

  encerrar() {
    this.encerrada = true;
    clearTimeout(this.timer);
  }
}
