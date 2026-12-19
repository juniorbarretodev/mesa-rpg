import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nickToEmail, shouldTryLegacy, LOGIN_DOMAIN, LEGACY_LOGIN_DOMAIN } from '../js/login-email.js';
import { planMigration, OLD_DOMAIN, NEW_DOMAIN } from '../tools/firebase/migrar-dominio-login.mjs';

test('o apelido vira e-mail no domínio reservado .internal', () => {
  assert.equal(nickToEmail('  Joao '), 'joao@rpgapp.internal');
  assert.ok(LOGIN_DOMAIN.endsWith('.internal'));
  assert.equal(nickToEmail('Ana', LEGACY_LOGIN_DOMAIN), 'ana@mesarpg.com');
});

test('o script de migração usa os mesmos domínios do login', () => {
  assert.equal(NEW_DOMAIN, LOGIN_DOMAIN);
  assert.equal(OLD_DOMAIN, LEGACY_LOGIN_DOMAIN);
});

test('só tenta o domínio antigo quando a conta não foi achada', () => {
  assert.ok(shouldTryLegacy({ code: 'auth/invalid-credential' }));
  assert.ok(shouldTryLegacy({ code: 'auth/user-not-found' }));
  assert.ok(shouldTryLegacy({ code: 'auth/wrong-password' }));
  assert.ok(!shouldTryLegacy({ code: 'auth/too-many-requests' }));
  assert.ok(!shouldTryLegacy({ code: 'auth/network-request-failed' }));
  assert.ok(!shouldTryLegacy(null));
});

test('a migração troca só o domínio antigo e não sobrescreve ninguém', () => {
  const plan = planMigration([
    { uid: '1', email: 'joao@mesarpg.com' },
    { uid: '2', email: 'Ana@MesaRPG.com' },
    { uid: '3', email: 'bia@rpgapp.internal' },
    { uid: '4', email: 'bia@mesarpg.com' },
    { uid: '5', email: 'alguem@gmail.com' },
    { uid: '6' }
  ]);
  assert.deepEqual(plan.migrate, [
    { uid: '1', from: 'joao@mesarpg.com', to: 'joao@rpgapp.internal' },
    { uid: '2', from: 'ana@mesarpg.com', to: 'ana@rpgapp.internal' }
  ]);
  assert.deepEqual(plan.conflicts, [{ uid: '4', from: 'bia@mesarpg.com', to: 'bia@rpgapp.internal' }]);
  assert.equal(plan.alreadyNew, 1);
  assert.equal(plan.other, 2);
});
