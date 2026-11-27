#!/usr/bin/env python3
"""Build the free reels SFX pack: every sound is synthesized here from noise, sines and filters.
No samples, recordings or third-party files are used, so the WAVs are released under CC0 1.0.

usage: python3 make_sfx.py [out_dir]      (default: the folder this script is in)
needs: numpy, scipy.   Output: 48 kHz, 24-bit PCM WAV, peaks at -1 dBFS (true peak, 4x oversampled).

House rules baked in: short, clean transients, a fade at both ends, trimmed tight, and NO whistles
(no sustained high tones, risers, sweeps, chimes or dings) and no bubbly/bloopy pops.
"""
import os, sys, struct
import numpy as np
from scipy import signal

SR = 48000
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))


# ---------------------------------------------------------------- building blocks
def T(d):
    return np.arange(int(SR * d)) / SR


def rng(seed):
    return np.random.default_rng(seed)


def noise(d, seed):
    return rng(seed).standard_normal(int(SR * d))


def filt(x, kind, f, order=2):
    sos = signal.butter(order, f, btype=kind, fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def svf_bp(x, fc, q):
    """Time-varying state-variable band-pass (fc and q may be arrays). Low q = broad, never whistly."""
    n = len(x)
    fc = np.broadcast_to(np.asarray(fc, float), (n,))
    q = np.broadcast_to(np.asarray(q, float), (n,))
    g = np.tan(np.pi * np.clip(fc, 20, SR * 0.45) / SR)
    k = 1.0 / q
    a1 = 1.0 / (1.0 + g * (g + k))
    ic1 = ic2 = 0.0
    y = np.empty(n)
    for i in range(n):
        v3 = x[i] - ic2
        v1 = a1[i] * ic1 + g[i] * a1[i] * v3
        v2 = ic2 + g[i] * v1
        ic1 = 2 * v1 - ic1
        ic2 = 2 * v2 - ic2
        y[i] = v1 * k[i]  # unity-peak band-pass
    return y


def env_exp(d, tau, attack=0.0005):
    t = T(d)
    a = np.clip(t / attack, 0, 1) if attack > 0 else 1.0
    return a * np.exp(-t / tau)


def bell(d, peak=0.5, p=2.0):
    """0 -> 1 -> 0 hump peaking at fraction `peak` of the length."""
    x = np.linspace(0, 1, int(SR * d))
    up = np.sin(np.pi / 2 * np.clip(x / peak, 0, 1)) ** p
    dn = np.cos(np.pi / 2 * np.clip((x - peak) / (1 - peak), 0, 1)) ** p
    return np.where(x < peak, up, dn)


def drop_sine(d, f0, f1, tau_f):
    """Sine whose pitch falls exponentially from f0 to f1 (the body of a kick/punch/thud)."""
    t = T(d)
    f = f1 + (f0 - f1) * np.exp(-t / tau_f)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def place(dst, src, at, gain=1.0):
    i = int(at * SR)
    j = min(len(dst), i + len(src))
    if i < len(dst):
        dst[i:j] += gain * src[: j - i]
    return dst


def pad(x, d):
    out = np.zeros(int(SR * d))
    return place(out, x, 0)


def click(seed, lo=1500, hi=6000, tau=0.002, d=0.02):
    return filt(noise(d, seed), "bandpass", [lo, hi]) * env_exp(d, tau, 0.0002)


def knock(f, tau, seed, d=0.12, tick=0.35, modes=(1.0, 2.76, 5.4)):
    """Woody knock: a few inharmonic modes that die in a few ms (a woodblock, not a chime)."""
    t = T(d)
    y = np.zeros_like(t)
    for m, k in enumerate(modes):
        y += np.sin(2 * np.pi * f * k * t) * np.exp(-t / (tau / (1 + 2.2 * m))) * (0.6 ** m)
    y *= np.clip(t / 0.0004, 0, 1)
    y += tick * click(seed, 1200, 5000, 0.0015, d)
    return y


def pan(x, pos):
    """Equal-power pan: pos -1 (left) .. +1 (right), scalar or per-sample array -> (n, 2)."""
    pos = np.broadcast_to(np.asarray(pos, float), x.shape)
    a = (pos + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1)


def widen(x, seed, amt=0.25):
    """Mono -> stereo with a little decorrelation (all-pass-ish smear on one side)."""
    d = int(SR * (0.0007 + 0.0006 * rng(seed).random()))
    side = np.concatenate([np.zeros(d), x[:-d]]) if d else x
    return np.stack([x + amt * (x - side), x - amt * (x - side)], 1)


# ---------------------------------------------------------------- finishing
def finish(x, fade_out=None, floor_db=-52):
    x = np.asarray(x, float)
    st = x if x.ndim == 2 else x[:, None]
    st = np.stack([filt(st[:, c], "highpass", 22) for c in range(st.shape[1])], 1)
    mag = np.abs(st).max(1)
    pk = mag.max()
    on = np.nonzero(mag > pk * 10 ** (-46 / 20))[0]
    start = max(0, on[0] - int(SR * 0.0005))
    sm = np.convolve(mag, np.ones(240) / 240, "same")
    live = np.nonzero(sm > pk * 10 ** (floor_db / 20))[0]
    end = min(len(mag), live[-1] + int(SR * 0.004))
    st = st[start:end].copy()
    n = len(st)
    fi = int(SR * 0.0006)
    st[:fi] *= (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fi)))[:, None]
    fo = int(SR * (fade_out if fade_out else min(0.06, max(0.008, 0.18 * n / SR))))
    fo = min(fo, n // 2)
    st[n - fo:] *= (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, fo)))[:, None]
    st[-1] = 0
    tp = max(np.abs(signal.resample_poly(st[:, c], 4, 1)).max() for c in range(st.shape[1]))
    st *= 10 ** (-1 / 20) / tp
    return st


