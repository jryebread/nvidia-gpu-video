"""Word timings for the voiceover without a speech model: the script's clauses are pinned to the
recording's pauses, then each clause is force-aligned with a small HMM over sound classes
(vowel, sibilant, weak fricative, sonorant, stop) trained on this recording. usage: align.py vo16.wav out.json
A real transcript with word times can replace out.json; nothing else has to change."""
import sys, json, wave, numpy as np
w=wave.open(sys.argv[1]); x=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768; sr=w.getframerate()
C=[(0.0,1.79,"This is one pixel on your screen,"),(1.96,4.51,"this is the GPU that controls 8 million of them,"),(4.78,5.92,"but how do you build one?"),
(6.33,8.08,"Start with one tiny calculator,"),(8.29,10.0,"it works out the color of one pixel,"),(10.26,10.87,"that's a core,"),
(11.20,15.15,"but your screen has 8 million pixels, and they change 60 times a second,"),(15.47,17.94,"so you copy that core 20,000 times,"),(18.18,19.28,"that's the GPU chip,"),
(19.75,21.12,"but now they're all waiting for data,"),(21.32,23.73,"it's like 20,000 painters sharing one bucket,"),(24.10,25.78,"so you surround the chip with memory,"),(25.91,27.62,"and give every side its own supply,"),(27.86,28.65,"that's the VRAM,"),
(29.10,32.01,"but the chip runs on about one volt, and your wall would fry it,"),(32.20,34.63,"so you line up rows of tiny power converters,"),(34.83,35.81,"that's the VRM,"),
(36.18,38.52,"but now you've got a space heater the size of a cracker,"),(38.83,42.91,"so you press on a hollow copper plate, with liquid inside that boils the heat away,"),(43.23,44.34,"that's the vapor chamber,"),
(44.79,46.48,"but that heat still needs somewhere to go,"),(46.68,49.38,"so you add metal fins, and fans to blast it out,"),(49.71,50.80,"that's the graphics card,"),
(51.23,53.40,"but even that's too slow for the best-looking games,"),(53.60,54.50,"so it cheats,"),(54.83,58.18,"it draws one pixel, and AI guesses the next 15,"),(58.48,59.66,"that's DLSS,"),
(60.04,62.25,"and the top one costs about 2,000 dollars,"),(62.51,63.32,"that's Nvidia,"),(63.74,64.18,"all that,"),(64.46,66.29,"just to light up something this small.")]
P=dict(l.split() for l in """this FVS
is VS
one NVN
pixel PVPSVN
on VN
your NVN
screen SPNVN
the FV
gpu BVVPVVNVV
that FVP
controls PVNPNVNS
8 VVP
million NVNNVN
of VF
them FVN
but BVP
how FVV
do BVV
you NVV
build BVNB
start SPVNP
with NVF
tiny PVVNV
calculator PVNPNVNVVPVN
it VP
works NVNPS
out VVP
color PVNVN
thats FVPS
a V
core PVVN
has FVS
pixels PVPSVNS
and VNB
they FVV
change SVVNS
60 SVPSPV
times PVVNS
second SVPVNB
so SVV
copy PVVPV
20000 PNVNPVFVVSVNB
chip SVP
now NVV
theyre FVVN
all VVN
waiting NVVPVN
for FVN
data BVVPV
its VPS
like NVVP
painters PVVNPVNS
sharing SVNVN
bucket BVPVP
surround SVNVVNB
memory NVNVNV
give BVF
every VFNV
side SVVB
own VVN
supply SVPNVV
vram FVVNVN
runs NVNS
about VBVVP
volt FVNP
wall NVVN
would NVB
fry FNVV
line NVVN
up VP
rows NVVS
power PVVVN
converters PVNFVNPVNS
vrm FVVVVNVN
youve NVF
got BVP
space SPVVS
heater FVVPVN
size SVVS
cracker PNVPVN
press PNVS
hollow FVNVV
copper PVPVN
plate PNVVP
liquid NVPNVB
inside VNSVVB
boils BVVNS
heat FVVP
away VNVV
vapor FVVPVN
chamber SVVNBVN
still SPVN
needs NVVBS
somewhere SVNNVN
to PV
go BVV
add VB
metal NVPVN
fins FVNS
fans FVNS
blast BNVSP
graphics BNVFVPS
card PVNB
even VVFVN
too PVV
slow SNVV
best BVSP
looking NVPVN
games BVVNS
cheats SVVPS
draws BNVVS
ai VVVV
guesses BVSVS
next NVPSP
15 FVFPVVN
dlss BVVVNVSVS
top PVP
costs PVSPS
2000 PVVFVVSVNB
dollars BVNVNS
nvidia VNFVVBVV
just SVSP
light NVVP
something SVNFVN
small SNVVN""".splitlines())
key=lambda s:''.join(c for c in s.lower() if c.isalnum())
hop=sr//100; win=int(.025*sr); n=(len(x)-win)//hop
F=np.fft.rfftfreq(512,1/sr); W=np.hanning(win); S=np.array([np.abs(np.fft.rfft(x[i*hop:i*hop+win]*W,512))**2 for i in range(n)])+1e-10
b=lambda a,c:np.log(S[:,(F>=a)&(F<c)].sum(1))
feat=np.stack([np.log(S.sum(1)),b(80,400)-b(400,1200),b(400,1200)-b(1200,3000),b(3500,8000)-b(100,1500),b(5000,8000)-b(2000,4000)],1)
feat=np.concatenate([feat,np.gradient(feat[:,:1],axis=0)*3],1); feat=(feat-feat.mean(0))/feat.std(0)
MIN=dict(V=3,S=5,F=2,N=2,P=2,B=2)
def seqs(t):
  out=[]
  for i,wd in enumerate(t.split()):
    if '-' in wd: out+=[(i,c) for p in wd.split('-') for c in P[key(p)]]
    else: out+=[(i,c) for c in P[key(wd)]]
  return out
