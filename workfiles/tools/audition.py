import json,time,numpy as np,soundfile as sf,sys
from mlx_audio.tts.utils import load_model
cast=json.load(open(sys.argv[1])); out=sys.argv[2]
m=load_model("mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit")
for k,c in cast.items():
    for take in range(c.get("takes",2)):
        t=time.time()
        r=list(m.generate_voice_design(text=c["text"],language="English",instruct=c["voice"]))
        a=np.concatenate([np.array(x.audio) for x in r]); sf.write(f"{out}/{k}_{take}.wav",a,r[0].sample_rate)
        print(k,take,round(len(a)/r[0].sample_rate,1),"s in",round(time.time()-t,1),flush=True)