def write_wav24(path, st):
    n, ch = st.shape
    q = np.clip(np.round(st * 8388607), -8388608, 8388607).astype("<i4")
    data = q.reshape(-1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    hdr = b"RIFF" + struct.pack("<I", 36 + len(data)) + b"WAVE"
    hdr += b"fmt " + struct.pack("<IHHIIHH", 16, 1, ch, SR, SR * ch * 3, ch * 3, 24)
    hdr += b"data" + struct.pack("<I", len(data))
    with open(path, "wb") as f:
        f.write(hdr + data)


SOUNDS = {}


def sound(folder, name, use):
    def deco(fn):
        SOUNDS[name] = (folder, fn, use)
        return fn
    return deco


# ---------------------------------------------------------------- whoosh/
def whoosh_core(d, seed, lo, hi, peak, q=0.8, rumble=0.35, p=1.6):
    e = bell(d, peak, p)
    fc = lo + (hi - lo) * bell(d, peak, 1.0)
    n = noise(d, seed)
    y = svf_bp(n, fc, q) * e
    y += rumble * filt(noise(d, seed + 1), "lowpass", 260) * e * 3
    return y


def whoosh_st(y, seed, travel=0.8):
    x = np.linspace(-travel, travel, len(y))
    return pan(y, x) * 0.7 + widen(y, seed, 0.3) * 0.3


@sound("whoosh", "whoosh-fast-1", "Quick pass-by. Cut to the next scene or a fast camera move.")
def _():
    return whoosh_st(whoosh_core(0.32, 101, 350, 2400, 0.62), 1)


@sound("whoosh", "whoosh-fast-2", "Fast and a bit heavier. Text or an object flying in.")
def _():
    return whoosh_st(whoosh_core(0.28, 102, 250, 1800, 0.7, q=0.7, rumble=0.6), 2, 0.6)


@sound("whoosh", "whoosh-slow-1", "Long, soft pass. Slow zoom, a big reveal pull-back.")
def _():
    return whoosh_st(whoosh_core(1.0, 103, 220, 1300, 0.6, q=0.6, rumble=0.5, p=1.3), 3)


@sound("whoosh", "whoosh-slow-2", "Deep slow swell and away. Scene change between eras or places.")
def _():
    return whoosh_st(whoosh_core(1.15, 104, 160, 900, 0.55, q=0.6, rumble=0.8, p=1.2), 4, 0.5)


@sound("whoosh", "whoosh-air-1", "Light airy breath. Soft cut, caption sliding in.")
def _():
    d = 0.55
    y = filt(noise(d, 105), "bandpass", [1500, 9000]) * bell(d, 0.5, 1.8)
    y += 0.4 * whoosh_core(d, 106, 900, 3000, 0.5, q=0.5, rumble=0)
    return whoosh_st(y, 5, 0.5)


@sound("whoosh", "whoosh-air-2", "Short airy puff. Small UI movement, a card sliding.")
def _():
    d = 0.3
    y = filt(noise(d, 107), "bandpass", [1200, 8000]) * bell(d, 0.4, 2)
    return whoosh_st(y, 6, 0.4)


def cloth(d, seed, rate, lo, hi):
    r = rng(seed)
    t = T(d)
    ph = 2 * np.pi * np.cumsum(rate * (1 + 0.25 * np.sin(2 * np.pi * 3 * t + r.random() * 6))) / SR
    flut = 0.35 + 0.65 * np.abs(np.sin(ph)) ** 3
    y = svf_bp(noise(d, seed), np.full(len(t), (lo + hi) / 2), 0.6) * flut
    y += 0.5 * filt(noise(d, seed + 1), "bandpass", [lo, hi]) * flut
    return y * bell(d, 0.45, 1.5)


@sound("whoosh", "whoosh-cloth-1", "Cape or jacket flap. A character spinning or jumping.")
def _():
    return whoosh_st(cloth(0.42, 108, 22, 300, 2200), 7, 0.5)


@sound("whoosh", "whoosh-cloth-2", "Quick fabric swish. Arm swing, a curtain pulled.")
def _():
    return whoosh_st(cloth(0.26, 109, 30, 400, 3000), 8, 0.7)


@sound("whoosh", "whoosh-swipe-1", "Finger swipe. Sliding to the next card or screen.")
def _():
    d = 0.2
    y = whoosh_core(d, 110, 700, 3500, 0.75, q=0.7, rumble=0.15, p=2.2)
    y = place(pad(y, 0.24), click(111, 800, 3000, 0.003, 0.03), 0.17, 0.25)
    return whoosh_st(y, 9, 0.9)


@sound("whoosh", "whoosh-swipe-2", "Tighter swipe. Swapping a list item or a photo.")
def _():
    d = 0.15
    y = whoosh_core(d, 112, 900, 4000, 0.8, q=0.8, rumble=0.1, p=2.5)
    return whoosh_st(y, 10, -0.9)


# ---------------------------------------------------------------- impact/
def body(d, f0, f1, tau_f, tau):
    return drop_sine(d, f0, f1, tau_f) * env_exp(d, tau, 0.0008)


@sound("impact", "punch-1", "Hard punch. A fist, a hit word, a big claim landing.")
def _():
    d = 0.4
    y = body(d, 190, 55, 0.035, 0.09)
    y += 0.5 * drop_sine(d, 420, 140, 0.012) * env_exp(d, 0.02, 0.0004)
    y += 0.55 * filt(noise(d, 201), "bandpass", [700, 3500]) * env_exp(d, 0.014, 0.0002)
    y += 0.4 * click(202, 2000, 9000, 0.0015, d)
    return np.tanh(2.6 * y)


@sound("impact", "punch-2", "Body punch, duller. A gut-punch fact, a stat that hurts.")
def _():
    d = 0.42
    y = body(d, 150, 48, 0.04, 0.11)
    y += 0.6 * filt(noise(d, 203), "bandpass", [300, 1800]) * env_exp(d, 0.025, 0.0004)
    y += 0.2 * click(204, 1500, 6000, 0.002, d)
    return np.tanh(2.2 * y)


@sound("impact", "thud-1", "Low soft thud. Bad news, a heavy word, something dropping.")
def _():
    d = 0.55
    y = body(d, 115, 45, 0.05, 0.13)
    y += 0.5 * filt(noise(d, 205), "lowpass", 500) * env_exp(d, 0.04, 0.001) * 3
    return np.tanh(1.6 * y)


@sound("impact", "thud-2", "Deeper thud with weight. A box or a body landing.")
def _():
    d = 0.6
    y = body(d, 95, 38, 0.06, 0.16)
    y += 0.6 * filt(noise(d, 206), "lowpass", 380) * env_exp(d, 0.05, 0.001) * 3
    y += 0.12 * click(207, 600, 2500, 0.004, d)
    return np.tanh(1.8 * y)


def room(d, seed, lp, tau, pre=0.004):
    return filt(noise(d, seed), "lowpass", lp) * env_exp(d, tau, pre)


@sound("impact", "slam-1", "Door slam. The end of an argument, a hard cut to black.")
def _():
    d = 1.0
    y = body(d, 120, 42, 0.04, 0.15)
    y += 0.9 * filt(noise(d, 208), "bandpass", [200, 4000]) * env_exp(d, 0.012, 0.0003)
    y += 0.5 * room(d, 209, 1400, 0.2)
    t = T(d)
    y += 0.25 * filt(noise(d, 210), "bandpass", [300, 1500]) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 31 * t))) * env_exp(d, 0.08, 0.02)
    return np.tanh(2.0 * y)


