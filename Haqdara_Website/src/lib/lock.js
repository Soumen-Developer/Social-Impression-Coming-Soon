// The key lives in the link and in the email that brings the sender that link. It is never stored, so what is saved cannot be read
export const hex=b=>[...new Uint8Array(b)].map(n=>n.toString(16).padStart(2,'0')).join('');
export const bytes=h=>new Uint8Array(h.match(/../g).map(v=>parseInt(v,16)));
export const key=h=>crypto.subtle.importKey('raw',bytes(h),'AES-GCM',false,['encrypt','decrypt']);
export async function lock(k,v){const iv=crypto.getRandomValues(new Uint8Array(12)),o=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(k),new TextEncoder().encode(JSON.stringify(v))));let t='';for(const n of [...iv,...o])t+=String.fromCharCode(n);return btoa(t)}
export async function unlock(k,v){const o=Uint8Array.from(atob(v),c=>c.charCodeAt(0));return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:o.slice(0,12)},await key(k),o.slice(12))))}
export const word=(v,n)=>typeof v==='string'?v.slice(0,n):'';
export const strokes=v=>Array.isArray(v)?v.slice(0,200).filter(Array.isArray).map(l=>l.slice(0,800).filter(p=>Array.isArray(p)&&p.every(Number.isFinite)).map(p=>[p[0],p[1]])):[];
