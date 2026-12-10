#!/usr/bin/env python3
"""Importa as folhas de personagens (6 por folha) para peças da Mesa RPG.

Uso (na pasta do projeto):
    python tools/tokens/importar_pecas.py                 # lê docs/arte/folhas/
    python tools/tokens/importar_pecas.py outra-pasta/

Para cada folha conhecida (ver FOLHAS abaixo):
  1. tira o fundo (magenta #FF00FF ou verde #00FF00), com despill nas bordas;
  2. acha os 6 personagens (na ordem de leitura) e recorta cada um;
  3. faz os acertos de cor (auréolas e sopro que ficaram rosados no magenta);
  4. salva o corpo inteiro em public/img/pecas/corpo/<id>.png (a peça do tabuleiro)
     e o rosto em public/img/pecas/cartao/<id>.png (listas, cards e ficha).

Os nomes, grupos e tamanhos ficam em js/pieces.js.
Precisa do Pillow e do NumPy: pip install pillow numpy
"""
import sys
from pathlib import Path

try:
    import numpy as np
    from PIL import Image
except ImportError:
    sys.exit('Falta o Pillow ou o NumPy. Instale com: pip install pillow numpy')

# folha -> (fundo, 6 ids na ordem de leitura)
FOLHAS = {
    'folha-npcs-1':      ('magenta', ['dragao-jovem', 'lich', 'cachorro-caramelo', 'fada', 'gnomo', 'anao']),
    'folha-npcs-2':      ('magenta', ['kobold', 'zumbi', 'gosma', 'ogro', 'bandido', 'mimico']),
    'folha-herois':      ('magenta', ['guerreiro', 'maga', 'clerigo', 'ladino', 'patrulheiro', 'aventureiro']),
    'folha-alta-classe': ('magenta', ['atriz', 'espadachim', 'elfa-arquimaga', 'capitao-pirata', 'santo', 'paladina']),
    'folha-noite':       ('magenta', ['vampiro', 'vampira', 'lobisomem', 'lamia', 'espectro', 'cacador-vampiros']),
    'folha-elfos':       ('magenta', ['ente', 'cavalo', 'alto-elfo', 'alta-elfa', 'elfo-negro', 'elfa-negra']),
    'folha-estrada':     ('magenta', ['garconete', 'bruxa', 'vagabundo', 'chefe-bandidos', 'monge', 'pirata']),
    'folha-corte':       ('magenta', ['rei', 'rainha', 'princesa', 'aristocrata', 'mercador', 'alquimista']),
    'folha-povo':        ('magenta', ['fazendeiro', 'pescador', 'ferreira', 'bardo', 'taverneiro', 'curandeira']),
    'folha-racas':       ('magenta', ['draconato', 'povo-lobo', 'tiefling', 'aasimar', 'golias', 'halfling']),
    'folha-seducao':     ('verde',   ['sucubo', 'sereia', 'cortesa', 'cafajeste', 'boto', 'elfa-sedutora']),
    'folha-folclore-1':  ('magenta', ['curupira', 'saci', 'caipora', 'iara', 'comadre-fulozinha', 'naia']),
    'folha-folclore-2':  ('magenta', ['mapinguari', 'mula-sem-cabeca', 'boitata', 'cuca', 'corpo-seco', 'matinta-pereira']),
    'folha-dragoes':     ('magenta', ['dragao-vermelho', 'dragao-dourado', 'dragao-negro', 'dragao-azul', 'dragao-prateado', 'dracolich']),
}

# Folhas com 3 personagens por linha (as outras têm 2)
TRES_COLUNAS = {'folha-herois', 'folha-folclore-1'}

# Pixels rosados (brilho que misturou com o magenta) repintados com esta cor.
# id -> (cor RGB, região relativa ao recorte: x0, y0, x1, y1 em 0..1)
REPINTAR = {
    'santo':           ((244, 215, 138), (0.0, 0.0, 1.0, 0.30)),   # auréola dourada
    'aasimar':         ((244, 215, 138), (0.0, 0.0, 1.0, 0.40)),
    'dragao-prateado': ((200, 235, 255), (0.72, 0.10, 1.0, 0.55)), # sopro de gelo
}