@sound("impact", "slam-2", "Table slam, tighter. A verdict, 'and that's it'.")
def _():
    d = 0.7
    y = body(d, 160, 60, 0.03, 0.1)
    y += 0.8 * filt(noise(d, 211), "bandpass", [400, 5000]) * env_exp(d, 0.01, 0.0002)
    y += 0.35 * room(d, 212, 2000, 0.12)
    return np.tanh(2.4 * y)


@sound("impact", "sub-boom-1", "Deep sub drop. The hook's first word, a title slam.")
def _():
    d = 2.0
    y = body(d, 75, 32, 0.12, 0.45)
    y += 0.35 * filt(noise(d, 213), "lowpass", 180) * env_exp(d, 0.3, 0.002) * 4
    y += 0.3 * click(214, 300, 3000, 0.004, d)
    return np.tanh(1.7 * y)


@sound("impact", "sub-boom-2", "Sub boom with a crunchy front. A twist, a huge number.")
def _():
    d = 1.8
    y = body(d, 90, 35, 0.08, 0.38)
    y += 0.7 * filt(noise(d, 215), "bandpass", [150, 2500]) * env_exp(d, 0.03, 0.0005)
    y += 0.3 * filt(noise(d, 216), "lowpass", 150) * env_exp(d, 0.25, 0.002) * 4
    return np.tanh(2.3 * y)


