"""Trim, level and encode voices to small m4a files; write the manifest for whatever is ready."""
import sys,os,json,subprocess,concurrent.futures as cf
sys.path.insert(0,os.path.dirname(__file__)); from lines import lines,fnv
V=os.environ.get('BUILD','build')+'/a/v'; os.makedirs(V,exist_ok=True)
def enc(at):
    a,t=at;k=fnv(a+'|'+t);w=f'audio/wav/{k}.wav';o=f'{V}/{k}.m4a'
    if not os.path.exists(w): return None
    if not os.path.exists(o) or os.path.getmtime(o)<os.path.getmtime(w):
        subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-af','silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse,loudnorm=I=-17:TP=-1.5:LRA=11','-ar','48000','-ac','1','-c:a','aac','-b:a','72k','-movflags','+faststart',o],check=True)
    return k
with cf.ThreadPoolExecutor(6) as p: done=[k for k in p.map(enc,lines) if k]
keep={k+'.m4a' for k in done}|{'manifest.json'}
for f in os.listdir(V):
    if f not in keep: os.remove(V+'/'+f)
json.dump({k:k+'.m4a' for k in done},open(V+'/manifest.json','w'))
print(len(done),'of',len(lines),'voiced'); subprocess.run(['du','-sh',V])