# Onde fica o rosto (centro x, centro y, lado do quadrado), em fração do recorte.
# Sem entrada: acha sozinho pela cabeça (o topo do desenho).
ROSTO = {
    'dragao-jovem': (0.68, 0.30, 0.42), 'cachorro-caramelo': (0.72, 0.25, 0.50),
    'gosma': (0.50, 0.45, 0.80), 'mimico': (0.50, 0.50, 0.80), 'ente': (0.50, 0.17, 0.36),
    'cavalo': (0.80, 0.20, 0.38), 'lamia': (0.50, 0.16, 0.30), 'mula-sem-cabeca': (0.80, 0.20, 0.42),
    'boitata': (0.62, 0.28, 0.50), 'mapinguari': (0.50, 0.30, 0.50),
    'ogro': (0.60, 0.20, 0.30), 'kobold': (0.62, 0.15, 0.30), 'golias': (0.54, 0.17, 0.26),
    'matinta-pereira': (0.52, 0.31, 0.30),
    'dragao-vermelho': (0.80, 0.22, 0.36), 'dragao-dourado': (0.80, 0.22, 0.36),
    'dragao-negro': (0.80, 0.25, 0.36), 'dragao-azul': (0.80, 0.25, 0.36),
    'dragao-prateado': (0.80, 0.25, 0.36), 'dracolich': (0.80, 0.25, 0.36),
}

# Rosto achado sozinho, mas um pouco mais para baixo (chapéu alto, cabelo em chamas...)
DESCER = {'lich': 0.05, 'gnomo': 0.07, 'anao': 0.05, 'bruxa': 0.10, 'curupira': 0.10,
          'saci': 0.03, 'comadre-fulozinha': 0.04}

ALTURA_CORPO = 256   # px de altura da peça guardada (mostrada bem menor)
LADO_CARTAO = 128


