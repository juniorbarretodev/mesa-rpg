// Publica as regras do Firestore e do Realtime Database num comando só:
//   npm run deploy:regras
// Lê o projeto do .env (VITE_FIREBASE_PROJECT_ID). Na primeira vez abre o
// navegador para o login do Google; depois disso, só publica.
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = join(root, '.env');

function projectFromEnv() {
  if (process.env.VITE_FIREBASE_PROJECT_ID) return process.env.VITE_FIREBASE_PROJECT_ID;
  if (!existsSync(envFile)) return null;
  const line = readFileSync(envFile, 'utf8').split(/\r?\n/)
    .find(l => /^\s*VITE_FIREBASE_PROJECT_ID\s*=/.test(l));
  return line ? line.split('=').slice(1).join('=').trim().replace(/^["']|["']$/g, '') : null;
}

const project = projectFromEnv();
if (!project || project === 'your_project_id') {
  console.error('Não achei VITE_FIREBASE_PROJECT_ID no .env. Preencha o .env (veja .env.example) e rode de novo.');
  process.exit(1);
}

const firebase = (args) => spawnSync('npx', ['-y', 'firebase-tools@15', ...args], {
  cwd: join(root, 'firebase'), stdio: 'inherit', shell: process.platform === 'win32'
});

// Login: se já estiver logado, o Firebase só confirma e segue
if (process.stdin.isTTY) {
  const login = firebase(['login']);
  if (login.status !== 0) process.exit(login.status ?? 1);
}

console.log(`\nPublicando as regras no projeto "${project}"...\n`);
const deploy = firebase(['deploy', '--only', 'firestore:rules,database', '--project', project]);
process.exit(deploy.status ?? 1);
