#!/usr/bin/env python3
"""
Gerador do pacote de sons retrô da Mesa RPG.

Todos os efeitos são sintetizados por código (ondas quadrada, triangular,
dente-de-serra e ruído, como nos consoles 8/16-bit), então o pacote é
reproduzível e livre de direitos autorais.

Uso:
    python3 tools/audio/gerar_sons.py            # gera public/sounds/retro/**.mp3
    python3 tools/audio/gerar_sons.py --wav      # mantém também os .wav

Requisitos: numpy e ffmpeg (com libmp3lame) no PATH.
"""

import argparse
import json
import shutil
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

SR = 44100
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "sounds" / "retro"


# ---------------------------------------------------------------- primitivas

def secs(n):
    return int(round(SR * n))


def midi(n):
    """Número MIDI -> frequência em Hz (69 = Lá 440)."""
    return 440.0 * 2 ** ((n - 69) / 12)


NOTE_INDEX = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6,
              "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}


def nota(nome):
    """'C5', 'F#4' -> Hz."""
    letra, oitava = nome[:-1], int(nome[-1])
    return midi(12 * (oitava + 1) + NOTE_INDEX[letra])


def sweep(f0, f1, dur, curva="exp"):
    n = secs(dur)
    if curva == "exp":
        return f0 * (f1 / f0) ** np.linspace(0, 1, n)
    return np.linspace(f0, f1, n)


def osc(freq, dur, forma="square", duty=0.5, vibrato=0.0, vib_hz=6.0):
    """Oscilador. freq pode ser número ou array (glissando)."""
    n = secs(dur)
    f = np.full(n, float(freq)) if np.isscalar(freq) else np.asarray(freq, float)[:n]
    if len(f) < n:
        f = np.pad(f, (0, n - len(f)), mode="edge")
    if vibrato:
        t = np.arange(n) / SR
        f = f * (1 + vibrato * np.sin(2 * np.pi * vib_hz * t))
    fase = np.cumsum(f) / SR
    frac = fase % 1.0
    if forma == "square":
        return np.where(frac < duty, 1.0, -1.0)
    if forma == "triangle":
        tri = 4 * np.abs(frac - 0.5) - 1
        return np.round(tri * 8) / 8  # triângulo em 16 degraus, como no NES
    if forma == "saw":
        return 2 * frac - 1
    if forma == "sine":
        return np.sin(2 * np.pi * fase)
    raise ValueError(forma)


def ruido(dur, taxa=12000, rng=None):
    """Ruído 'sample and hold': taxa baixa = grave, alta = chiado."""
    rng = rng or np.random.default_rng(0)
    n = secs(dur)
    taxa = np.full(n, float(taxa)) if np.isscalar(taxa) else np.asarray(taxa, float)[:n]
    idx = np.floor(np.cumsum(taxa) / SR).astype(int)
    valores = rng.uniform(-1, 1, idx[-1] + 2)
    return valores[idx]


def env(n_amostras, ataque=0.005, decai=None, sustenta=1.0, solta=0.02):
    """Envelope simples: ataque linear, decaimento exponencial opcional, release."""
    n = n_amostras
    e = np.ones(n)
    a = min(secs(ataque), n)
    if a:
        e[:a] = np.linspace(0, 1, a)
    if decai:
        t = np.arange(n - a) / SR
        e[a:] = sustenta + (1 - sustenta) * np.exp(-t / decai)
    r = min(secs(solta), n)
    if r:
        e[-r:] *= np.linspace(1, 0, r)
    return e


def tom(freq, dur, forma="square", duty=0.5, vol=1.0, ataque=0.003,
        decai=None, sustenta=1.0, solta=0.02, vibrato=0.0, vib_hz=6.0):
    s = osc(freq, dur, forma, duty, vibrato, vib_hz)
    return vol * s * env(len(s), ataque, decai, sustenta, solta)


def passa_baixa(x, corte):
    """Filtro de um polo (suaviza ruído, deixa mais 'abafado')."""
    a = 1 - np.exp(-2 * np.pi * corte / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc)
        y[i] = acc
    return y


def passa_alta(x, corte):
    return x - passa_baixa(x, corte)


def eco(x, atraso=0.12, retorno=0.35, vezes=3):
    d = secs(atraso)
    y = np.concatenate([x, np.zeros(d * vezes)])
    for k in range(1, vezes + 1):
        y[d * k:d * k + len(x)] += x * retorno ** k
    return y


