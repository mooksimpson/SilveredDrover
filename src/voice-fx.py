import numpy as np,soundfile as sf,subprocess,os,librosa
from scipy.signal import butter,sosfiltfilt,sosfilt,fftconvolve
from asr import T
SR=44100
subprocess.run('ffmpeg -y -v error -i mine/full.wav -af highpass=f=85,afftdn=nr=14:nf=-48 mine/clean.wav',shell=True,check=True)
x,_=sf.read('mine/clean.wav')
st=dict(beaut=1.326,pearler=3.788,ripper=5.918,beauty=8.07,sheep1=10.45,sheep2=12.16,sheep3=14.437,sheep4=16.90,horse1=19.0,horse2=21.6,cow1=24.11,cow2=26.49,fox1=28.62,fox2=30.786,cracker=33.21,again=36.08,slow=38.40,crack=42.42)
env=lambda s:np.sqrt(np.convolve(s**2,np.ones(1323)/1323,'same')+1e-12)
ks=list(st);cl={}
for i,k in enumerate(ks):
    a=int((st[k]-.09)*SR);b=int(((st[ks[i+1]]-.35) if i+1<len(ks) else 44.4)*SR);s=x[a:b].copy();e=env(s);n=np.where(e>np.percentile(e,97)*.05)[0]
    g=np.where(np.diff(n)>.4*SR)[0];g=[j for j in g if n[j]>.4*SR];end=n[g[0]] if g else n[-1];s=s[:end+int(.1*SR)]
    f=int(.09*SR);s[-f:]*=np.linspace(1,0,f)**2;s[:500]*=np.linspace(0,1,500);cl[k]=s
d=cl['cracker'][:int(.695*SR)].copy();f=int(.05*SR);d[-f:]*=np.linspace(1,0,f);cl['dusk']=d
m=librosa.load('out/more.mp3' if os.path.exists('out/more.mp3') else '/home/claude/lurker/dist/audio/voice/more.mp3',sr=SR)[0].astype('float64');cl['more']=m
rng=np.random.default_rng(4)
def ir(sec,lo,hi,seed):
    r=np.random.default_rng(seed);n=int(sec*SR);t=np.arange(n)/SR;w=r.standard_normal(n)*np.exp(-t*6.9/sec)*(1-np.exp(-t/.02));w=sosfilt(butter(2,[lo,hi],'bp',fs=SR,output='sos'),w);return w/np.sqrt((w**2).sum())
IL,IR=ir(2.3,220,3000,1),ir(2.3,220,3000,2);PRE=.42;TAIL=1.9
os.makedirs('mine/out',exist_ok=True)
def pad(s,a,n):
    o=np.zeros(n);o[a:a+len(s)]=s[:max(0,n-a)];return o
for k,s in cl.items():
    s=s/np.sqrt(np.mean(s[env(s)>env(s).max()*.1]**2))*.12;s=np.tanh(s*1.6)/1.6
    low=librosa.effects.pitch_shift(s,sr=SR,n_steps=-1.2);oct=sosfilt(butter(2,900,'lp',fs=SR,output='sos'),librosa.effects.pitch_shift(s,sr=SR,n_steps=-12))
    n=int((PRE+TAIL)*SR)+len(s);p=int(PRE*SR);dry=pad(low,p,n);sub=pad(oct,p+int(.018*SR),n)
    # reverse swell: the word's own reverb, backwards, breathing in before it
    head=s[:int(.35*SR)];out=[]
    for ch,I in enumerate((IL,IR)):
        rv=fftconvolve(head[::-1],I)[:p+int(.2*SR)][::-1]*np.linspace(0,1,p+int(.2*SR))**2*np.minimum(1,np.linspace(6,0,p+int(.2*SR)))
        wet=fftconvolve(dry+sub*.3,I)[:n]
        th=np.arange(n)/SR;dl=(.017+.004*np.sin(2*np.pi*.7*th+ch*1.7))*SR;ch2=np.interp(np.arange(n)-dl,np.arange(n),dry)
        o=dry*1.0+ch2*.16+sub*.2+wet*.23+pad(rv,0,n)*.36
        ec=np.zeros(n);q=int((.31+.05*ch)*SR);ec[q:]=wet[:-q]*.09;out.append(o+ec)
    y=np.stack(out,1);f=int(.7*SR);y[-f:]*=(np.linspace(1,0,f)**1.5)[:,None];y*=.89/np.abs(y).max()
    sf.write(f'mine/out/{k}.wav',y,SR);subprocess.run(f'ffmpeg -y -v error -i mine/out/{k}.wav -c:a libmp3lame -b:a 112k mine/out/{k}.mp3',shell=True,check=True)
    r=np.sqrt((y**2).mean());print(k,'cut',round(len(s)/SR,2),'out',round(n/SR,2),'rms',round(r,3),'|',T(np.pad(s,(3000,15000)).astype('float32'),SR),'|',T(y.mean(1).astype('float32'),SR))