def metal(d, f, seed, tau, ratios=(1, 1.47, 2.09, 2.56, 2.98, 3.39, 4.1)):
    r = rng(seed)
    t = T(d)
    y = np.zeros_like(t)
    for k, m in enumerate(ratios):
        fk = f * m * (1 + 0.01 * r.standard_normal())
        y += np.sin(2 * np.pi * fk * t + r.random() * 6) * np.exp(-t / (tau / (1 + 0.8 * k))) * (0.85 ** k)
    y *= np.clip(t / 0.0003, 0, 1)
    return y


@sound("impact", "metal-hit-1", "Short metal clank. A pipe, a tool, a robot step.")
def _():
    d = 0.5
    y = metal(d, 230, 217, 0.12)
    y += 0.8 * filt(noise(d, 218), "bandpass", [1000, 6000]) * env_exp(d, 0.006, 0.0002)
    y += 0.5 * body(d, 160, 80, 0.02, 0.05)
    return np.tanh(1.5 * y)


@sound("impact", "metal-hit-2", "Heavy metal clunk. A vault, a lock, a machine starting.")
def _():
    d = 0.55
    y = metal(d, 140, 219, 0.1, (1, 1.38, 1.83, 2.3, 2.71, 3.2, 3.62))
    y += 0.6 * filt(noise(d, 220), "bandpass", [500, 4000]) * env_exp(d, 0.008, 0.0002)
    y += 0.7 * body(d, 120, 50, 0.03, 0.08)
    return np.tanh(1.8 * y)


def crackle(d, seed, n_ev, span, lo, hi):
    r = rng(seed)
    y = np.zeros(int(SR * d))
    for _ in range(n_ev):
        at = span * r.random() ** 2.2
        g = (0.3 + 0.7 * r.random()) * np.exp(-at / (span * 0.6))
        ln = 0.0006 + 0.002 * r.random()
        place(y, filt(noise(ln + 0.004, int(r.integers(1e6))), "bandpass", [lo, hi]) * env_exp(ln + 0.004, ln / 2, 0.0001), at, g)
    return y


@sound("impact", "glass-crack-1", "Glass/ice crack. A screen breaking, a myth cracking.")
def _():
    d = 0.5
    y = crackle(d, 221, 70, 0.3, 1800, 9000)
    y += 0.6 * click(222, 1000, 8000, 0.003, d)
    y += 0.4 * body(d, 200, 90, 0.02, 0.04)
    return y


@sound("impact", "glass-crack-2", "Slow splintering crack. Pressure building, then breaking.")
def _():
    d = 0.75
    y = crackle(d, 223, 110, 0.55, 1200, 7000)
    y += 0.5 * crackle(d, 224, 25, 0.2, 400, 2500)
    return y


# ---------------------------------------------------------------- ui/   (no bubbly pops)
@sound("ui", "click-soft-1", "Soft woody click. A word or icon appearing. The default UI sound.")
def _():
    return knock(640, 0.012, 301, d=0.06, tick=0.5)


@sound("ui", "click-soft-2", "Softer, lower click. Quiet list items, subtle caption beats.")
def _():
    return knock(480, 0.01, 302, d=0.05, tick=0.35)


@sound("ui", "click-woody", "Dry woodblock tick. Counting, checklist ticks, a step number.")
def _():
    return knock(820, 0.009, 303, d=0.05, tick=0.6, modes=(1.0, 2.4, 4.1))


@sound("ui", "tap-1", "Finger tap on glass. Pressing a button on a phone.")
def _():
    d = 0.08
    y = body(d, 260, 160, 0.01, 0.012)
    y += 0.5 * click(304, 2000, 7000, 0.0012, d)
    return y


@sound("ui", "tap-2", "Double tap. Liking a post, opening an app.")
def _():
    a = _tap_single(305)
    return place(pad(a, 0.17), _tap_single(306) * 0.85, 0.095)


