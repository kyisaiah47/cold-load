"""Stand-out of each sound over the bed, in A-weighted dB (loudest 50 ms, less the median of the 2 s before)."""
import sys,glob,os,numpy as np
def aw(f):
    f2=f*f; return (12194**2*f2*f2)/((f2+20.6**2)*np.sqrt((f2+107.7**2)*(f2+737.9**2))*(f2+12194**2)+1e-9)*1.259
def ana(p,rate):
    x=np.fromfile(p,'<f4'); X=np.fft.rfft(x); y=np.fft.irfft(X*aw(np.fft.rfftfreq(len(x),1/rate)),len(x)); n=int(rate*.05); y=y[:len(y)//n*n].reshape(-1,n); d=10*np.log10((y**2).mean(1)+1e-10); k=int(1.85/.05); return np.median(d[2:k]),d[k:].max(),np.sort(d[k:])[-20:].mean(),np.abs(x).max()
A,B=sys.argv[1:3]; print(f"{'':16}{'old stands out':>16}{'new stands out':>16}   new for 1 s   peak")
for p in sorted(glob.glob(B+'/*.f32')):
    k=os.path.basename(p); o=ana(A+'/'+k,float(open(A+'/rate').read())); n=ana(p,float(open(B+'/rate').read())); print(f"{k[:-4]:16}{o[1]-o[0]:>13.1f} dB{n[1]-n[0]:>13.1f} dB{n[2]-n[0]:>11.1f}{n[3]:>9.2f}")
