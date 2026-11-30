/**
 * Limite de tentativas de login (Etapa 8) — proteção contra força bruta.
 *
 * Conta as senhas erradas por e-mail. Depois de `maxAttempts` erros seguidos,
 * aquele e-mail fica bloqueado por `blockMinutes`; o servidor responde 429
 * ("muitas tentativas") mesmo que a senha esteja certa. Entrar com sucesso
 * zera a contagem.
 *
 * Fica só na memória: reiniciar o servidor zera os bloqueios (suficiente
 * para um servidor único como o do Sleeve).
 */
function createLoginLimiter({ maxAttempts, blockMinutes }, now = () => Date.now()) {
  const failures = new Map(); // e-mail → { count, blockedUntil }
  const blockMs = blockMinutes * 60 * 1000;

  return {
    /** Quantos segundos faltam para desbloquear (0 = liberado). */
    secondsBlocked(key) {
      const entry = failures.get(key);
      if (!entry || !entry.blockedUntil) return 0;
      const left = entry.blockedUntil - now();
      if (left <= 0) {
        failures.delete(key);
        return 0;
      }
      return Math.ceil(left / 1000);
    },

    registerFailure(key) {
      const entry = failures.get(key) || { count: 0, blockedUntil: 0 };
      entry.count += 1;
      if (entry.count >= maxAttempts) entry.blockedUntil = now() + blockMs;
      failures.set(key, entry);
    },

    registerSuccess(key) {
      failures.delete(key);
    },
  };
}

module.exports = { createLoginLimiter };