def _tap_single(seed):
    d = 0.07
    return body(d, 240, 150, 0.01, 0.011) + 0.45 * click(seed, 2000, 7000, 0.0012, d)


def switch_click(seed, f, g=1.0):
    d = 0.04
    return g * (click(seed, 1800, 6000, 0.0018, d) + 0.6 * knock(f, 0.006, seed + 7, d=d, tick=0))


@sound("ui", "toggle-on", "Switch flicked on. A setting turning on, a feature 'activating'.")
def _():
    y = pad(switch_click(307, 520, 0.55), 0.1)
    return place(y, switch_click(308, 700, 1.0), 0.038)


@sound("ui", "toggle-off", "Switch flicked off. Turning something off, cancelling.")
def _():
    y = pad(switch_click(309, 640, 1.0), 0.1)
    return place(y, switch_click(310, 430, 0.5), 0.034)


@sound("ui", "notification-knock", "Two woody knocks. A message or alert arriving (no chime).")
def _():
    y = pad(knock(520, 0.028, 311, d=0.12, tick=0.3), 0.26)
    return place(y, knock(690, 0.028, 312, d=0.12, tick=0.3), 0.11)


@sound("ui", "notification-tap", "Three quick muted taps. A DM or comment popping in.")
def _():
    y = pad(np.zeros(1), 0.24)
    for k, (at, f) in enumerate([(0, 380), (0.075, 380), (0.15, 450)]):
        place(y, knock(f, 0.02, 313 + k, d=0.08, tick=0.4), at, 0.8 if k < 2 else 1.0)
    return y


def keystroke(seed, heavy=1.0):
    r = rng(seed)
    d = 0.06
    f = 200 + 80 * r.random()
    y = heavy * body(d, f * 1.4, f, 0.006, 0.012)
    y += (0.5 + 0.3 * r.random()) * click(seed, 2500, 8000, 0.0015 + 0.001 * r.random(), d)
    y = place(y, click(seed + 50, 1500, 5000, 0.001, 0.01) * 0.3, 0.012 + 0.01 * r.random())
    return y


@sound("ui", "keystroke", "One key press. A single letter, the enter key on a prompt.")
def _():
    return keystroke(320, 1.2)


@sound("ui", "typing-short", "Five keys. Typing a short word or search.")
def _():
    y = pad(np.zeros(1), 0.6)
    for k, at in enumerate([0, 0.1, 0.17, 0.29, 0.37]):
        place(y, keystroke(330 + k), at, 0.75 + 0.25 * (k % 2))
    return y


@sound("ui", "typing-long", "A typed sentence. A prompt being typed into a chat box.")
def _():
    r = rng(340)
    y = pad(np.zeros(1), 1.9)
    at = 0.0
    for k in range(15):
        place(y, keystroke(341 + k, 1.3 if k == 9 else 1.0), at, 0.6 + 0.4 * r.random())
        at += 0.07 + 0.07 * r.random() + (0.12 if k in (4, 9) else 0)
    return y


@sound("ui", "camera-shutter", "Mechanical shutter. A screenshot, a photo, a freeze frame.")
def _():
    d = 0.22
    y = pad(np.zeros(1), d)
    place(y, click(350, 1500, 7000, 0.004, 0.04) + 0.5 * body(0.04, 300, 150, 0.005, 0.008), 0)
    place(y, filt(noise(0.05, 351), "bandpass", [2000, 6000]) * bell(0.05, 0.5) * 0.12, 0.01)
    place(y, click(352, 1200, 6000, 0.003, 0.04) * 1.2 + 0.6 * body(0.04, 260, 120, 0.005, 0.01), 0.07)
    return y


def flap(d, seed):
    return filt(noise(d, seed), "bandpass", [900, 4500]) * bell(d, 0.65, 2)


@sound("ui", "card-flip-1", "Card flipping over. Revealing the answer, a before/after.")
def _():
    y = pad(flap(0.06, 360), 0.13)
    return place(y, click(361, 400, 3000, 0.004, 0.04) + 0.5 * body(0.04, 240, 140, 0.004, 0.008), 0.055, 0.9)


@sound("ui", "card-flip-2", "Two cards dealt fast. Two options, a list of two.")
def _():
    a = place(pad(flap(0.05, 362), 0.1), click(363, 500, 3500, 0.003, 0.03), 0.045, 0.8)
    b = place(pad(flap(0.05, 364), 0.1), click(365, 500, 3500, 0.003, 0.03), 0.045, 1.0)
    return place(pad(a, 0.25), b, 0.11)


# ---------------------------------------------------------------- glitch/
def crush(x, bits):
    q = 2 ** (bits - 1)
    return np.round(x * q) / q


