"""The soundtrack: the voiceover up front, effects placed on the same moments that move the picture.
usage: python3 audio/mix.py [voice.mp3]   writes public/mix.wav (and .m4a), plus audio/stems/{voice,effects}.wav
Effects are the CC0 Freesound recordings in this repo's video-edit skill, plus tones synthesised here."""
import json, sys, subprocess, os, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR=48000; here=os.path.dirname(os.path.abspath(__file__)); E=json.load(open(f'{here}/events.json')); END=E['END']; N=int(END*SR); rng=np.random.default_rng(7); SFX=next(d for d in (f'{here}/sfx',f'{here}/../../../skills/video-edit/assets/sfx') if os.path.isdir(d))
def load(p,ch=1): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac',str(ch),'-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
db=lambda d:10**(d/20)
def filt(x,lo=None,hi=None,o=2):
    if lo: x=sosfilt(butter(o,lo,'hp',fs=SR,output='sos'),x)
    if hi: x=sosfilt(butter(o,hi,'lp',fs=SR,output='sos'),x)
    return x
C={}
def S(n):
    if n not in C: x=load(f'{SFX}/{n}.flac'); C[n]=x/np.abs(x).max()
    return C[n]
def pitch(x,r): return x if r==1 else np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x)
def onset(x): return x[max(0,int(np.argmax(np.abs(x)>.12))-int(.004*SR)):]
bus=np.zeros((N+SR*4,2)); bed=np.zeros((N+SR*4,2)); wet=np.zeros(N+SR*4)
def put(x,t,g=-12,pan=0,to=None,rev=0.12):
    i=int(t*SR); to=bus if to is None else to
    if i<0: x=x[-i:]; i=0
    n=min(len(x),len(to)-i); x=x[:n]*db(g); a=(pan+1)*np.pi/4; to[i:i+n,0]+=x*np.cos(a)*1.414; to[i:i+n,1]+=x*np.sin(a)*1.414; wet[i:i+n]+=x*rev
def fx(n,t,g=-12,r=1,pan=0,dur=None,lo=None,hi=None,at=True,rev=.12,fade=.05):
    x=S(n); x=onset(x) if at else x; x=pitch(x,r)
    if dur: x=x[:int(dur*SR)].copy(); k=min(len(x),int(fade*SR)); x[-k:]*=np.linspace(1,0,k)
    if lo or hi: x=filt(x,lo,hi)
    put(x,t,g,pan,rev=rev)
def peakat(n,t,g=-12,r=1,**k): # aligns the loudest moment (a whoosh's pass) to t
    x=pitch(S(n),r); e=np.convolve(np.abs(x),np.ones(2400)/2400,'same'); fx(n,t-e.argmax()/SR,g,r,at=False,**k)
def env(n,a,b): e=np.ones(n); k=min(n,int(a*SR)); e[:k]*=np.linspace(0,1,k)**1.5; k=min(n,int(b*SR)); e[-k:]*=np.linspace(1,0,k)**1.5; return e
def loop(n,t0,t1,g,a=.3,b=.4,r=1,lo=None,hi=None,pan=0):
    x=pitch(S(n),r); m=int((t1-t0)*SR); x=np.tile(x,int(np.ceil(m/len(x))))[:m]; put(filt(x,lo,hi)*env(m,a,b),t0,g,pan,rev=.05)
