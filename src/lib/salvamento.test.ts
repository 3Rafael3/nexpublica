import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflitoSalvamento, FilaSalvamento } from './salvamento';

describe('salvamento do mandato', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('agrupa ações próximas, mantém as decisões e envia o estado mais recente', async () => {
    const enviar = vi.fn().mockResolvedValue(undefined), status = vi.fn();
    const fila = new FilaSalvamento<number, string>(enviar, status, () => 'lote-1');
    fila.agendar(1, ['ação 1']); fila.agendar(2, ['ação 2']);
    await vi.advanceTimersByTimeAsync(900);
    expect(enviar.mock.calls).toEqual([[2, ['ação 1', 'ação 2'], 'lote-1']]);
    expect(fila.temPendencias).toBe(false);
    expect(status).toHaveBeenLastCalledWith('salvo');
  });

  it('repete automaticamente o lote após uma resposta perdida, antes das novas ações', async () => {
    const enviar = vi.fn().mockRejectedValueOnce(new Error('sem resposta')).mockResolvedValue(undefined);
    let id = 0;
    const fila = new FilaSalvamento<number, string>(enviar, vi.fn(), () => `lote-${++id}`);
    fila.agendar(1, ['ação 1']);
    expect(await fila.salvarAgora()).toBe(false);
    fila.agendar(2, ['ação 2']);
    await vi.advanceTimersByTimeAsync(1000);
    expect(enviar.mock.calls).toEqual([
      [1, ['ação 1'], 'lote-1'], [1, ['ação 1'], 'lote-1'], [2, ['ação 2'], 'lote-2'],
    ]);
    expect(fila.temPendencias).toBe(false);
  });

  it('não envia em paralelo e só libera a saída quando todas as ações foram salvas', async () => {
    let liberar!: () => void;
    const enviar = vi.fn().mockImplementationOnce(() => new Promise<void>((ok) => { liberar = ok; })).mockResolvedValue(undefined);
    const fila = new FilaSalvamento<number, string>(enviar, vi.fn(), () => 'operação');
    fila.agendar(1, ['primeira']);
    const primeira = fila.salvarAgora();
    await Promise.resolve();
    fila.agendar(2, ['segunda']);
    const segunda = fila.salvarAgora();
    expect(primeira).toBe(segunda);
    expect(enviar).toHaveBeenCalledTimes(1);
    liberar();
    expect(await segunda).toBe(true);
    expect(enviar.mock.calls.map(([estado]) => estado)).toEqual([1, 2]);
  });

  it('aumenta o intervalo das tentativas e mantém os dados pendentes', async () => {
    const enviar = vi.fn().mockRejectedValue(new Error('sem conexão'));
    const fila = new FilaSalvamento(enviar, vi.fn(), () => 'operação');
    fila.agendar(1);
    await fila.salvarAgora();
    await vi.advanceTimersByTimeAsync(1000);
    expect(enviar).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1999);
    expect(enviar).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(enviar).toHaveBeenCalledTimes(3);
    expect(fila.temPendencias).toBe(true);
    fila.encerrar();
  });

  it('bloqueia uma aba desatualizada sem sobrescrever nem repetir indefinidamente', async () => {
    const enviar = vi.fn().mockRejectedValue(new ConflitoSalvamento()), status = vi.fn();
    const fila = new FilaSalvamento(enviar, status, () => 'operação');
    fila.agendar(1);
    expect(await fila.salvarAgora()).toBe(false);
    fila.agendar(2);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(await fila.salvarAgora()).toBe(false);
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(status).toHaveBeenLastCalledWith('conflito');
  });

  it('não grava novamente um estado já confirmado sem novas decisões', async () => {
    const enviar = vi.fn().mockResolvedValue(undefined);
    const fila = new FilaSalvamento(enviar, vi.fn(), () => 'operação');
    const estado = { mes: 1 };
    fila.agendar(estado); await fila.salvarAgora();
    fila.agendar(estado); await fila.salvarAgora();
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it('cancela tentativas pendentes ao encerrar a fila', async () => {
    const enviar = vi.fn().mockRejectedValue(new Error('sem conexão'));
    const fila = new FilaSalvamento(enviar, vi.fn(), () => 'operação');
    fila.agendar(1); await fila.salvarAgora();
    fila.encerrar();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(await fila.salvarAgora()).toBe(false);
  });
});
