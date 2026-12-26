"""Transcribe the finished mix, music and all, and report any spoken line that no longer comes through. mixwords.py MIX [say.json]"""
import sys,os,re,json,difflib,subprocess; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lines import lines
from mlx_audio.stt.utils import load_model
import soundfile as sf
said=[tuple(x) for x in json.load(open(sys.argv[2])) if x[0]!='desk'] if len(sys.argv)>2 else None
subprocess.run(['ffmpeg','-v','error','-y','-i',sys.argv[1],'-vn','-ac','1','-ar','16000','/tmp/cl-mix.wav'],check=True); x,r=sf.read('/tmp/cl-mix.wav'); m=load_model("mlx-community/parakeet-tdt-0.6b-v3"); T=''
for i in range(0,len(x),r*30): sf.write('/tmp/cl-c.wav',x[max(0,i-r*8):i+r*38],r); T+=' '+m.generate('/tmp/cl-c.wav').text
n=lambda s:re.sub(r'[^a-z ]','',s.lower().replace('-',' ')).split(); H=n(T); ok=0
for a,t in said or lines:
    w=n(t); b,i=max((difflib.SequenceMatcher(None,w,H[i:i+len(w)]).ratio(),i) for i in range(len(H)))
    if b>=.8: ok+=1
    elif said or b>.5: print(round(b,2),a,t,'\n      heard:',' '.join(H[i:i+len(w)]))
print(ok,'lines came through')
