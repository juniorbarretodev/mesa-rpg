import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// O Realtime Database recusa ".", "#", "$", "[" e "]" em nomes de campo.
// Um update como { [`rolls/${id}.roll`]: 12 } falha e a ação some sem aviso
// (foi o que quebrou a rolagem de iniciativa do jogador).
test('nenhum caminho de update/set do Realtime Database usa ponto', () => {
  const files = [
    ...readdirSync('js').filter(f => f.endsWith('.js')).map(f => `js/${f}`),
    ...readdirSync('.').filter(f => f.endsWith('.html'))
  ];
  const bad = [];
  for (const file of files) {
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      if (/\[`[^`]*\}\.[A-Za-z_]+`\]\s*:/.test(line)) bad.push(`${file}:${i + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(bad, []);
});