def crush(x, bits=6):
    niveis = 2 ** bits / 2
    return np.round(x * niveis) / niveis


def mix(*partes):
    """partes = (inicio_em_segundos, sinal)."""
    fim = max(secs(t) + len(s) for t, s in partes)
    y = np.zeros(fim)
    for t, s in partes:
        i = secs(t)
        y[i:i + len(s)] += s
    return y


def seq(notas, dur, forma="square", duty=0.5, vol=1.0, gap=0.0, **kw):
    """Sequência de notas (nomes ou Hz) com a mesma duração."""
    partes = []
    t = 0.0
    for n in notas:
        if n is not None:
            f = nota(n) if isinstance(n, str) else n
            partes.append((t, tom(f, dur, forma, duty, vol, **kw)))
        t += dur + gap
    return mix(*partes)


def silencio(dur):
    return np.zeros(secs(dur))


# ---------------------------------------------------------------- catálogo

SONS = {}


def som(sid, categoria, quando, ganho=1.0):
    def deco(fn):
        SONS[sid] = {"fn": fn, "categoria": categoria, "quando": quando, "ganho": ganho}
        return fn
    return deco


# --- Interface

@som("ui/clique", "Interface", "Botões e abas", ganho=0.55)
def _():
    return tom(nota("E6"), 0.035, duty=0.25, solta=0.015)


@som("ui/confirmar", "Interface", "Salvar perfil, criar sala, copiar código", ganho=0.7)
def _():
    return seq(["E5", "B5"], 0.07, duty=0.25, solta=0.03)


@som("ui/erro", "Interface", "Login falhou, sem mana, ação inválida", ganho=0.75)
def _():
    return seq(["A#3", "F3"], 0.11, forma="saw", gap=0.03, solta=0.03)


@som("ui/notificacao", "Interface", "Mensagem do sistema, NPC criado", ganho=0.7)
def _():
    s = seq(["C6", "G6"], 0.09, forma="triangle", decai=0.08, sustenta=0.0, solta=0.03)
    return eco(s, 0.09, 0.3, 2)


@som("ui/abrir-modal", "Interface", "Abrir janela (NPC, status)", ganho=0.5)
def _():
    return tom(sweep(300, 900, 0.08), 0.08, "triangle", solta=0.02)


@som("ui/fechar-modal", "Interface", "Fechar janela", ganho=0.5)
def _():
    return tom(sweep(900, 300, 0.08), 0.08, "triangle", solta=0.02)


@som("ui/entrou-sala", "Interface", "Jogador entrou no lobby", ganho=0.7)
def _():
    return seq(["C5", "E5", "G5"], 0.07, duty=0.25, solta=0.03)


@som("ui/saiu-sala", "Interface", "Jogador saiu do lobby", ganho=0.7)
def _():
    return seq(["G4", "E4", "C4"], 0.07, duty=0.25, solta=0.03)


# --- Dados

@som("dados/rolar", "Dados", "Início da rolagem")
def _():
    rng = np.random.default_rng(7)
    partes, t = [], 0.0
    while t < 0.55:
        clique = ruido(0.018, 9000, rng) * env(secs(0.018), 0.001, 0.005, 0.0, 0.004)
        tique = tom(rng.uniform(700, 1400), 0.02, duty=0.125, vol=0.35, decai=0.006, sustenta=0.0)
        partes += [(t, clique), (t, tique)]
        t += rng.uniform(0.035, 0.075)
    return passa_baixa(mix(*partes), 5000)


@som("dados/cair", "Dados", "Resultado comum")
def _():
    baque = lambda: (ruido(0.07, 3000) * env(secs(0.07), 0.001, 0.015, 0.0)
                     + tom(sweep(220, 70, 0.07), 0.07, "triangle", decai=0.03, sustenta=0.0))
    return mix((0, baque()), (0.09, 0.55 * baque()))


@som("dados/critico", "Dados", "20 natural (acerto crítico)")
def _():
    sobe = seq(["C5", "E5", "G5", "C6"], 0.06, duty=0.25)
    final = (tom(nota("C6"), 0.5, duty=0.25, decai=0.3, sustenta=0.2, vibrato=0.01)
             + tom(nota("G5"), 0.5, duty=0.5, vol=0.5, decai=0.3, sustenta=0.2)
             + tom(nota("C4"), 0.5, "triangle", vol=0.8, decai=0.3, sustenta=0.2))
    brilho = seq(["C7", "G7", "E7", "C8"], 0.04, forma="triangle", vol=0.25)
    return mix((0, sobe), (0.24, final), (0.3, brilho))


