// Migra as contas do login de "apelido@mesarpg.com" para "apelido@rpgapp.internal".
//
// A conta continua a mesma (mesmo uid): personagens, perfil e salas ficam
// intactos, e cada jogador entra com o mesmo apelido e a mesma senha.
// Só muda o "e-mail" interno, que ninguém vê.
//
// Uso (Node 18+, com firebase-admin instalado na mesma pasta):
//   node migrar-dominio-login.mjs --projeto SEU_PROJETO            → só mostra o que faria
//   node migrar-dominio-login.mjs --projeto SEU_PROJETO --aplicar  → migra de verdade
//
// Pode rodar quantas vezes quiser: quem já foi migrado é ignorado.
// Credenciais: as do Google da máquina (no Cloud Shell, as da sua conta).
// Com FIREBASE_AUTH_EMULATOR_HOST definido, roda no emulador.

export const OLD_DOMAIN = 'mesarpg.com';
export const NEW_DOMAIN = 'rpgapp.internal';

const domainOf = (email) => String(email || '').toLowerCase().split('@')[1] || '';

// Decide o que fazer com cada conta, sem tocar no Firebase (testado em tests/).
export function planMigration(users) {
  const taken = new Set(users.map(u => String(u.email || '').toLowerCase()).filter(Boolean));
  const plan = { migrate: [], conflicts: [], alreadyNew: 0, other: 0 };
  for (const u of users) {
    const email = String(u.email || '').toLowerCase();
    const domain = domainOf(email);
    if (domain === NEW_DOMAIN) { plan.alreadyNew++; continue; }
    if (domain !== OLD_DOMAIN) { plan.other++; continue; }
    const target = `${email.split('@')[0]}@${NEW_DOMAIN}`;
    if (taken.has(target)) plan.conflicts.push({ uid: u.uid, from: email, to: target });
    else plan.migrate.push({ uid: u.uid, from: email, to: target });
  }
  return plan;
}

async function listAllUsers(auth) {
  const users = [];
  let pageToken;
  do {
    const page = await auth.listUsers(1000, pageToken);
    users.push(...page.users.map(u => ({ uid: u.uid, email: u.email })));
    pageToken = page.pageToken;
  } while (pageToken);
  return users;
}

async function main(argv) {
  const at = argv.indexOf('--projeto');
  const projectId = (at >= 0 ? argv[at + 1] : null) || process.env.GOOGLE_CLOUD_PROJECT;
  const apply = argv.includes('--aplicar');
  if (!projectId) {
    console.error('Diga o projeto: node migrar-dominio-login.mjs --projeto SEU_PROJETO [--aplicar]');
    process.exit(1);
  }

  const { initializeApp, applicationDefault } = await import('firebase-admin/app');
  const { getAuth } = await import('firebase-admin/auth');
  const app = process.env.FIREBASE_AUTH_EMULATOR_HOST
    ? initializeApp({ projectId })
    : initializeApp({ projectId, credential: applicationDefault() });
  const auth = getAuth(app);

  const users = await listAllUsers(auth);
  const plan = planMigration(users);
  console.log(`Projeto: ${projectId}${process.env.FIREBASE_AUTH_EMULATOR_HOST ? ' (emulador)' : ''}`);
  console.log(`Contas no total: ${users.length}`);
  console.log(`Já no domínio novo: ${plan.alreadyNew}`);
  console.log(`Em outros domínios (não mexo): ${plan.other}`);
  console.log(`Para migrar: ${plan.migrate.length}`);
  for (const c of plan.conflicts) {
    console.log(`  Conflito, não migrei: ${c.from} (já existe ${c.to})`);
  }

  if (!apply) {
    plan.migrate.forEach(m => console.log(`  ${m.from} → ${m.to}`));
    console.log('\nNada foi alterado. Para migrar de verdade, rode de novo com --aplicar.');
    return;
  }

  let ok = 0;
  for (const m of plan.migrate) {
    try {
      await auth.updateUser(m.uid, { email: m.to });
      ok++;
      console.log(`  ok: ${m.from} → ${m.to}`);
    } catch (err) {
      console.log(`  erro em ${m.from}: ${err.code || err.message}`);
    }
  }
  console.log(`\nMigradas: ${ok} de ${plan.migrate.length}.${plan.conflicts.length ? ` Conflitos: ${plan.conflicts.length}.` : ''}`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  main(process.argv.slice(2)).catch(err => {
    console.error('Falhou:', err.code || '', err.message);
    process.exit(1);
  });
}
