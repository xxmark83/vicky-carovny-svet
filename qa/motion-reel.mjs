// Use two directories from SHOTS=cove,stride in qa/frame-audit.mjs.
// Offline at 20 sampled poses per second. Left = prior, right = candidate.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const [before,after,out]=process.argv.slice(2);
assert.ok(before&&after&&out);
const takes=await Promise.all([before,after].map(async dir=>{
 const audit=JSON.parse(await readFile(join(dir,'audit.json'),'utf8'));
 const shot=audit.shots.find(s=>s.name==='stride');
 assert.equal(shot.frames.length,38);
 return shot.frames.map(f=>[f.x,f.z,...f.pose,...f.companion]);
}));
assert.deepEqual(...takes);
const sequence=dir=>['-framerate','20','-i',join(dir,'stride-%02d.png')];
execFileSync('ffmpeg',['-v','error','-y',...sequence(before),...sequence(after),
 '-filter_complex','[0:v][1:v]hstack=inputs=2','-frames:v','38','-c:v','libx264',
 '-threads','2','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',out]);