@som("dados/falha", "Dados", "1 natural (falha crítica)")
def _():
    a = seq(["G4", "F#4", "F4"], 0.22, forma="square", duty=0.5, vibrato=0.006, solta=0.04)
    b = tom(sweep(nota("E4"), nota("C4"), 0.6), 0.6, "square", vibrato=0.02, vib_hz=7,
            decai=0.4, sustenta=0.3, solta=0.1)
    return mix((0, a), (0.66, b))


# --- Batalha

@som("batalha/inicio", "Batalha", "Ativar batalha")
def _():
    rufar = ruido(0.4, 6000) * np.linspace(0.2, 0.8, secs(0.4))
    toques = seq(["D4", "D4", "D4"], 0.09, forma="saw", gap=0.03, vol=0.7, solta=0.03)
    acorde = (tom(nota("A4"), 0.55, "saw", vol=0.6, decai=0.3, sustenta=0.3)
              + tom(nota("D5"), 0.55, "square", vol=0.5, decai=0.3, sustenta=0.3)
              + tom(nota("D3"), 0.55, "triangle", decai=0.3, sustenta=0.3))
    prato = ruido(0.5, 14000) * env(secs(0.5), 0.001, 0.15, 0.0)
    return mix((0, passa_baixa(rufar, 3000)), (0.05, toques), (0.4, acorde), (0.4, 0.5 * prato))


@som("batalha/vitoria", "Batalha", "Encerrar batalha")
def _():
    melodia = seq(["G4", "C5", "E5", "G5", None, "E5", "G5"], 0.1, duty=0.25, solta=0.03)
    final = (tom(nota("C6"), 0.7, duty=0.25, decai=0.4, sustenta=0.25, vibrato=0.01)
             + tom(nota("E5"), 0.7, duty=0.5, vol=0.5, decai=0.4, sustenta=0.25)
             + tom(nota("C4"), 0.7, "triangle", decai=0.4, sustenta=0.25))
    baixo = seq(["C3", None, "G3", None, "C3", None, "G3"], 0.1, forma="triangle")
    return mix((0, melodia), (0, baixo), (0.7, final))


@som("batalha/seu-turno", "Batalha", "Jogador da vez (só para ele)")
def _():
    sino = lambda f: (tom(f, 0.18, "triangle", decai=0.12, sustenta=0.0)
                      + tom(f * 2, 0.18, duty=0.125, vol=0.25, decai=0.06, sustenta=0.0))
    return mix((0, sino(nota("A5"))), (0.1, sino(nota("E6"))),
               (0.28, sino(nota("A5"))), (0.38, sino(nota("E6"))))


@som("batalha/proximo-turno", "Batalha", "Turno passa para outro participante", ganho=0.7)
def _():
    return seq(["D5", "A5"], 0.08, forma="triangle", decai=0.08, sustenta=0.1, solta=0.04)


@som("batalha/nova-rodada", "Batalha", "Começa uma nova rodada", ganho=0.85)
def _():
    gongo = (tom(nota("G2"), 0.9, "triangle", decai=0.35, sustenta=0.0, vibrato=0.004)
             + tom(nota("D3") * 1.01, 0.9, "square", duty=0.125, vol=0.2, decai=0.2, sustenta=0.0))
    batida = passa_baixa(ruido(0.12, 4000), 1500) * env(secs(0.12), 0.001, 0.04, 0.0)
    return mix((0, batida), (0, gongo), (0.15, seq(["G4", "D5"], 0.07, duty=0.25, vol=0.5)))


@som("batalha/iniciativa", "Batalha", "Fase de iniciativa começa")
def _():
    pulsos = seq(["A2", "A2", "C3", "D3"], 0.14, forma="square", duty=0.25, gap=0.05,
                 decai=0.07, sustenta=0.2)
    agudo = tom(sweep(nota("A4"), nota("D5"), 0.5), 0.5, "triangle", vol=0.4, ataque=0.2)
    return mix((0, pulsos), (0.3, agudo))


# --- Combate

