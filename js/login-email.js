// O login é por apelido e senha, mas o Firebase Auth pede um e-mail.
// Por isso o apelido vira um "e-mail" interno: "joao" → "joao@rpgapp.internal".
//
// O final ".internal" foi reservado pela ICANN (2024) para uso privado: ele
// nunca vai existir na internet. Ninguém registra esse domínio nem recebe
// e-mail nele, então o "esqueci a senha" do Firebase não chega a ninguém.
export const LOGIN_DOMAIN = 'rpgapp.internal';

// Domínio usado antes: "mesarpg.com" é um domínio público, que pode ter dono.
// As contas antigas são migradas por tools/firebase/migrar-dominio-login.mjs;
// enquanto isso, o login também procura a conta aqui.
export const LEGACY_LOGIN_DOMAIN = 'mesarpg.com';

export function nickToEmail(nick, domain = LOGIN_DOMAIN) {
  return `${String(nick).toLowerCase().trim()}@${domain}`;
}

// Erros em que vale tentar o domínio antigo: conta não achada ou senha que não
// confere (com a proteção contra enumeração, os dois chegam como
// "invalid-credential"). Limite de tentativas ou rede fora não entram.
const NOT_FOUND_CODES = new Set(['auth/user-not-found', 'auth/invalid-credential', 'auth/wrong-password']);
export const shouldTryLegacy = (error) => NOT_FOUND_CODES.has(error?.code);