def sample_hold(x, hold):
    idx = (np.arange(len(x)) // hold) * hold
    return x[idx]


def buzz(d, f, seed):
    t = T(d)
    sq = np.sign(np.sin(2 * np.pi * f * t + rng(seed).random() * 6))
    return filt(sq, "lowpass", 6000)


@sound("glitch", "glitch-digital-1", "Digital glitch burst. A screen breaking up, an error.")
def _():
    r = rng(401)
    d = 0.42
    y = np.zeros(int(SR * d))
    at = 0.0
    while at < d - 0.02:
        ln = 0.015 + 0.05 * r.random()
        if r.random() < 0.75:
            kind = r.integers(3)
            if kind == 0:
                seg = buzz(ln, 60 + 300 * r.random(), int(r.integers(1e6)))
            elif kind == 1:
                seg = sample_hold(noise(ln, int(r.integers(1e6))), int(4 + r.integers(40)))
            else:
                seg = crush(filt(noise(ln, int(r.integers(1e6))), "lowpass", 3000) * 3, 3)
            seg = seg * (0.4 + 0.6 * r.random())
            seg[:30] *= np.linspace(0, 1, 30)
            seg[-30:] *= np.linspace(1, 0, 30)
            place(y, seg, at)
        at += ln
    return filt(y, "lowpass", 9000)


@sound("glitch", "glitch-digital-2", "Short, harsh glitch hit. A hard cut on a 'wrong' moment.")
def _():
    d = 0.2
    y = 0.6 * sample_hold(noise(d, 402), 22) + 0.5 * buzz(d, 110, 403)
    y = crush(y, 3) * env_exp(d, 0.06, 0.0005)
    y += 0.4 * body(d, 160, 60, 0.02, 0.05)
    return filt(y, "lowpass", 8000)


def grain_stutter(grain, reps, lens):
    out = []
    for k in range(reps):
        g = grain[: int(SR * lens[k])].copy()
        f = min(48, len(g) // 4)
        g[:f] *= np.linspace(0, 1, f)
        g[-f:] *= np.linspace(1, 0, f)
        out.append(g)
        out.append(np.zeros(int(SR * 0.006)))
    return np.concatenate(out)


@sound("glitch", "glitch-stutter-1", "Repeating stutter. A buffering video, a word repeating.")
def _():
    d = 0.06
    grain = 0.6 * buzz(d, 147, 404) + 0.7 * filt(noise(d, 405), "bandpass", [300, 4000]) + body(d, 170, 80, 0.01, 0.03)
    return grain_stutter(grain, 8, [0.055] * 8) * np.linspace(1, 0.6, 1)[0]


@sound("glitch", "glitch-stutter-2", "Stutter that speeds up (tape roll). Rewinding, 'wait, what?'.")
def _():
    d = 0.07
    grain = 0.5 * buzz(d, 98, 406) + 0.8 * filt(noise(d, 407), "bandpass", [400, 5000]) + body(d, 200, 70, 0.012, 0.035)
    lens = list(np.geomspace(0.065, 0.02, 10))
    return grain_stutter(grain, 10, lens)


@sound("glitch", "glitch-data-1", "Data chatter. Loading, hacking, numbers scrolling.")
def _():
    r = rng(408)
    d = 0.6
    y = np.zeros(int(SR * d))
    at = 0.0
    while at < d - 0.012:
        ln = 0.008 + 0.014 * r.random()
        f = 300 + 2200 * r.random()
        seg = 0.35 * buzz(ln, f, int(r.integers(1e6))) + 0.4 * sample_hold(noise(ln, int(r.integers(1e6))), int(3 + r.integers(20)))
        seg *= (0.3 + 0.7 * r.random()) * (r.random() < 0.85)
        seg[:12] *= np.linspace(0, 1, 12)
        seg[-12:] *= np.linspace(1, 0, 12)
        place(y, seg, at)
        at += ln
    return filt(y, "lowpass", 8000) * bell(d, 0.3, 0.6)


@sound("glitch", "glitch-data-2", "Short data blip burst. A file arriving, a stat updating.")
def _():
    r = rng(409)
    d = 0.25
    y = np.zeros(int(SR * d))
    at = 0.0
    while at < d - 0.01:
        ln = 0.006 + 0.01 * r.random()
        seg = crush(sample_hold(noise(ln, int(r.integers(1e6))), int(2 + r.integers(12))), 2) * (0.4 + 0.6 * r.random())
        seg[:10] *= np.linspace(0, 1, 10)
        seg[-10:] *= np.linspace(1, 0, 10)
        place(y, seg, at)
        at += ln + 0.006 * r.random()
    return filt(y, "bandpass", [200, 7000]) * env_exp(d, 0.12, 0.001)


@sound("glitch", "glitch-burst", "Glitch into a thump. A hard cut that also lands a hit.")
def _():
    d = 0.4
    y = pad(crush(sample_hold(noise(0.09, 410), 18), 3) * 0.5, d)
    place(y, buzz(0.05, 73, 411) * 0.5, 0.03)
    place(y, np.tanh(2 * body(0.3, 150, 50, 0.03, 0.08)), 0.09)
    return filt(y, "lowpass", 9000)


# ---------------------------------------------------------------- cartoon/
def spring(d, f, depth, rate, seed, tau=0.25):
    t = T(d)
    dep = depth * np.exp(-t / 0.18)
    fi = f * (1 + dep * np.sin(2 * np.pi * rate * t))
    ph = 2 * np.pi * np.cumsum(fi) / SR
    y = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.18 * np.sin(3 * ph)
    y *= env_exp(d, tau, 0.002)
    y += 0.25 * click(seed, 500, 3000, 0.003, d)
    return y


@sound("cartoon", "boing-1", "Spring boing. A bounce, a jump, a silly reaction.")
def _():
    return np.tanh(1.3 * spring(0.6, 165, 0.32, 13, 501))


@sound("cartoon", "boing-2", "Small, quick boing. A little hop, a head bob.")
def _():
    return np.tanh(1.3 * spring(0.35, 210, 0.25, 18, 502, tau=0.12))


@sound("cartoon", "squash-1", "Soft squish. A character getting squashed, jelly, mud.")
def _():
    d = 0.32
    t = T(d)
    am = 0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 26 * t)) ** 2
    y = filt(noise(d, 503), "bandpass", [200, 1500]) * am * env_exp(d, 0.07, 0.004) * 1.6
    y += body(d, 220, 80, 0.04, 0.06)
    return np.tanh(1.5 * y)