@som("combate/corte", "Combate", "Ataque corpo a corpo / espada")
def _():
    taxa = sweep(16000, 2500, 0.16)
    swish = passa_alta(ruido(0.16, taxa), 800) * env(secs(0.16), 0.02, 0.05, 0.0)
    ping = tom(nota("E7"), 0.12, duty=0.125, vol=0.25, decai=0.04, sustenta=0.0)
    return mix((0, swish), (0.08, ping))


@som("combate/flecha", "Combate", "Ataque à distância")
def _():
    voo = passa_alta(ruido(0.18, sweep(6000, 12000, 0.18)), 1500) * env(secs(0.18), 0.12, None, 1, 0.02)
    impacto = (passa_baixa(ruido(0.05, 2500), 1200) * env(secs(0.05), 0.001, 0.015, 0.0)
               + tom(sweep(300, 120, 0.05), 0.05, "triangle", decai=0.02, sustenta=0.0))
    return mix((0, 0.6 * voo), (0.18, impacto))


@som("combate/impacto", "Combate", "Dano aplicado")
def _():
    soco = tom(sweep(180, 40, 0.18), 0.18, "square", decai=0.06, sustenta=0.0)
    estalo = ruido(0.08, 5000) * env(secs(0.08), 0.001, 0.02, 0.0)
    return crush(mix((0, soco), (0, estalo)), 5)


@som("combate/bloqueio", "Combate", "Ataque bloqueado / escudo")
def _():
    parciais = [(1.0, 1.0), (2.76, 0.5), (5.4, 0.3), (8.9, 0.15)]
    base = nota("A4")
    clang = sum(tom(base * r, 0.5, "square", duty=0.25, vol=v, decai=0.08 / r ** 0.3, sustenta=0.0)
                for r, v in parciais)
    estalo = ruido(0.03, 12000) * env(secs(0.03), 0.001, 0.008, 0.0)
    return mix((0, clang * 0.5), (0, estalo))


@som("combate/hp-baixo", "Combate", "HP do jogador chega a 25% ou menos", ganho=0.7)
def _():
    bip = lambda: tom(nota("B5"), 0.08, duty=0.5, solta=0.01)
    return mix((0, bip()), (0.14, bip()), (0.5, bip()), (0.64, bip()))


# --- Morte

@som("morte/heroi", "Morte", "HP do jogador chega a 0")
def _():
    melodia = seq(["A4", "G4", "F4", "E4"], 0.22, forma="square", duty=0.5, vibrato=0.006,
                  decai=0.2, sustenta=0.5, solta=0.05)
    baixo = seq(["D3", "C3", "A#2", "A2"], 0.22, forma="triangle", decai=0.2, sustenta=0.6)
    final = tom(nota("A2"), 0.8, "triangle", decai=0.35, sustenta=0.0, vibrato=0.01)
    return mix((0, melodia), (0, baixo), (0.88, final))


