"""Record several takes of the weak lines from both of a character's own designed clips, so the best can be picked by ear."""
import json,os,sys,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from lines import lines,fnv
import numpy as np, soundfile as sf
from mlx_audio.tts.utils import load_model
cast={**json.load(open('audio/cast.json')),**json.load(open('audio/cast2.json'))}
WANT={'june':None,'marisol':['6c665ec5'],'bram':['b4664688','a6cef9b1']}
m=load_model("mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit"); os.makedirs('audio/takes',exist_ok=True)
for a,t in lines:
    k=fnv(a+'|'+t)
    if a not in WANT or (WANT[a] and k not in WANT[a]): continue
    for ref in (0,1):
        for n in range(2 if a=='june' else 3):
            o=f'audio/takes/{a}-{k}-{ref}{n}.wav'
            if os.path.exists(o): continue
            r=list(m.generate(text=t,ref_audio=f"audio/refs/{a}_{ref}.wav",ref_text=cast[a]['text'],lang_code="English",temperature=[.9,1.05,.75][n],verbose=False))
            w=np.concatenate([np.array(x.audio) for x in r]); sf.write(o,w,r[0].sample_rate); print(o,round(len(w)/r[0].sample_rate,1),flush=True)
