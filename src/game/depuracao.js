// Âncora: modo de desenvolvimento — window.__ghost só existe quando ligado de propósito
// Liga com ?dev=1 na URL (e fica lembrado) ou localStorage 'gp-dev' = '1'; ?dev=0 desliga.
export const CHAVE_DEV = 'gp-dev';

export function devAtivo(busca = '', armazenamento = null) {
  const p = new URLSearchParams(busca).get('dev');
  try {
    if (p === '1') { armazenamento?.setItem(CHAVE_DEV, '1'); return true; }
    if (p === '0') { armazenamento?.removeItem(CHAVE_DEV); return false; }
    return armazenamento?.getItem(CHAVE_DEV) === '1';
  } catch { return p === '1'; }
}
