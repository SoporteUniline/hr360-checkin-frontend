import numpy as np, wave, json, sys
cfg=json.load(open(sys.argv[1])); DUR=float(cfg.get('dur',10))
M=(lambda t: t*1.6 if t<7.0625 else t-7.0625+11.3) if DUR==15 else (lambda t:t)
sr=44100; T=DUR; N=int(sr*T); L=np.zeros(N); R=np.zeros(N); rng=np.random.default_rng(3)
mid=lambda m:440*2**((m-69)/12)
def add(sig,st,pan=0,g=1):
    i=int(st*sr)
    if i>=N: return
    j=min(N,i+len(sig)); s=sig[:j-i]*g; L[i:j]+=s*(1-pan); R[i:j]+=s*(1+pan)
def pad(f,d):
    x=np.arange(int(d*sr))/sr
    w=sum(np.sin(2*np.pi*f*k*x*(1+0.0015*(k%2)))/(k**1.6) for k in range(1,6))
    return w*np.minimum(1,x/0.8)*np.minimum(1,(d-x)/0.8).clip(0)
def keys(f,d=1.6,dec=2.2):
    x=np.arange(int(d*sr))/sr
    return (np.sin(2*np.pi*f*x)+.25*np.sin(2*np.pi*2*f*x)*np.exp(-x*3))*np.minimum(1,x/.004)*np.exp(-x*dec)
def kick():
    n=int(.3*sr); x=np.arange(n)/sr; return np.sin(2*np.pi*np.cumsum(45+70*np.exp(-x*30))/sr)*np.exp(-x*9)
def lp(x,a):
    y=np.zeros_like(x); acc=0
    for i in range(len(x)): acc+=a*(x[i]-acc); y[i]=acc
    return y
# music: 100 bpm, bar=2.4s ; progression Cmaj7 Am7 Fmaj7 G
bar=2.4; prog=[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,67]]
for b in range(int(T/2.4)+1):
    st=b*bar; ch=prog[b%4]
    for i,m in enumerate(ch): add(pad(mid(m),bar+0.8),st,pan=(i-1.5)*.25,g=.045)
    add(pad(mid(ch[0]-12),bar+0.8),st,g=.06)
    for k in range(8):
        m=[ch[0],ch[2],ch[1],ch[3]][k%4]+12
        add(keys(mid(m),1.0,4),st+k*bar/8,pan=(.3 if k%2 else -.3),g=.035)
    for k in range(4):
        if True: add(kick(),st+k*bar/4,g=.18)
# sfx
def beep(f,d=.12): x=np.arange(int(d*sr))/sr; return np.sin(2*np.pi*f*x)*np.exp(-x*25)
def click(): n=int(.03*sr); return rng.standard_normal(n)*np.exp(-np.arange(n)/sr*250)*.6
def chime(base):
    out=np.zeros(int(1.2*sr))
    for k,m in enumerate([base,base+4,base+7]):
        s=keys(mid(m),1.2-k*.07,3.5); o=int(k*.07*sr); out[o:o+len(s)]+=s
    return out
def whoosh(d=.6):
    n=int(d*sr); x=lp(rng.standard_normal(n),.12); return x*np.sin(np.pi*np.arange(n)/n)**2
for c in cfg.get("clicks",[]): add(click(),M(c)+0.02,g=.5)
for k,c in enumerate(cfg.get("chimes",[])): add(chime(84+4*(k%2)),M(c),g=.20)
for c in cfg.get("beeps",[]): add(beep(1760),M(c),g=.18)
for c in cfg.get("whoosh",[]): add(whoosh(.5),M(c)-0.1,g=.3)
add(whoosh(.6),M(6.95),g=.4)
if cfg.get("ticks"):
    st,du=cfg["ticks"]; a,b=M(st),M(st+du)
    for k in range(20): add(click(),a+(b-a)*(k/20)**0.8,g=.12)
add(chime(79),M(8.8),g=.16)
mix=np.stack([L,R],1); x=np.arange(N)/sr
mix*=(np.minimum(1,x/0.4)*np.minimum(1,(T-x)/0.8).clip(0))[:,None]
mix/=np.abs(mix).max()/0.85
w=wave.open(sys.argv[2],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((mix*32767).astype('<i2').tobytes()); w.close()
