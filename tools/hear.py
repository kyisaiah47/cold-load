"""Transcribe each voiced line and compare it with the script, so a garbled take is caught."""
import sys,os,re,json,difflib
sys.path.insert(0,os.path.dirname(__file__)); from lines import lines,fnv
from mlx_audio.stt.utils import load_model
import soundfile as sf
m=load_model("mlx-community/parakeet-tdt-0.6b-v3"); cache='audio/heard.json'; H=json.load(open(cache)) if os.path.exists(cache) else {}
n=lambda s:re.sub(r'[^a-z ]','',s.lower().replace('-',' ')).split()
for a,t in lines:
    k=fnv(a+'|'+t);w=f'audio/wav/{k}.wav'
    if not os.path.exists(w): continue
    mt=os.path.getmtime(w)
    if k not in H or H[k][0]!=mt:
        r=m.generate(w); H[k]=[mt,r.text.strip()]
    s=difflib.SequenceMatcher(None,n(t),n(H[k][1])).ratio(); i=sf.info(w); cps=len(t)/i.duration
    if s<.86 or cps<8 or cps>21: print(k,a,round(s,2),f'{i.duration:.1f}s {cps:.0f}c/s','\n   want',t,'\n   got ',H[k][1])
json.dump(H,open(cache,'w')); print(len(H),'checked')
