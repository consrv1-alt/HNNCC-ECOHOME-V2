import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {validate,visible} from '../assets/anlac/settings.js';
import {inspectFile,mergeSettings,isImageKind} from '../assets/anlac/media.js';
const read=p=>readFileSync(p,'utf8');
test('church hall config persists through validation and public snapshot, independent of temple media',()=>{
 const settings=validate({church_hall_url:'https://example.com/church.webp',church_music_url:'https://example.com/church.mp3',music_url:'https://example.com/temple.mp3',features:{church_hall:false,church_music:true}});
 assert.deepEqual(visible(settings).church_music_url,'https://example.com/church.mp3');
 assert.equal(settings.music_url,'https://example.com/temple.mp3');assert.equal(settings.features.church_hall,false);assert.equal(settings.features.hall,true);
 assert.equal(validate({}).church_music_url,'');assert.throws(()=>validate({church_music_url:'http://example.com/a.mp3'}));
});
test('church images and MP3 use correct media validation; original temple values retained on merge',async()=>{
 const img=new Blob([Uint8Array.of(255,216,255,0)]),mp3=new Blob([Uint8Array.of(73,68,51,0)]);
 assert.equal(isImageKind('church_hall_url'),true);assert.equal(await inspectFile(img,'church_hall_url'),'image/jpeg');assert.equal(await inspectFile(mp3,'church_music_url'),'audio/mpeg');
 await assert.rejects(()=>inspectFile(mp3,'church_hall_url'));await assert.rejects(()=>inspectFile(img,'church_music_url'));
 const base=validate({}),draft=validate({church_music_url:'https://example.com/new.mp3'}),latest=validate({music_url:'https://example.com/temple.mp3'});
 const {merged,conflicts}=mergeSettings(base,draft,latest);assert.equal(merged.church_music_url,draft.church_music_url);assert.equal(merged.music_url,latest.music_url);assert.deepEqual(conflicts,[]);
});
test('church room wiring, separate audio, shared chat, and actual asset',()=>{
 const app=read('assets/anlac/app.js'),hall=read('assets/anlac/church-hall.js'),css=read('assets/anlac/style.css');
 assert.match(app,/game\.goToChurchHall/);assert.match(app,/onAction:recordChurch/);assert.match(hall,/new Audio\(url\)/);assert.match(hall,/settings\.church_music_url/);assert.match(hall,/setHallMusicMode\(true\)/);assert.match(hall,/setHallMusicMode\(false\)/);assert.match(hall,/\$\('stage'\)\.append\(\$\('community'\)\)/);
 assert.match(css,/#community\.game-chat,#community #chat-toggle[\s\S]*?background:transparent!important;backdrop-filter:none!important/);
 assert.ok(existsSync('assets/anlac/church-interior.webp'));
 assert.doesNotMatch(read('assets/anlac/bgm.js'),/createOscillator/);
 assert.doesNotMatch(read('assets/anlac/hall.js'),/function synth\(/);
});
