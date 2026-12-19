"""Dragões animados para o tabuleiro, a partir de docs/arte/animacoes/dragoes.mp4.

O vídeo mostra a folha dos dragões (2 colunas x 3 linhas, fundo magenta) com
os dragões respirando e soltando o sopro. Para cada dragão:
  1. recorta a sua célula de todos os quadros;
  2. usa o trecho escolhido em TRECHOS (quadro inicial e final, em 24 qps),
     que foi achado comparando quadros: o fim parece com o começo;
  3. mistura os últimos quadros com os que vêm antes do começo, para a
     emenda do loop não dar "pulo";
  4. tira o fundo magenta (mesma conta das folhas) e limpa a borda rosa;
  5. corta no tamanho do dragão (somando todos os quadros) e grava um WebP
     animado de 12 qps, com transparência, em public/img/pecas/anim/<id>.webp.

Uso: python3 tools/tokens/animar_dragoes.py
Precisa de: ffmpeg (com libwebp), Pillow e numpy.
"""
import os
import subprocess
import tempfile

import numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VIDEO = os.path.join(RAIZ, 'docs/arte/animacoes/dragoes.mp4')
SAIDA = os.path.join(RAIZ, 'public/img/pecas/anim')

# (linha, coluna) na folha e trecho do loop [início, fim) em quadros de 24 qps
TRECHOS = {
    'dragao-vermelho': ((0, 0), (8, 142)),
    'dragao-dourado':  ((0, 1), (89, 185)),
    'dragao-negro':    ((1, 0), (37, 166)),
    'dragao-azul':     ((1, 1), (102, 174)),
    'dragao-prateado': ((2, 0), (17, 154)),
    'dracolich':       ((2, 1), (61, 186)),
}
MISTURA = 10      # quadros da emenda (0,4 s)
PASSO = 2         # 24 qps → 12 qps
ALTURA = 200      # nítido no tabuleiro (a peça grande ocupa ~190 px na tela) e mais leve


def ler_quadros():
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', VIDEO, os.path.join(tmp, 'q%03d.png')], check=True)
        nomes = sorted(os.listdir(tmp))
        return np.stack([np.asarray(Image.open(os.path.join(tmp, n)).convert('RGB')) for n in nomes]).astype(np.float32)


def tirar_fundo(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    dist = np.minimum(r, b) - g                      # quanto o pixel é "magenta"
    alpha = np.clip((150 - dist) * 255 / 90, 0, 255)
    # borda rosa: tira o excesso de vermelho+azul que vazou do fundo
    excesso = np.clip(np.minimum(r, b) - np.maximum(g, 0) - 24, 0, None) * (1 - alpha / 255)
    limpo = rgb.copy()
    limpo[..., 0] -= excesso
    limpo[..., 2] -= excesso
    limpo = np.clip(limpo, 0, 255)
    # resto de rosa em pixel quase sólido: puxa vermelho e azul para perto do verde
    rosa = (alpha < 250) & (dist > 0)
    for c in (0, 2):
        canal = limpo[..., c]
        canal[rosa] = np.minimum(canal[rosa], g[rosa] + np.maximum(0, 255 - alpha[rosa]) * 0.1 + 30)
    # alpha "limpo": quase transparente vira transparente, quase sólido vira sólido,
    # e o que é transparente fica preto (comprime muito melhor)
    alpha = np.where(alpha < 24, 0, np.where(alpha > 232, 255, alpha))
    limpo[alpha == 0] = 0
    return np.dstack([limpo, alpha])


def dilatar(mascara, raio=1):
    saida = mascara.copy()
    for _ in range(raio):
        m = saida.copy()
        m[1:] |= saida[:-1]; m[:-1] |= saida[1:]
        m[:, 1:] |= saida[:, :-1]; m[:, :-1] |= saida[:, 1:]
        saida = m
    return saida


def crescer(semente, permitido):
    regiao = semente & permitido
    while True:
        maior = dilatar(regiao) & permitido
        if maior.sum() == regiao.sum():
            return regiao
        regiao = maior


def so_o_dragao(quadros, folga=4, vizinho_a_esquerda=False):
    """Apaga o que não está ligado ao corpo do dragão (fogo ou gelo do vizinho
    que entrou na célula). O corpo é o que aparece em quase todos os quadros;
    a partir dele, cresce por tudo o que está visível no quadro, pulando
    vãos de até `folga` pixels (fumaça e faísca soltas perto da boca ficam)."""
    solidos = np.stack([q[..., 3] > 128 for q in quadros])
    corpo = solidos.mean(0) >= 0.8
    for q in quadros:
        visivel = q[..., 3] > 0
        regiao = crescer(corpo, dilatar(visivel, folga))
        if vizinho_a_esquerda:
            # sopro do dragão da esquerda entrando pela borda: o que não é corpo
            # e encosta na borda esquerda sai inteiro
            extra = visivel & ~dilatar(corpo, 3)
            borda = np.zeros_like(extra)
            borda[:, :3] = True
            regiao &= ~crescer(borda, extra)
        q[..., 3] *= regiao
        q[..., :3][q[..., 3] == 0] = 0
    return quadros


def loop(celulas, ini, fim):
    """Quadros [ini, fim) com a emenda misturada aos quadros antes de ini."""
    tam = fim - ini
    quadros = [celulas[t].copy() for t in range(ini, fim)]
    for k in range(MISTURA):
        t = fim - MISTURA + k                 # quadro perto do fim
        antes = t - tam                       # o mesmo ponto, uma volta antes
        if antes < 0:
            break
        peso = (k + 1) / (MISTURA + 1)        # vai do fim para o "antes do começo"
        quadros[t - ini] = celulas[t] * (1 - peso) + celulas[antes] * peso
    return quadros[::PASSO]


def main():
    os.makedirs(SAIDA, exist_ok=True)
    video = ler_quadros()
    _, H, W, _ = video.shape
    for nome, ((lin, col), (ini, fim)) in TRECHOS.items():
        celulas = video[:, lin * H // 3:(lin + 1) * H // 3, col * W // 2:(col + 1) * W // 2]
        quadros = so_o_dragao([tirar_fundo(q) for q in loop(celulas, ini, fim)], vizinho_a_esquerda=(col == 1))
        visivel = np.max([q[..., 3] for q in quadros], axis=0) > 40
        ys, xs = np.where(visivel)
        y0, y1 = max(0, ys.min() - 2), min(visivel.shape[0], ys.max() + 3)
        x0, x1 = max(0, xs.min() - 2), min(visivel.shape[1], xs.max() + 3)
        largura = round((x1 - x0) * ALTURA / (y1 - y0))
        with tempfile.TemporaryDirectory() as tmp:
            for i, q in enumerate(quadros):
                img = Image.fromarray(q[y0:y1, x0:x1].astype(np.uint8), 'RGBA')
                img.resize((largura, ALTURA), Image.LANCZOS).save(os.path.join(tmp, f'q{i:03d}.png'))
            destino = os.path.join(SAIDA, f'{nome}.webp')
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', str(24 // PASSO),
                            '-i', os.path.join(tmp, 'q%03d.png'), '-c:v', 'libwebp_anim', '-lossless', '0',
                            '-quality', '65', '-compression_level', '6', '-loop', '0', '-pix_fmt', 'yuva420p',
                            destino], check=True)
        print(f'{nome}: {len(quadros)} quadros, {largura}x{ALTURA}, {os.path.getsize(destino) // 1024} KB')


if __name__ == '__main__':
    main()