@som("morte/inimigo", "Morte", "Inimigo derrotado")
def _():
    queda = tom(sweep(900, 90, 0.35), 0.35, "square", duty=0.25, decai=0.2, sustenta=0.2)
    queda *= (np.arange(len(queda)) // secs(0.025)) % 2 * 0.6 + 0.4  # gagueira 8-bit
    puf = passa_baixa(ruido(0.3, 7000), 2500) * env(secs(0.3), 0.01, 0.1, 0.0)
    return mix((0, queda), (0.25, 0.8 * puf))


@som("morte/monstro", "Morte", "Monstro / NPC derrotado")
def _():
    rugido = tom(sweep(140, 45, 0.9), 0.9, "saw", vibrato=0.08, vib_hz=11, decai=0.4, sustenta=0.2)
    rosnado = passa_baixa(ruido(0.9, 900), 600) * env(secs(0.9), 0.05, 0.35, 0.0)
    return crush(mix((0, rugido), (0, 0.8 * rosnado)), 6)


# --- Magias

@som("magia/fogo", "Magias", "Fogo, chamas, incendiar")
def _():
    rng = np.random.default_rng(3)
    chama = passa_baixa(ruido(0.7, 5000, rng), 1800) * env(secs(0.7), 0.12, 0.25, 0.0)
    estalos = mix(*[(rng.uniform(0, 0.55), ruido(0.012, 12000, rng) * 0.5) for _ in range(14)])
    sopro = tom(sweep(120, 260, 0.45), 0.45, "saw", vol=0.35, ataque=0.1, decai=0.2, sustenta=0.0)
    return mix((0, chama), (0.05, estalos), (0, sopro))


@som("magia/gelo", "Magias", "Gelo, congelar, frio")
def _():
    rng = np.random.default_rng(5)
    cristais = mix(*[(i * 0.045, tom(midi(rng.integers(88, 101)), 0.12, "triangle", vol=0.6,
                                      decai=0.04, sustenta=0.0)) for i in range(12)])
    brilho = passa_alta(ruido(0.6, 15000, rng), 4000) * env(secs(0.6), 0.05, 0.2, 0.0) * 0.3
    sopro = tom(sweep(1800, 600, 0.6), 0.6, "sine", vol=0.25, decai=0.3, sustenta=0.0)
    return eco(mix((0, cristais), (0, brilho), (0, sopro)), 0.08, 0.25, 2)


@som("magia/trovao", "Magias", "Raio, trovão, relâmpago")
def _():
    estalo = ruido(0.12, 16000) * env(secs(0.12), 0.001, 0.03, 0.0)
    zap = tom(sweep(2400, 200, 0.12), 0.12, "saw", vol=0.6, decai=0.05, sustenta=0.0)
    ronco = passa_baixa(ruido(1.2, 700), 250) * env(secs(1.2), 0.04, 0.45, 0.0) * 2.5
    return crush(mix((0, estalo), (0, zap), (0.05, ronco)), 6)


@som("magia/cura", "Magias", "Cura, curar, regenerar")
def _():
    sobe = seq(["C5", "E5", "G5", "C6", "E6", "G6"], 0.06, forma="triangle", decai=0.1, sustenta=0.3)
    acorde = (tom(nota("C6"), 0.5, "triangle", ataque=0.05, decai=0.3, sustenta=0.0, vibrato=0.008)
              + tom(nota("E6"), 0.5, "triangle", vol=0.6, ataque=0.05, decai=0.3, sustenta=0.0))
    return eco(mix((0, sobe), (0.3, acorde)), 0.1, 0.3, 3)


@som("magia/bencao", "Magias", "Bênção, abençoar, proteção")
def _():
    coro = sum(tom(nota(n), 1.0, "square", duty=0.5, vol=v, ataque=0.25, decai=0.5, sustenta=0.4,
                   solta=0.25, vibrato=0.006, vib_hz=5)
               for n, v in [("F4", 0.5), ("A4", 0.45), ("C5", 0.45), ("F5", 0.35)])
    sino = seq(["F6", "C7"], 0.15, forma="triangle", vol=0.3, decai=0.1, sustenta=0.0)
    return mix((0, passa_baixa(coro, 2500)), (0.35, sino))


@som("magia/veneno", "Magias", "Veneno, ácido, toxina")
def _():
    rng = np.random.default_rng(11)
    bolhas = mix(*[(rng.uniform(0, 0.6), tom(sweep(f, f * 2.2, 0.06), 0.06, "square", duty=0.25,
                                             vol=0.45, decai=0.03, sustenta=0.0))
                   for f in rng.uniform(180, 420, 16)])
    gosma = tom(sweep(90, 60, 0.8), 0.8, "saw", vol=0.3, vibrato=0.1, vib_hz=9, decai=0.4, sustenta=0.0)
    return mix((0, bolhas), (0, passa_baixa(gosma, 800)))


@som("magia/arcana", "Magias", "Qualquer outra habilidade")
def _():
    sobe = tom(sweep(300, 1500, 0.35), 0.35, "square", duty=0.25, vibrato=0.04, vib_hz=14,
               decai=0.25, sustenta=0.3)
    return eco(sobe, 0.09, 0.35, 3)


@som("magia/explosao", "Magias", "Explosão, bola de fogo no impacto")
def _():
    estouro = passa_baixa(ruido(1.0, 3500), 1200) * env(secs(1.0), 0.002, 0.25, 0.0) * 1.6
    baixo = tom(sweep(110, 35, 0.5), 0.5, "square", decai=0.15, sustenta=0.0)
    return crush(mix((0, estouro), (0, baixo)), 5)


# --- Status

@som("status/atordoado", "Status", "Aplicar atordoado")
def _():
    piu = lambda f: tom(sweep(f, f * 1.3, 0.09), 0.09, "triangle", vol=0.6, decai=0.05, sustenta=0.2)
    return mix(*[(i * 0.13, piu(nota(n))) for i, n in enumerate(["E6", "C6", "E6", "C6", "E6"])])


@som("status/invisivel", "Status", "Aplicar invisível")
def _():
    brilho = tom(sweep(2400, 600, 0.6), 0.6, "triangle", vibrato=0.03, vib_hz=18,
                 ataque=0.01, decai=0.25, sustenta=0.0)
    return eco(brilho, 0.07, 0.4, 3)


@som("status/sangramento", "Status", "Aplicar sangrando")
def _():
    gota = lambda: tom(sweep(1300, 380, 0.07), 0.07, "sine", decai=0.03, sustenta=0.0)
    return mix((0, gota()), (0.22, 0.7 * gota()), (0.4, 0.45 * gota()))


@som("status/escudo", "Status", "Aplicar escudo / protegido")
def _():
    sobe = tom(sweep(400, 800, 0.12), 0.12, "square", duty=0.25, vol=0.5)
    zumbido = tom(nota("A4"), 0.5, "square", duty=0.125, vol=0.4, decai=0.25, sustenta=0.0,
                  vibrato=0.01, vib_hz=20)
    return mix((0, sobe), (0.1, zumbido), (0.1, 0.5 * SONS["combate/bloqueio"]["fn"]()))


# --- Mapa

@som("mapa/token-colocar", "Mapa", "Token colocado no mapa", ganho=0.7)
def _():
    return tom(sweep(330, 200, 0.06), 0.06, "triangle", decai=0.03, sustenta=0.0)


@som("mapa/token-remover", "Mapa", "Token removido", ganho=0.65)
def _():
    return tom(sweep(600, 150, 0.12), 0.12, "square", duty=0.25, decai=0.06, sustenta=0.0)


@som("mapa/carregar", "Mapa", "Mapa trocado", ganho=0.7)
def _():
    whoosh = passa_alta(ruido(0.3, sweep(3000, 12000, 0.3)), 1000) * env(secs(0.3), 0.15, None, 1, 0.1)
    return mix((0, 0.4 * whoosh), (0.25, seq(["G5", "D6"], 0.08, forma="triangle", decai=0.1, sustenta=0.0)))


# ---------------------------------------------------------------- exportação

def salvar_wav(caminho, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(str(caminho), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


ALVO_RMS_DB = -15.0  # volume médio de referência (dBFS); "ganho" ajusta por som


def finalizar(x, ganho):
    """Iguala o volume percebido pela energia média (RMS) da parte audível,
    em vez do pico: onda quadrada contínua soa muito mais alta que um clique
    curto com o mesmo pico. Um limitador suave (tanh) segura os picos."""
    x = np.asarray(x, float)
    audivel = x[np.abs(x) > 0.02 * (np.max(np.abs(x)) or 1.0)]
    rms = np.sqrt(np.mean(audivel ** 2)) if len(audivel) else 1.0
    alvo = 10 ** (ALVO_RMS_DB / 20) * ganho
    x = x * (alvo / (rms or 1.0))
    x = 0.95 * np.tanh(x / 0.95)
    fade = min(secs(0.006), len(x))
    x[-fade:] *= np.linspace(1, 0, fade)
    return x


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--wav", action="store_true", help="manter também os .wav")
    args = ap.parse_args()

    if not shutil.which("ffmpeg"):
        raise SystemExit("ffmpeg não encontrado no PATH")

    manifesto = []
    with tempfile.TemporaryDirectory() as tmp:
        for sid, info in SONS.items():
            x = finalizar(info["fn"](), info["ganho"])
            destino = OUT / f"{sid}.mp3"
            destino.parent.mkdir(parents=True, exist_ok=True)
            wav = Path(tmp) / "som.wav"
            salvar_wav(wav, x)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav),
                            "-ac", "1", "-codec:a", "libmp3lame", "-q:a", "4", str(destino)],
                           check=True)
            if args.wav:
                shutil.copy(wav, destino.with_suffix(".wav"))
            manifesto.append({"id": sid, "categoria": info["categoria"], "quando": info["quando"],
                              "arquivo": f"/sounds/retro/{sid}.mp3",
                              "duracao": round(len(x) / SR, 2)})
            print(f"{sid:28s} {len(x) / SR:5.2f}s")

    (OUT / "manifesto.json").write_text(json.dumps(manifesto, ensure_ascii=False, indent=2) + "\n")
    print(f"\n{len(manifesto)} sons em {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
