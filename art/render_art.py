#!/usr/bin/env python3
"""리버시 판과 돌 그림. 결과: art.json (webp data URI)
  felt  초록 융 판과 검은 옻칠 테두리,  jade  연옥 판과 놋쇠 테두리,  wood 호두나무,  night 남색 자개.  돌은 disc.c가 그린다."""
import base64, io, json, pathlib, subprocess, sys, tempfile, numpy as np, cv2
from PIL import Image
OUT = pathlib.Path(__file__).parent; f32 = np.float32
def noise(h, w, fy, fx, oct=4, seed=0):
    r = np.random.default_rng(seed); o = np.zeros((h, w), f32); a = 1; t = 0
    for i in range(oct):
        g = r.random((max(2, int(fy*2**i))+3, max(2, int(fx*2**i))+3)).astype(f32)
        o += a*cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); t += a; a *= .5
    return o/t
def mix(a, b, t): t = np.asarray(t, f32); t = t[..., None] if t.ndim == 2 else t; return a*(1-t)+b*t
def col(h): return np.array([int(h[i:i+2], 16)/255 for i in (1, 3, 5)], f32)**2.2
def srgb(a): return (np.clip(a, 0, 1)**(1/2.2)*255+.5).astype(np.uint8)
def uri(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()

# ───────── 돌 ─────────
def discs(jade):
    N = 184; exe = tempfile.mktemp(); subprocess.check_call(['gcc', '-O3', '-ffast-math', '-march=native', '-o', exe, OUT/'disc.c', '-lm'])
    a = np.frombuffer(subprocess.check_output([exe]+(['j'] if jade else [])), np.uint8).reshape(-1, N, N, 4)
    sheet = np.zeros((9*N, 11*N, 4), np.uint8); i = 0
    for r in range(9):
        for k in range(11 if r else 2): sheet[r*N:r*N+N, k*N:k*N+N] = a[i]; i += 1
    return Image.fromarray(sheet, 'RGBA')

# ───────── 판 (단위 1000×1030, 아래 30은 옆면. 칸은 72부터 107씩) ─────────
K = 1.6; W, Hh = int(1000*K), int(1030*K); T = 1000; M, C = 72, 107
y, x = np.mgrid[0:Hh, 0:W].astype(f32)/K
edge = np.minimum.reduce([x, 1000-x, y, T-y]); inn = np.minimum.reduce([x-M, 1000-M-x, y-M, T-M-y])   # 놀이판 안쪽까지의 거리
L = np.array([-.45, -.62, .65], f32); L /= np.linalg.norm(L)
def lit(H):
    gx, gy = cv2.Sobel(H, cv2.CV_32F, 1, 0, scale=.125), cv2.Sobel(H, cv2.CV_32F, 0, 1, scale=.125); n = np.dstack([-gx, -gy, np.ones_like(H)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    h = L+np.array([0, 0, 1]); h /= np.linalg.norm(h); return np.clip(n@L, 0, 1)/L[2], np.clip(n@h.astype(f32), 0, 1)
fx, fy = np.abs((x-M+C/2) % C-C/2), np.abs((y-M+C/2) % C-C/2); gx, gy = (x-M)/C, (y-M)/C
grid = np.where(inn > -2, np.minimum(fx, fy), 99)                                    # 가장 가까운 줄까지
dots = np.minimum.reduce([np.hypot(x-M-C*a, y-M-C*b) for a in (2, 6) for b in (2, 6)])
blur = lambda a, s: cv2.GaussianBlur(a.astype(f32), (0, 0), s*K)
def build(play, frame, rim, side, line, groove, bev, metal):
    # 테두리는 솟고, 놀이판은 그 안에 내려앉는다
    fr = np.clip(-inn/7, 0, 1); H = (fr*fr*(3-2*fr))*9*K+bev*(1-(1-np.clip(edge/11, 0, 1))**2)*10*K
    gv = np.clip(1-grid/groove, 0, 1); H = H-gv*1.3*K; d, s = lit(blur(H, .5))
    c = mix(play, frame, np.clip((-inn-2)*2, 0, 1)); band = np.clip(1.7-abs(inn+12), 0, 1); c = mix(c, np.broadcast_to(rim, c.shape), band*(inn > -14))
    c = mix(c, np.broadcast_to(line, c.shape), np.clip((groove*.62-grid)*K+.5, 0, 1)*.92); c = mix(c, np.broadcast_to(line, c.shape), np.clip((6.2-dots)*K+.5, 0, 1))
    sh = blur((inn < 0) & (y < T), 7); sh = np.roll(sh, (int(7*K), int(5*K)), (0, 1)); ao = 1-.55*np.clip(sh*1.5, 0, 1)*(inn > 0)
    glow = np.exp(-(((x-330)/640)**2+((y-250)/560)**2))
    rgb = c*(.42+.58*d)[..., None]*ao[..., None]*(.86+.24*glow)[..., None]+((metal*s**40+.16*metal*s**7)*(inn < 0))[..., None]*(rim*.7+.3)
    f = np.clip((y-T)/30, 0, 1); sd = side*(.9-.6*f)[..., None]*(1-.6*np.exp(-(y-T)/2.2))[..., None]; rgb = np.where((y >= T)[..., None], sd, rgb)
    r0 = 20; ax, ay = np.minimum(x, 1000-x), np.minimum(y, 1030-y); al = np.where((ax < r0) & (ay < r0), np.clip((r0-np.hypot(r0-ax, r0-ay))*K+.5, 0, 1), 1)
    return Image.fromarray(np.dstack([srgb(rgb), (al*255).astype(np.uint8)]), 'RGBA')
def felt():
    # 융: 짧은 털이 결마다 다르게 눕는다
    r = np.random.default_rng(3); g = r.standard_normal((Hh, W)).astype(f32); a = cv2.GaussianBlur(g, (0, 0), .7)-cv2.GaussianBlur(g, (0, 0), 2.6)
    k = np.zeros((13, 13), f32); cv2.line(k, (2, 11), (10, 1), 1, 1); hair = cv2.filter2D(g, -1, k/k.sum()); cl = noise(Hh, W, 7, 7, 4, 5)
    v = .97+.20*a/a.std()*.35+.10*hair/hair.std()*.5+.16*(cl-.5)
    play = mix(np.broadcast_to(col('#17804a'), (Hh, W, 3)), np.broadcast_to(col('#23985a'), (Hh, W, 3)), np.clip(cl*1.5-.25, 0, 1))*v[..., None]
    lac = np.broadcast_to(col('#171211'), (Hh, W, 3))*(.8+.5*noise(Hh, W, 3, 3, 4, 8))[..., None]
    return build(play, lac, col('#d9a43a'), col('#2b211d'), col('#0a3a20'), 2.6, 1, .55)
def jade():
    n1 = noise(Hh, W, 2.2, 3, 5, 61); wx = (noise(Hh, W, 3, 3, 4, 62)-.5)*420; vein = np.abs(np.sin((x*.55+y*.9+wx)/64)); cloud = noise(Hh, W, 6, 9, 5, 64)
    c = mix(np.broadcast_to(col('#78b394'), (Hh, W, 3)), np.broadcast_to(col('#a9d3b6'), (Hh, W, 3)), np.clip(n1*2.1-.55, 0, 1))
    c = mix(c, np.broadcast_to(col('#dcecdc'), (Hh, W, 3)), np.clip(1-vein*7, 0, 1)*np.clip(cloud*2.4-.8, 0, 1)*.6); c = mix(c, np.broadcast_to(col('#4e8f70'), (Hh, W, 3)), np.clip(cloud*3-1.75, 0, 1)*.5)
    br = np.random.default_rng(9).standard_normal((Hh, W)).astype(f32); br = cv2.blur(br, (61, 1))+cv2.blur(br, (1, 61)); br = 1+.10*br/br.std()*.6
    brass = np.broadcast_to(col('#b98636'), (Hh, W, 3))*br[..., None]
    return build(c, brass, col('#4a2f10'), col('#6d4c1d'), col('#2f5f48'), 2.2, 1, .5)
def wood():
    # 호두나무 판: 길게 흐르는 나이테와 짧은 물관
    wv = (noise(Hh, W, 2, 1.4, 4, 21)-.5)*150; ring = np.sin((x*1.0+wv)/13)*.5+.5; fine = noise(Hh, W, 3, 260, 3, 22); pore = np.random.default_rng(5).standard_normal((Hh, W)).astype(f32); pore = cv2.blur(pore, (1, 47)); pore = np.clip(pore/pore.std()-1.7, 0, 1)
    c = mix(np.broadcast_to(col('#b97f45'), (Hh, W, 3)), np.broadcast_to(col('#dba968'), (Hh, W, 3)), ring*.75+.25*fine); c = mix(c, np.broadcast_to(col('#8a5527'), (Hh, W, 3)), pore*.55)*(.86+.28*noise(Hh, W, 2, 2, 3, 23))[..., None]
    fr = mix(np.broadcast_to(col('#4a2a17'), (Hh, W, 3)), np.broadcast_to(col('#6d4123'), (Hh, W, 3)), ring*.7+.3*fine)
    return build(c, fr, col('#d8b070'), col('#341c0e'), col('#4d2a10'), 2.4, 1, .28)
def night():
    # 남색 옻칠에 자개 가루: 은하수처럼 비스듬히 흐른다
    r = np.random.default_rng(12); n1 = noise(Hh, W, 3, 3, 5, 31); band = np.exp(-(((x*.8-y*.75+90*(n1-.5)*4)/230)**2)); c = mix(np.broadcast_to(col('#1c3f78'), (Hh, W, 3)), np.broadcast_to(col('#3a69a8'), (Hh, W, 3)), np.clip(band*.8+n1*.4-.15, 0, 1))
    st = np.zeros((Hh, W, 3), f32); k = 2600; X, Y = r.integers(0, W, k), r.integers(0, Hh, k); keep = r.random(k) < .12+.88*band[Y, X]
    for a, b, z, h in zip(X[keep], Y[keep], r.random(k)[keep]**5, r.random(k)[keep]):
        q = np.array([.75+.5*h, 1.0, 1.25-.4*h], f32)*(.10+.75*z); cv2.circle(st, (int(a), int(b)), 1+int(z*2.6), tuple(float(v) for v in q), -1, cv2.LINE_AA)
    c = c+cv2.GaussianBlur(st, (0, 0), .7)*.8
    lac = np.broadcast_to(col('#10131f'), (Hh, W, 3))*(.8+.5*noise(Hh, W, 3, 3, 4, 8))[..., None]
    return build(c, lac, col('#c9d6e8'), col('#141826'), col('#0c1f42'), 2.4, 1, .6)
art = {'felt': {'board': uri(felt(), 82), 'disc': uri(discs(0), 84)}, 'jade': {'board': uri(jade(), 82), 'disc': uri(discs(1), 84)}, 'wood': {'board': uri(wood(), 80)}, 'night': {'board': uri(night(), 78)}}
(OUT/'art.json').write_text(json.dumps(art)); N = 184
for k, v in art.items():
    v.setdefault('disc', art['jade' if k == 'night' else 'felt']['disc'])
    print(k, *[len(z)//1024 for z in v.values()], 'KB'); dec = lambda u: Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
    b, s = dec(v['board']), dec(v['disc'])
    if len(sys.argv) > 1:
        q = int(N*K*107*.43/70)
        for i in range(30):
            r, c = (0, i % 2) if i < 12 else (1+i % 8, (i*3) % 11); p = s.crop((c*N, r*N, c*N+N, r*N+N)).resize((q, q), Image.LANCZOS); X, Y = i % 8, i//8+1; b.alpha_composite(p, (int((M+C*(X+.5))*K-q/2), int((M+C*(Y+.5))*K-q/2)))
        b.save(sys.argv[1]+k+'.png')
