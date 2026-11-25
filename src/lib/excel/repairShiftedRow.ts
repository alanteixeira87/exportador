// Alguns tickets são colados na base com duas colunas a mais (uma antes e outra logo depois de
// "Sistema Operacional"), o que empurra todo o resto da linha. A linha só é corrigida quando a
// "Data de solicitação" não é uma data e a célula duas posições à direita é.
const isDate = (value: unknown) => value instanceof Date || /^\d{2}-\d{2}-\d{4}/.test(String(value ?? ""));

// headers: cabeçalhos normalizados; cells: valores da linha, nas mesmas posições (a partir de 0)
export function repairShiftedRow<T>(headers: string[], cells: T[]): { cells: T[]; repaired: boolean } {
  const system = headers.indexOf("sistemaoperacional");
  const requested = headers.indexOf("datadesolicitacao");
  const shifted =
    system >= 0 && requested > system + 2 && Boolean(cells[requested]) && !isDate(cells[requested]) && isDate(cells[requested + 2]);

  if (!shifted) return { cells, repaired: false };

  const fixed = [...cells];
  fixed.splice(system + 2, 1);
  fixed.splice(system, 1);
  return { cells: fixed, repaired: true };
}