def vit(a,z,ph,M):
  T=z-a; cost=np.stack([((feat[a:z]-M[c][0])**2/M[c][1]+np.log(M[c][1])).sum(1)/2 for _,c in ph]) ; cs=np.concatenate([np.zeros((len(ph),1)),np.cumsum(cost,1)],1)
  N=len(ph); D=np.full((N+1,T+1),1e18); B=np.zeros((N+1,T+1),int); D[0,0]=0; mean=T/N
  for i in range(N):
    m=MIN[ph[i][1]]; m=min(m,max(1,int(mean*.6)))
    for t in range(m,T+1):
      s=np.arange(max(0,t-40),t-m+1); d=t-s
      v=D[i,s]+cs[i,t]-cs[i,s]+1.5*(np.log(d/mean))**2*1.5
      k=v.argmin(); D[i+1,t]=v[k]; B[i+1,t]=s[k]
  t=T; e=[]
  for i in range(N,0,-1): e.append((B[i,t],t)); t=B[i,t]
  return e[::-1],D[N,T]
segs=[(int(a*100),min(n,int(z*100)),seqs(t)) for a,z,t in C]
al=[[(int(j*(z-a)/len(p)),int((j+1)*(z-a)/len(p))) for j in range(len(p))] for a,z,p in segs]
for it in range(12):
  G={c:[] for c in 'VSFNPB'}
  for (a,z,p),e in zip(segs,al):
    for (_,c),(s,t) in zip(p,e): G[c].append(feat[a+s:a+t])
  M={}
  for c,v in G.items(): v=np.concatenate(v); M[c]=(v.mean(0),v.var(0)+.08)
  if it==0: # nudge classes the right way round
    M['S'][0][3]+=1.5; M['V'][0][0]+=.6; M['P'][0][0]-=.8; M['B'][0][0]-=.4; M['N'][0][3]-=.3; M['F'][0][0]-=.4
  r=[vit(a,z,p,M) for a,z,p in segs]; al=[q[0] for q in r]
out=[]
for (a,z,p),e,(_,_,t) in zip(segs,al,C):
  for i,wd in enumerate(t.split()):
    k=[e[j] for j in range(len(p)) if p[j][0]==i]; out.append(dict(w=wd,s=round((a+k[0][0])/100,2),e=round((a+k[-1][1])/100,2)))
json.dump(out,open(sys.argv[2],'w'),indent=0)
print({c:np.round(m[0],1).tolist() for c,m in M.items()})
print(' '.join(f"{o['w']}@{o['s']:.2f}" for o in out))
