(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('node:crypto').webcrypto);
 else root.IGDBSecurePreview=factory(root.crypto);
})(globalThis,function(crypto){
 'use strict';
 const decode=value=>Uint8Array.from(atob(value),ch=>ch.charCodeAt(0));
 async function open(envelope,passphrase,now=Date.now()){
   if(envelope?.version!==1||typeof envelope.data!=='string'||envelope.data.length>2e6)throw Error('format');
   const salt=decode(envelope.salt),iv=decode(envelope.iv);
   if(salt.length!==16||iv.length!==12)throw Error('format');
   const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(passphrase),'PBKDF2',false,['deriveKey']);
   const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,decode(envelope.data));
   const payload=JSON.parse(new TextDecoder().decode(clear));
   const generated=Date.parse(payload.generatedAt);
   if(payload.version!==1||!Number.isFinite(generated)||generated>now+300000||now-generated>7*86400000||!Array.isArray(payload.rows)||payload.rows.length>500)throw Error('expired');
   return payload.rows;
 }
 return {open};
});