def tirar_fundo(rgb, fundo):
    a = rgb.astype(np.int32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if fundo == 'verde':
        dist = g - np.maximum(r, b)
    else:
        dist = np.minimum(r, b) - g
    alpha = np.clip((150 - dist) * 255 // 90, 0, 255)
    spill = np.clip(dist, 0, None) * 0.8
    out = a.astype(np.float32)
    if fundo == 'verde':
        out[..., 1] -= spill
        # nenhum verde acima do maior entre vermelho e azul (tira o fio verde do contorno)
        out[..., 1] = np.minimum(out[..., 1], np.maximum(out[..., 0], out[..., 2]) + 6)
    else:
        out[..., 0] -= spill
        out[..., 2] -= spill
    out = np.clip(out, 0, 255).astype(np.uint8)
    alpha[alpha < 40] = 0
    return np.dstack([out, alpha.astype(np.uint8)])


def cortes(perfil, n):
    """n-1 pontos de corte num perfil 1D: o vale mais vazio perto de cada divisão igual."""
    on = np.where(perfil > 0)[0]
    ini, fim = (on[0], on[-1] + 1) if len(on) else (0, len(perfil))
    tam = fim - ini
    pts = [ini]
    for i in range(1, n):
        alvo = ini + tam * i / n
        j0, j1 = int(alvo - tam * 0.18 / n * 2), int(alvo + tam * 0.18 / n * 2)
        janela = perfil[j0:j1]
        menor = janela.min()
        idx = np.where(janela == menor)[0]
        pts.append(j0 + int(idx[len(idx) // 2]))
    pts.append(fim)
    return pts


def achar_personagens(alpha, colunas):
    """6 caixas (x0, y0, x1, y1) na ordem de leitura; `colunas` por linha (2 ou 3)."""
    mask = alpha > 128
    linhas = 6 // colunas
    ys = cortes(mask.sum(1).astype(np.int64), linhas)
    caixas = []
    for y0, y1 in zip(ys[:-1], ys[1:]):
        faixa = mask[y0:y1]
        xs = cortes(faixa.sum(0).astype(np.int64), colunas)
        for x0, x1 in zip(xs[:-1], xs[1:]):
            sub = faixa[:, x0:x1]
            # descarta faíscas soltas: só linhas/colunas com algum volume
            rr = np.where(sub.sum(1) > 1)[0]
            cc = np.where(sub.sum(0) > 1)[0]
            caixas.append((x0 + cc[0], y0 + rr[0], x0 + cc[-1] + 1, y0 + rr[-1] + 1))
    return caixas


def repintar(img, cor, regiao):
    a = np.array(img).astype(np.int32)
    h, w = a.shape[:2]
    x0, y0, x1, y1 = (int(regiao[0] * w), int(regiao[1] * h), int(regiao[2] * w), int(regiao[3] * h))
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    # Matiz entre lilás e rosa (245° a 360°, ou até 15°): o que o magenta deixou.
    # A pele fica entre 18° e 40°, então não entra (a região também limita).
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    dif = np.maximum(mx - mn, 1)
    hue = np.where(mx == r, (60 * (g - b) / dif) % 360,
          np.where(mx == g, 60 * (b - r) / dif + 120, 60 * (r - g) / dif + 240))
    sat = (mx - mn) / np.maximum(mx, 1)
    rosa = (al > 0) & (sat > 0.06) & ((hue >= 245) | (hue <= 15))
    zona = np.zeros_like(rosa)
    zona[y0:y1, x0:x1] = True
    alvo = rosa & zona
    lum = np.maximum(np.maximum(r, g), b) / 255.0
    lum = np.clip(lum * 1.15, 0.3, 1.0)
    for i, c in enumerate(cor):
        a[..., i] = np.where(alvo, np.clip(c * lum, 0, 255), a[..., i])
    return Image.fromarray(a.astype(np.uint8), 'RGBA'), int(alvo.sum())


def caixa_rosto(img, pid):
    w, h = img.size
    if pid in ROSTO:
        cx, cy, lado = ROSTO[pid]
        lado = lado * max(w, h) if pid.startswith(('dragao', 'dracolich', 'boitata')) else lado * h
        cx, cy = cx * w, cy * h
    else:
        # cabeça: mediana dos pixels do alto do desenho (cajados finos pesam pouco)
        al = np.array(img)[..., 3] > 128
        ys, xs = np.nonzero(al[: max(1, int(h * 0.22))])
        cx = float(np.median(xs)) if len(xs) else w / 2
        lado = h * 0.27
        cy = lado * 0.5 + h * (0.03 + DESCER.get(pid, 0))
    x0 = int(round(cx - lado / 2))
    y0 = int(round(cy - lado / 2))
    return (x0, y0, x0 + int(lado), y0 + int(lado))


def main():
    raiz = Path(__file__).resolve().parents[2]
    pasta = Path(sys.argv[1]) if len(sys.argv) > 1 else raiz / 'docs' / 'arte' / 'folhas'
    corpo_dir = raiz / 'public' / 'img' / 'pecas' / 'corpo'
    cartao_dir = raiz / 'public' / 'img' / 'pecas' / 'cartao'
    corpo_dir.mkdir(parents=True, exist_ok=True)
    cartao_dir.mkdir(parents=True, exist_ok=True)

    feitos = 0
    for nome, (fundo, ids) in FOLHAS.items():
        arq = next((p for p in pasta.glob(f'{nome}.*') if p.suffix.lower() in {'.png', '.jpg', '.jpeg', '.webp'}), None)
        if not arq:
            print(f'{nome}: não achei a folha em {pasta}, pulando')
            continue
        rgba = tirar_fundo(np.array(Image.open(arq).convert('RGB')), fundo)
        caixas = achar_personagens(rgba[..., 3], 3 if nome in TRES_COLUNAS else 2)
        folha = Image.fromarray(rgba, 'RGBA')
        for pid, caixa in zip(ids, caixas):
            peca = folha.crop(caixa)
            if pid in REPINTAR:
                peca, n = repintar(peca, *REPINTAR[pid])
                if n:
                    print(f'  {pid}: {n} pixels rosados repintados')
            w, h = peca.size
            escala = ALTURA_CORPO / h
            corpo = peca.resize((max(1, round(w * escala)), ALTURA_CORPO), Image.LANCZOS)
            corpo.save(corpo_dir / f'{pid}.png', optimize=True)

            fundo_cartao = Image.new('RGBA', peca.size, (0, 0, 0, 0))
            fundo_cartao.paste(peca, (0, 0))
            cartao = fundo_cartao.crop(caixa_rosto(peca, pid)).resize((LADO_CARTAO, LADO_CARTAO), Image.LANCZOS)
            cartao.save(cartao_dir / f'{pid}.png', optimize=True)
            feitos += 1
        print(f'{nome}: {", ".join(ids)}')
    print(f'\nPronto: {feitos} peças em public/img/pecas/.')


if __name__ == '__main__':
    main()