@sound("cartoon", "squash-2", "Wet splat. Something hitting a wall, a pie in the face.")
def _():
    d = 0.4
    y = filt(noise(d, 504), "bandpass", [300, 2500]) * env_exp(d, 0.045, 0.001) * 1.5
    y += 0.6 * crackle(d, 505, 30, 0.12, 400, 2500)
    y += 0.9 * body(d, 180, 60, 0.03, 0.07)
    return np.tanh(1.8 * y)


def ratchet(d, seed, r0, r1, lo, hi):
    r = rng(seed)
    y = np.zeros(int(SR * d))
    at = 0.0
    while at < d - 0.01:
        x = at / d
        rate = r0 + (r1 - r0) * x
        place(y, click(int(r.integers(1e6)), lo, hi, 0.0012, 0.008), at, 0.6 + 0.4 * r.random())
        at += 1.0 / rate
    return y


@sound("cartoon", "zip-1", "Zipper zip. Zipping a bag shut, 'sealed', 'done'.")
def _():
    d = 0.28
    y = ratchet(d, 506, 90, 260, 1000, 5000) * bell(d, 0.5, 0.8)
    y += 0.3 * filt(noise(d, 507), "bandpass", [1500, 5000]) * bell(d, 0.5, 1.5)
    return y


@sound("cartoon", "zip-2", "Speedy zip-away. A character dashing off screen.")
def _():
    d = 0.16
    y = whoosh_core(d, 508, 600, 3000, 0.35, q=0.8, rumble=0.3, p=1.5)
    y += 0.5 * ratchet(d, 509, 200, 120, 800, 4000) * bell(d, 0.35, 1)
    return whoosh_st(y, 11, -0.9)


@sound("cartoon", "zip-3", "Short zip-in. Something zipping into frame and stopping.")
def _():
    d = 0.2
    y = whoosh_core(d, 510, 500, 2500, 0.8, q=0.8, rumble=0.3, p=2)
    y = place(pad(y, 0.26), switch_click(511, 500, 0.9), 0.185)
    return whoosh_st(y, 12, 0.8)


@sound("cartoon", "thump-1", "Cartoon thump with a little bounce. Landing on the ground.")
def _():
    d = 0.5
    y = pad(np.tanh(2 * body(0.3, 140, 55, 0.03, 0.07)), d)
    place(y, np.tanh(2 * body(0.2, 150, 70, 0.02, 0.04)), 0.13, 0.35)
    place(y, filt(noise(0.06, 512), "lowpass", 900) * env_exp(0.06, 0.012), 0, 0.6)
    return y


@sound("cartoon", "thump-2", "Big heavy cartoon thump. Something big falling over.")
def _():
    d = 0.7
    y = np.tanh(2.4 * (body(d, 120, 40, 0.05, 0.14) + 0.4 * room(d, 513, 600, 0.08, 0.002) * 3))
    return y


