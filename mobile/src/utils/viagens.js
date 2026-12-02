/** Proxima viagem = primeira que ainda nao embarcou (a lista ja vem ordenada por horario). */
export const proximaViagem = (bilhetes) => bilhetes?.find((b) => b.status !== 'EMBARCADO') || bilhetes?.[0] || null;
