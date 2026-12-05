#!/usr/bin/env python3
"""Importa mapas prontos novos para a Mesa RPG.

Uso (na pasta do projeto):
    python tools/maps/importar_mapas.py              # lê a pasta novos-mapas/
    python tools/maps/importar_mapas.py pasta/       # ou outra pasta

Para cada imagem (png, jpg, jpeg ou webp) da pasta:
  1. corta no meio para ficar quadrada e reduz para 640x640 (grade de 20x20 casas);
  2. salva em public/img/maps/<id>.png;
  3. adiciona o mapa à lista de mapas prontos (js/assets.js), já com a música.

O nome do arquivo escolhe o mapa: cemiterio.png, porto.jpg, templo.webp...
Veja os nomes em docs/arte/MAPAS_NOVOS.md. Rodar de novo só atualiza a imagem.
Precisa do Pillow: pip install pillow
"""
import re
import sys
import unicodedata
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit('Falta o Pillow. Instale com: pip install pillow')

SIZE = 640
EXTS = {'.png', '.jpg', '.jpeg', '.webp'}

# id do arquivo -> (nome no livro do mestre, música de js/music-tracks.js)
CATALOGO = {
    'cemiterio':   ('Cemitério ao luar', 'cemiterio'),
    'porto':       ('Porto e cais', 'porto'),
    'templo':      ('Templo', 'templo'),
    'castelo':     ('Salão do trono', 'castelo'),
    'pantano':     ('Pântano', 'pantano'),
    'acampamento': ('Acampamento', 'acampamento'),
}

MARCADOR = '  // [mapas-novos]'


def slug(texto):
    texto = unicodedata.normalize('NFD', texto.lower())
    texto = ''.join(c for c in texto if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', texto).strip('-')[:30] or 'mapa'


def preparar(origem, destino):
    img = Image.open(origem).convert('RGB')
    w, h = img.size
    lado = min(w, h)
    img = img.crop(((w - lado) // 2, (h - lado) // 2, (w - lado) // 2 + lado, (h - lado) // 2 + lado))
    if lado != SIZE:
        img = img.resize((SIZE, SIZE), Image.LANCZOS)
    img.save(destino, optimize=True)
    return w, h


def registrar(assets, mapa_id, nome, musica):
    texto = assets.read_text(encoding='utf-8')
    src = f'`${{IMG}}/maps/{mapa_id}.png`'
    if src in texto:
        return False
    if MARCADOR not in texto:
        sys.exit(f'Não achei a marca "{MARCADOR.strip()}" em {assets}.')
    antes, depois = texto.split(MARCADOR, 1)
    antes = antes.rstrip()
    if not antes.endswith(',') and not antes.endswith('['):
        antes += ','
    musica_js = f", music: '{musica}'" if musica else ''
    nome_js = nome.replace("'", "\\'")
    linha = f"\n  {{ id: '{mapa_id}', label: '{nome_js}', src: {src}{musica_js} }}\n"
    assets.write_text(antes + linha + MARCADOR + depois, encoding='utf-8')
    return True


def main():
    raiz = Path(__file__).resolve().parents[2]
    pasta = Path(sys.argv[1]) if len(sys.argv) > 1 else raiz / 'novos-mapas'
    if not pasta.is_dir():
        sys.exit(f'Crie a pasta {pasta} e coloque as imagens dentro (ex.: cemiterio.png).')
    arquivos = sorted(p for p in pasta.iterdir() if p.suffix.lower() in EXTS)
    if not arquivos:
        sys.exit(f'Nenhuma imagem em {pasta}.')

    saida = raiz / 'public' / 'img' / 'maps'
    assets = raiz / 'js' / 'assets.js'
    for arq in arquivos:
        mapa_id = slug(arq.stem)
        nome, musica = CATALOGO.get(mapa_id, (arq.stem.replace('-', ' ').replace('_', ' ').capitalize(), None))
        w, h = preparar(arq, saida / f'{mapa_id}.png')
        novo = registrar(assets, mapa_id, nome, musica)
        aviso = '' if musica else '  (sem música própria: escolha uma no livro do mestre)'
        print(f'{arq.name}: {w}x{h} -> public/img/maps/{mapa_id}.png'
              f' {"adicionado" if novo else "atualizado"} como "{nome}"{aviso}')
    print('\nPronto. Rode "npm run dev" e abra o livro do mestre > Mapa.')


if __name__ == '__main__':
    main()
