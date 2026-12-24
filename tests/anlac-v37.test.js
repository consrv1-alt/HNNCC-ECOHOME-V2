import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {activeDirections,walkDirection} from '../assets/anlac/controls.js';
import {recentMessages,CHAT_LIMIT,PREVIEW_MS} from '../assets/anlac/community.js';
const read=p=>readFileSync(p,'utf8');
test('last pressed direction wins on opposing inputs; diagonals remain available',()=>{
 assert.deepEqual([...activeDirections(['u','d','l'])],['d','l']);
 assert.deepEqual([...activeDirections(['d','u','l','r'])],['u','r']);
 assert.deepEqual([...activeDirections(['u',null,'u','invalid'])],['u']);
 assert.deepEqual([...activeDirections(['l','r','l'])],['l']);
});
test('control does not move along nearly perpendicular path',()=>{
 const n={a:[0,0],b:[100,-15],c:[0,-100]},e=[['a','b'],['a','c']];
 assert.deepEqual(walkDirection(n,e,[50,-7.5],0,-1,12),[50,-7.5]);
 assert.deepEqual(walkDirection(n,e,[0,0],0,-1,12),[0,-12]);
 assert.ok(walkDirection(n,e,[50,-7.5],1,0,12)[0]>50);
});
test('latest 15 messages in server chronological order without deleting original data',()=>{
 const data=Array.from({length:50},(_,id)=>({id,body:'msg '+id}));
 const visible=recentMessages(data);assert.equal(CHAT_LIMIT,15);assert.equal(visible.length,15);assert.equal(visible[0].id,35);assert.equal(visible.at(-1).id,49);
 assert.equal(data.length,50);assert.deepEqual(recentMessages(null),[]);assert.equal(recentMessages(data.slice(0,3)).length,3);assert.equal(PREVIEW_MS,0);
});
test('chat and its composer within game, journal hidden, input separation and preview expiration',()=>{
 const html=read('anlac.html'),stage=html.split('id="stage"')[1].split('</div></div></section></div>')[0];
 for(const id of ['community','chat-panel','chat-toggle','chat-preview','chat-input','chat-list','chat-close'])assert.ok(stage.includes('id="'+id+'"'),id);
 assert.doesNotMatch(html,/id="journal-box"|id="journal"|id="community-jump"/);
 const app=read('assets/anlac/app.js'),js=read('assets/anlac/map-game.js'),chat=read('assets/anlac/community.js'),css=read('assets/anlac/style.css');
 assert.doesNotMatch(app,/journal-box|\$\('journal'\)/);assert.match(app,/\['chat-panel','chat-toggle'\]/);
 assert.match(js,/pointermove/);assert.match(js,/updateJoy/);assert.match(js,/textTarget\(e\)/);assert.match(js,/focusin/);
 assert.match(chat,/last\?\.id!==latestId/);assert.doesNotMatch(chat,/setTimeout.*PREVIEW_MS/);
 assert.match(css,/#stage\.has-chat #dpad/);assert.match(css,/#community\.game-chat\{position:absolute/);
});