# ---------------------------------------------------------------- transition/
@sound("transition", "hit-stop-duck-1", "Hit-stop: a hard hit, then everything goes muffled. Freeze frames.")
def _():
    d = 0.9
    hit = np.tanh(2.6 * (body(d, 170, 50, 0.03, 0.09) + 0.7 * filt(noise(d, 601), "bandpass", [600, 5000]) * env_exp(d, 0.012, 0.0002)))
    t = T(d)
    lp_cut = 4000 * np.exp(-t / 0.025) + 250
    tail = svf_bp(noise(d, 602), lp_cut, 0.5) * env_exp(d, 0.3, 0.01) * 0.35
    tail += 0.5 * filt(noise(d, 603), "lowpass", 120) * env_exp(d, 0.35, 0.02) * 3
    return widen(hit + tail, 13, 0.2)


@sound("transition", "hit-stop-duck-2", "Shorter hit-stop with a low tape-stop drop. Impact frames.")
def _():
    d = 0.7
    hit = np.tanh(2.4 * (body(d, 200, 60, 0.02, 0.07) + 0.6 * click(604, 1000, 7000, 0.003, d)))
    stop = drop_sine(d, 110, 25, 0.15) * env_exp(d, 0.22, 0.03) * 0.6
    stop = np.tanh(2 * stop)
    return widen(hit + stop, 14, 0.2)


def dot_wipe(seed, n, d, direction):
    r = rng(seed)
    y = pad(np.zeros(1), d + 0.08)
    pos = np.zeros_like(y)
    for k in range(n):
        at = d * (k / n) ** 0.85
        f = [560, 620, 700, 600, 660, 740, 580, 680][k % 8]
        place(y, knock(f, 0.008, int(r.integers(1e6)), d=0.05, tick=0.5), at, 0.6 + 0.4 * r.random())
    y += 0.35 * whoosh_core(len(y) / SR, seed + 1, 800, 3000, 0.5, q=0.6, rumble=0)
    return pan(y, np.linspace(-0.8 * direction, 0.8 * direction, len(y)))


@sound("transition", "dot-wipe-1", "Dots popping across the screen in a wipe. Grid or dot transitions.")
def _():
    return dot_wipe(605, 8, 0.36, 1)


@sound("transition", "dot-wipe-2", "Shorter dot wipe the other way. Wiping back.")
def _():
    return dot_wipe(606, 6, 0.24, -1)


def paper(d, seed, flap_at):
    r = rng(seed)
    t = T(d)
    n = noise(d, seed)
    crinkle = np.zeros_like(t)
    for _ in range(int(d * 140)):
        place(crinkle, np.exp(-np.arange(int(SR * 0.004)) / (SR * 0.001)), d * r.random(), 0.5 + r.random())
    am = 0.25 + np.clip(filt(crinkle, "lowpass", 300) * 6, 0, 1.5)
    y = filt(n, "bandpass", [1200, 7000]) * am * bell(d, 0.55, 1.4)
    y += 0.3 * filt(noise(d, seed + 1), "bandpass", [300, 1500]) * bell(d, 0.6, 1.4)
    place(y, filt(noise(0.05, seed + 2), "lowpass", 1200) * env_exp(0.05, 0.01) * 0.8, flap_at)
    return y


@sound("transition", "page-turn-1", "Page turn. Next chapter, next step, a book or notebook look.")
def _():
    return whoosh_st(paper(0.45, 607, 0.38), 15, 0.6)


@sound("transition", "page-turn-2", "Quick page flick. A fast flip between two paper scenes.")
def _():
    return whoosh_st(paper(0.22, 608, 0.17), 16, -0.6)


@sound("transition", "page-flip-fast", "Riffling several pages. Flipping through a timeline or history.")
def _():
    y = pad(np.zeros(1), 0.6)
    for k in range(5):
        place(y, paper(0.14, 609 + k * 3, 0.11), k * 0.09, 0.7 + 0.06 * k)
    return whoosh_st(y, 17, 0.5)


# ---------------------------------------------------------------- run
def main():
    only = os.environ.get("ONLY")
    for name, (folder, fn, _use) in SOUNDS.items():
        if only and name != only:
            continue
        x = fn()
        st = finish(x)
        os.makedirs(os.path.join(OUT, folder), exist_ok=True)
        write_wav24(os.path.join(OUT, folder, name + ".wav"), st)
        print(f"{folder}/{name}.wav  {len(st) / SR:.2f}s  {st.shape[1]}ch")
    print(f"{len(SOUNDS)} sounds")


if __name__ == "__main__":
    main()
