export function csvRows(text){
 text=text.replace(/^\uFEFF/,'');const first=text.split(/\r?\n/)[0];const sep=first.includes('\t')?'\t':first.includes(';')?';':',';
 let result=[],row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}else if(!quoted&&c===sep){row.push(cell);cell=''}else if(!quoted&&c==='\n'){row.push(cell.replace(/\r$/,''));result.push(row);row=[];cell=''}else cell+=c}
 if(quoted)throw Error('CSV có dấu ngoặc kép không hợp lệ');if(cell||row.length)result.push([...row,cell]);return result;
}
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[^a-z0-9]/g,'');
export function keyMap(rows){
 const rooms=['room','macan','macanho','canho','socan','apartment'],keys=['key','code','maxacthuc','maxacthucrieng','maxacnhan','makey','maxacthuc10so','maxacnhan10so','maxacthucrieng10so'];
 const idx=rows.slice(0,25).findIndex(r=>r.some(c=>rooms.includes(norm(c)))&&r.some(c=>keys.includes(norm(c))));if(idx<0)throw Error('Không tìm thấy cột Mã căn và Mã xác thực riêng / KEY.');
 const h=rows[idx].map(norm),ri=h.findIndex(c=>rooms.includes(c)),ki=h.findIndex(c=>keys.includes(c)),map=new Map();let invalid=0;
 for(const row of rows.slice(idx+1)){if(!row.some(x=>String(x??'').trim()))continue;const room=String(row[ri]??'').trim().toUpperCase().replace(/[ .-]/g,''),code=String(row[ki]??'').trim();if(!/^[A-Z0-9]{2,30}$/.test(room)||!/^\d{10}$/.test(code)){invalid++;continue}if(map.has(room)&&map.get(room)!==code)throw Error('Có mã căn trùng với KEY khác nhau. Kiểm tra file trước khi dùng.');map.set(room,code)}
 if(!map.size)throw Error('Không có KEY 10 số hợp lệ');return {map,invalid};
}
const xml=s=>{const doc=new DOMParser().parseFromString(s,'application/xml');if(doc.querySelector('parsererror'))throw Error('Excel không hợp lệ');return doc};
const nodes=(el,n)=>[...el.getElementsByTagNameNS('*',n)];
async function excelRows(file){
 const bytes=new Uint8Array(await file.arrayBuffer()),dv=new DataView(bytes.buffer),decoder=new TextDecoder();let e=bytes.length-22;
 while(e>=Math.max(0,bytes.length-65557)&&dv.getUint32(e,true)!==0x06054b50)e--;
 if(e<0||dv.getUint32(e,true)!==0x06054b50)throw Error('Không đọc được XLSX');
 let pos=dv.getUint32(e+16,true),entries=new Map(),count=dv.getUint16(e+10,true);
 for(let i=0;i<count;i++){if(dv.getUint32(pos,true)!==0x02014b50)throw Error('XLSX lỗi');const size=dv.getUint32(pos+20,true),plain=dv.getUint32(pos+24,true),method=dv.getUint16(pos+10,true),len=dv.getUint16(pos+28,true),extra=dv.getUint16(pos+30,true),comment=dv.getUint16(pos+32,true),off=dv.getUint32(pos+42,true),name=decoder.decode(bytes.slice(pos+46,pos+46+len));entries.set(name,{size,plain,method,off});pos+=46+len+extra+comment}
 async function read(name){const z=entries.get(name);if(!z)return null;if(z.plain>20*1024*1024)throw Error('Sheet quá lớn');if(dv.getUint32(z.off,true)!==0x04034b50)throw Error('XLSX lỗi');const start=z.off+30+dv.getUint16(z.off+26,true)+dv.getUint16(z.off+28,true),data=bytes.slice(start,start+z.size);if(z.method===0)return decoder.decode(data);if(z.method!==8)throw Error('Kiểu ZIP không hỗ trợ');const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();let total=0,chunks=[];for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>20*1024*1024){await reader.cancel();throw Error('Sheet quá lớn')}chunks.push(value)}return new TextDecoder().decode(await new Blob(chunks).arrayBuffer())}
 const ss=await read('xl/sharedStrings.xml'),shared=ss?nodes(xml(ss),'si').map(n=>nodes(n,'t').map(t=>t.textContent).join('')):[];
 const book=xml(await read('xl/workbook.xml')),sheet=nodes(book,'sheet')[0],rid=sheet?.getAttribute('r:id')||sheet?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
 const rel=nodes(xml(await read('xl/_rels/workbook.xml.rels')),'Relationship').find(n=>n.getAttribute('Id')===rid),target=rel?.getAttribute('Target');if(!target)throw Error('Không tìm thấy sheet đầu tiên');
 const path=target.startsWith('/')?target.slice(1):'xl/'+target,body=await read(path);if(!body)throw Error('Không tìm thấy dữ liệu Excel');
 return nodes(xml(body),'row').map(r=>{const out=[];for(const c of nodes(r,'c')){const letters=(c.getAttribute('r')||'').match(/^[A-Z]+/)?.[0];if(!letters)continue;let col=0;for(const ch of letters)col=col*26+ch.charCodeAt(0)-64;if(col>200)continue;const t=c.getAttribute('t'),v=nodes(c,'v')[0]?.textContent??'';out[col-1]=t==='s'?shared[Number(v)]??'':t==='inlineStr'?nodes(c,'t').map(n=>n.textContent).join(''):v}return out});
}
export async function loadKeyFile(file){if(!file||file.size>10*1024*1024)throw Error('Chọn file tối đa 10 MB');const name=file.name.toLowerCase();if(name.endsWith('.xlsx'))return keyMap(await excelRows(file));if(name.endsWith('.csv'))return keyMap(csvRows(await file.text()));throw Error('Chỉ hỗ trợ .csv UTF-8 hoặc .xlsx (lưu lại .xls trước).')}
