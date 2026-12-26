"""Find every spoken line in story.js, voice it with that character's own designed clip, and write the manifest."""
import re,json,sys,os,subprocess,time
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(root)
def fnv(s):
    h=0x811c9dc5
    for b in s.encode(): h=((h^b)*0x01000193)&0xffffffff
    return f"{h:08x}"
src=open(os.environ.get('BUILD','build')+'/js/story.js').read()
lines=[(a,json.loads('"'+t+'"')) for a,t in re.findall(r"""g\.say\(\s*['"](\w+)['"],\s*"((?:[^"\\]|\\.)*)"\)""",src)]
assert len(lines)==len(re.findall(r'g\.say\(',src)),(len(lines),len(re.findall(r'g\.say\(',src)))
lines=list(dict.fromkeys(lines))
if __name__=='__main__':
    print(len(lines),'lines'); 
    if '--list' in sys.argv: [print(fnv(a+'|'+t),a,t) for a,t in lines]; sys.exit()
    import numpy as np, soundfile as sf
    from mlx_audio.tts.utils import load_model
    cast={**json.load(open('audio/cast.json')),**json.load(open('audio/cast2.json'))}; pick=json.load(open('audio/pick.json'))
    only=set(sys.argv[1:]) ; os.makedirs('audio/wav',exist_ok=True)
    todo=[(a,t) for a,t in lines if (not only or a in only) and not os.path.exists(f"audio/wav/{fnv(a+'|'+t)}.wav")]
    m=load_model("mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit")
    for a,t in todo:
        k=fnv(a+'|'+t); t0=time.time()
        r=list(m.generate(text=t,ref_audio=f"audio/refs/{a}_{pick[a]}.wav",ref_text=cast[a]['text'],lang_code="English",verbose=False))
        w=np.concatenate([np.array(x.audio) for x in r]); sf.write(f"audio/wav/{k}.wav",w,r[0].sample_rate)
        print(k,a,round(len(w)/r[0].sample_rate,1),'s in',round(time.time()-t0,1),t[:50],flush=True)