def tone(f,d,dec,g=0,harm=(1,.35,.12)): t=np.arange(int(d*SR))/SR; return sum(h*np.sin(2*np.pi*f*(i+1)*t) for i,h in enumerate(harm))*np.exp(-t/dec)*np.minimum(1,t/.003)
def noise(d): return rng.standard_normal(int(d*SR))
def sweep(t0,t1,f0,f1,g,q=.5,a=.2,b=.2,pan=0): # filtered air that rises or falls
    m=int((t1-t0)*SR); x=noise(t1-t0)[:m]; out=np.zeros(m); k=24; ed=np.linspace(0,m,k+1).astype(int); w=np.hanning(2*(ed[1]-ed[0])+2)
    for i in range(k):
        f=f0*(f1/f0)**(i/(k-1)); s=max(0,ed[i]-(ed[1]-ed[0])//2); seg=filt(x,f*(1-q*.6),min(f*(1+q),20000)); ww=np.zeros(m); L=min(len(w),m-s); ww[s:s+L]=w[:L]; out+=seg*ww
    put(out/np.abs(out).max()*env(m,a,b),t0,g,pan)
def thump(t,g,f=62,d=.35): x=np.arange(int(d*SR))/SR; put(np.sin(2*np.pi*(f*x+f*.9*.03*(1-np.exp(-x/.03))))*np.exp(-x/(d*.32)),t,g,rev=.05)
D,M,K,W,H,L=E['DESK'],E['MICRO'],E['CHIP'],E['POWER'],E['HEAT'],E['DLSS']
# 1. the pixel, the pull back, the card, the parts
put(tone(1320,1.4,.5),.0,-27); loop('electrical-hum',0,2.4,-30,.05,.8,1.5,lo=300)
peakat('whoosh-deep',2.35,-9); sweep(1.45,2.95,300,5200,-15,a=1.0,b=.35); thump(2.95,-10); fx('padlock-close',2.98,-19)
fan=lambda t0,t1,g:(loop('server-room',t0,t1,g,.4,.3,1.25,lo=160,hi=5000)); fan(2.6,5.9,-25)
peakat('whoosh-fast',5.0,-14)
for i,(d,r) in enumerate([(0,1.1),(.07,1.25),(.13,.9),(.19,1.4),(.24,1.0)]): fx('padlock-open',D['but']+.14+d,-15,r,pan=(-1)**i*.35)
sweep(5.2,6.27,700,3600,-24,a=.6,b=.1)
# 2. one core
hit=M['start']+.14; fx('screen-tap',hit,-7,.62); thump(hit,-13,90,.2); fx('glass-ting',hit,-25,1.3)
for i,k in enumerate(E['KEYS1']): fx('tile-clicks',k['t'],-15,1.15+.05*(k['k']%4),pan=(k['k']%4-1.5)*.2,dur=.07); fx('screen-tap',k['t'],-19,1.5,dur=.06)
a=M['color']-.1; b=M['px']-.02
for i,f in enumerate([523.25,659.25,783.99]): put(tone(f,.7,.16),a+(b-a)*(i+1)/3,-21,(i-1)*.4)
put(tone(1046.5,1.6,.45),M['px'],-19); fx('glass-ting',M['px'],-19,1.0)
# 3. the wall of pixels
loop('electrical-hum',M['eight']-.15,M['copy']-.05,-24,.9,.05,1.0,lo=90); sweep(M['eight']-.15,M['eight']+1.15,250,3800,-19,a=.9,b=.3)
t=M['sixty']-.05; i=0
while t<M['copy']-.08: put(filt(noise(.004),2500)*.5,t,-21,.5*np.sin(i)); t+=1/30; i+=1
for i in range(26): fx('tile-clicks',M['but']+.3+i*(M['copy']-M['but']-.4)/26,-23,1.2+.3*rng.random(),pan=rng.random()-.5,dur=.05)
# 4. copied again and again: each doubling a step higher and thicker
for i,t in enumerate(E['DOUBLINGS'][:15]):
    put(tone(196*2**(i/12*1.0*1.6),.4,.09),t,-20+i*.25,(-1)**i*.3); fx('pop-soft',t,-17,.9+i*.07,pan=(-1)**i*.3,dur=.16)
    if i>4: fx('card-riffle',t,-17+i*.35,1.0+i*.06,dur=.3,pan=(-1)**i*.5)
sweep(M['copy']+.2,M['chip']-.08,260,4200,-19,a=1.4,b=.08)
# 5. the chip lands
peakat('whoosh-fast',E['LAND']-.16,-15,1.2); fx('vault-clank',E['LAND'],-13,1.25,dur=1.1,fade=.6); thump(E['LAND'],-6); fx('padlock-close',E['LAND']+.02,-14)
for t in (K['wait']+.05,K['wait']+.5,K['wait']+.95): fx('clock-tick',t,-7,.9,dur=.25)
# 6. brushes round one bucket
for i in range(70): fx('tile-clicks',K['like']+rng.random()*2.55,-25+4*rng.random(),.55+.35*rng.random(),pan=rng.random()*1.6-.8,dur=.08)
fx('water-plunge',K['share']-.03,-10,1.15,dur=1.3,fade=.5); fx('bubbles-burst',K['share']+.1,-20,1.0,dur=.8,fade=.4)
for i in range(6): fx('pop-soft',K['share']+.72+i*.11,-25,1.7+.4*rng.random(),dur=.08)
# 7. memory
for i,t in enumerate(sorted(E['MEM'])): fx('padlock-close',t,-14,1.05+.04*(i%5),pan=[-.5,.5,0,-.3,.3][i%5],dur=.3,fade=.15); fx('relay-click',t,-18,1.2,dur=.12); thump(t,-19,95,.14)
for i,t in enumerate(E['SUPPLY']): peakat('whoosh-fast',t+.18,-18,1.35,pan=[0,.7,0,-.7][i]); put(tone([329.63,392,493.88,587.33][i],1.0,.3),t+.3,-22,[0,.6,0,-.6][i])
loop('electrical-hum',K['give'],W['wall'],-29,.8,.3,1.5,lo=250)
# 8. mains, then converters
sweep(W['wall']-.05,E['HITT']+.02,120,2600,-14,a=.5,b=.02); loop('electrical-hum',W['wall'],E['HITT']+.05,-10,.45,.03,1)
fx('electric-zap',E['HITT'],-9,1.0,dur=.8,fade=.4); fx('electric-spark-crackle',E['HITT']+.02,-13,1,dur=.75,fade=.35); thump(E['HITT'],-6)
for i,t in enumerate(sorted(E['POP'])): fx('relay-click',t+.12,-15,.85+.05*(i%6),pan=.5*np.sin(i*2.4),dur=.14); fx('screen-tap',t+.24,-20,1.1+.05*(i%4),pan=.5*np.sin(i*1.7),dur=.08)
loop('electrical-hum',W['tiny']+.1,E['TAMED']+.05,-16,.3,.15,1); loop('electrical-hum',E['TAMED'],W['end']-.05,-28,.1,.3,2,lo=300); fx('relay-click',E['TAMED'],-9,.7); put(tone(392,1.2,.4),E['TAMED']+.1,-22)
# 9. heat
loop('radio-static',H['a'],H['so'],-31,.9,.1,.8,lo=900,hi=7000); loop('electrical-hum',H['a']-.02,H['so'],-24,1.0,.1,.7,hi=500)
fx('screen-tap',E['CRL'],-7,.75); fx('rubber-stamp',E['CRL'],-17,1.3,dur=.25); loop('radio-static',E['CRL']+.03,H['so']-.02,-21,.05,.1,1.4,lo=2500)
peakat('whoosh-deep',E['PRESS']-.2,-16,1.3); fx('vault-clank',E['PRESS'],-13,.9,dur=1.2,fade=.7); thump(E['PRESS'],-7)
fx('water-plunge',H['liquid']-.1,-20,.8,dur=1,fade=.5); loop('underwater-deep',H['liquid'],E['SEAL'],-23,.5,.1,1.2)
for i in range(9): fx('bubbles-burst',H['liquid']+.8+i*.2,-19+i*.4,.85+.3*rng.random(),pan=rng.random()-.5,dur=.5,fade=.25)
loop('radio-static',H['boils'],E['SEAL'],-29,.5,.05,.6,lo=1500,hi=6000)
fx('padlock-close',E['SEAL'],-9,.8); fx('vault-clank',E['SEAL'],-14,1.05,dur=1.0,fade=.6); thump(E['SEAL'],-8)
# 10. pipes, fins, fans
fx('vault-clank',H['somewhere']+.52,-18,1.7,dur=.7,fade=.4); fx('glass-ting',H['somewhere']+.52,-22,.55)
t0,t1=E['FINS']
for i in range(40): t=t0+(t1-t0)*i/39; fx('blade-slice',t,-24+i*.12,1.5+i*.02,pan=.6*(-1)**i,dur=.09); fx('tile-clicks',t,-20,1.5+i*.02,pan=.6*(-1)**i,dur=.04)
for i,t in enumerate(E['FAND']): fx('padlock-close',t+.3,-13,.9+i*.08,pan=(i-1)*.5,dur=.4,fade=.2)
fx('vault-clank',E['SHR'],-12,1.0,dur=1.0,fade=.6); thump(E['SHR'],-7); sweep(E['SHR'],E['SHR']+1.2,400,2600,-17,a=.3,b=.7); loop('server-room',E['FAND'][0]+.3,H['end']-.02,-21,.9,.3,1.3,lo=150,hi=6000)
peakat('whoosh-deep',H['card']+.05,-13,1.15); put(tone(261.63,1.8,.6)+tone(392,1.8,.6),H['card']+.45,-23)
# 11. DLSS
t=L['a']
while t<L['so']-.05: put(filt(noise(.006),1800)*.5,t,-20,.7*np.sin(t*9)); t+=.055
sweep(L['so']-.05,L['so']+.55,3200,240,-17,a=.05,b=.4); peakat('whoosh-fast',L['so']+.2,-17,.8)
fx('glass-ting',L['one'],-15,.9); put(tone(523.25,1.2,.3),L['one'],-18)
loop('electrical-hum',L['ai'],L['n15']+.3,-23,.2,.3,2,lo=400)
for i,t in enumerate(E['GUESS']): put(tone(523.25*2**([0,2,4,7,9][i%5]/12+i//5),.4,.09),t,-23,.5*np.sin(i*2)); fx('pop-soft',t,-20,1.2+i*.03,dur=.1)
sweep(L['dlss']-.4,L['dlss']+.85,220,5200,-14,a=.6,b=.5); fx('card-riffle',L['dlss'],-10,1.2); fx('card-riffle',L['dlss']+.28,-10,1.5); peakat('whoosh-deep',L['dlss']+.4,-12); thump(L['dlss']-.02,-9); put(sum(tone(f,2.0,.7) for f in (261.63,392,523.25,659.25)),L['d2']+.3,-27)
# 12. price, then back into the pixel
peakat('whoosh-fast',D['tag']+.02,-17,.9); fx('rubber-stamp',D['tag']+.36,-16,1.2,dur=.4,fade=.2); fx('glass-ting',D['tag']+.4,-19,.75); fan(60.0,64.4,-26)
sweep(D['just']-.45,D['small']+.75,5200,260,-14,a=.35,b=.35); peakat('whoosh-deep',D['just']+.35,-10,.95); put(tone(1320,.9,.5),D['small']+.72,-25); loop('electrical-hum',D['small']+.3,END,-30,.5,.02,1.5,lo=300)
# low bed that follows the story
t=np.arange(N)/SR; root=[(0,55),(6.3,55),(11.2,49),(18.2,55),(24.1,65.4),(29.1,58.27),(36.2,49),(44.8,55),(51.2,61.74),(58.5,65.4),(60,55)]; f=np.interp(t,[a for a,_ in root],[b for _,b in root]); ph=np.cumsum(f)/SR*2*np.pi
pad=(np.sin(ph)+.5*np.sin(2*ph+.4*np.sin(t*.7))+.25*np.sin(3*ph)+.12*np.sin(4.01*ph))*(.75+.25*np.sin(t*2*np.pi*.12)); pad*=env(N,.02,.02); bed[:N,0]+=filt(pad,45,700)*db(-31); bed[:N,1]+=filt(np.roll(pad,240),45,700)*db(-31)
ir=noise(1.1)*np.exp(-np.arange(int(1.1*SR))/SR/.22); ir=filt(ir,250,6500); ir/=np.sqrt((ir**2).sum()); ir2=np.roll(ir[::1],377); w=np.stack([fftconvolve(wet,ir)[:len(bus)],fftconvolve(wet,ir2)[:len(bus)]],1)
eff=(bus+w*.55+bed)[:N]
# voice: a low cut and one gain, so its own dynamics stay
v=load(sys.argv[1] if len(sys.argv)>1 else f'{here}/vo.mp3'); v=np.pad(filt(v,75),(0,N))[:N]
lev=np.sqrt(np.convolve(v**2,np.ones(int(.03*SR))/int(.03*SR),'same')); act=lev>db(-38); vr=20*np.log10(np.sqrt((v[act]**2).mean())); v*=db(-16.3-vr)
# effects dip a little under speech, by phrase
g=np.convolve(act.astype(float),np.ones(int(.25*SR))/int(.25*SR),'same')>.15; g=np.convolve(g.astype(float),np.hanning(int(.18*SR)),'same'); g/=g.max(); lo=eff-np.stack([filt(eff[:,i],None,900) for i in (0,1)],1)
eff=eff*db(E.get('fx',5.3))-lo*db(E.get('fx',5.3))*(1-db(-6))*g[:,None]; eff*=(1-(1-db(-2.5))*g)[:,None]
mix=eff+v[:,None]
def limit(x,c=db(-1.6)):
    p=np.abs(x).max(1); k=int(.004*SR); from_=np.maximum.reduceat(np.pad(p,(0,-len(p)%k)),np.arange(0,len(p)+(-len(p)%k),k)); gr=np.minimum(1,c/np.maximum(from_,1e-9)); gr=np.minimum(gr,np.minimum(np.roll(gr,1),np.roll(gr,-1))); r=gr.copy()
    for i in range(1,len(r)): r[i]=min(gr[i],r[i-1]+(1-r[i-1])*.09)
    gg=np.interp(np.arange(len(p)),np.arange(len(r))*k+k/2,r); print('limiter max',round(20*np.log10(r.min()),1),'dB, active',round((r<.98).mean()*100,1),'%'); return np.clip(x*gg[:,None],-c,c)
os.makedirs(f'{here}/stems',exist_ok=True); w=lambda p,x:wavfile.write(p,SR,(np.clip(x,-1,1)*32767).astype('<i2'))
w(f'{here}/stems/voice.wav',v); w(f'{here}/stems/effects.wav',eff); w(f'{here}/../public/mix.wav',limit(mix)); subprocess.run(['ffmpeg','-v','error','-y','-i',f'{here}/../public/mix.wav','-c:a','aac','-b:a','256k',f'{here}/../public/mix.m4a'],check=True)
b=lambda x:20*np.log10(np.sqrt((filt(x if x.ndim==1 else x.mean(1),1000,4000)[act]**2).mean())); print('1-4 kHz, while he speaks: voice',round(b(v),1),'effects',round(b(eff),1))
