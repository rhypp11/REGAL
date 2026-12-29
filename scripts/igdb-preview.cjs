'use strict';
// Only invoked on the experimental PR. Publish ciphertext, never plaintext or OAuth data.
const {webcrypto}=require('node:crypto');
const fs=require('node:fs/promises');
const {normalize,fold}=require('../experiments/igdb/catalogue.js');
const titles=[
 'Fire Emblem: Shadow Dragon','Persona 5 Royal','The Legend of Zelda: Breath of the Wild - Nintendo Switch 2 Edition',
 'Atelier Yumia: The Alchemist of Memories & the Envisioned Land','Chrono Trigger','Mother 3',
 'The Witcher 3: Wild Hunt - Blood and Wine','Star Ocean: The Second Story R','Inscryption','Octopath Traveler II',
 'Xenoblade Chronicles 3','Fire Emblem: Three Houses','Metaphor: ReFantazio','Final Fantasy VII Remake Intergrade',
 'Final Fantasy VII Rebirth','Final Fantasy XVI','Dragon Quest III HD-2D Remake','Live A Live','The Legend of Zelda: Echoes of Wisdom',
 'Mario Kart World','Hades II','Hollow Knight: Silksong','Clair Obscur: Expedition 33','The Witcher 3: Wild Hunt',
 'Elden Ring','Elden Ring: Shadow of the Erdtree','Stardew Valley','Super Mario Odyssey','Astro Bot'
];
const fields='name,alternative_names.name,game_localizations.name,game_type.type,parent_game.id,version_parent.id,platforms.name,cover.image_id,cover.width,cover.height,artworks.image_id,artworks.width,artworks.height,screenshots.image_id,screenshots.width,screenshots.height,release_dates.date,release_dates.date_format.format,release_dates.platform.id,release_dates.release_region.region,involved_companies.company.name,involved_companies.developer,involved_companies.publisher';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const enc=new TextEncoder();
async function seal(rows,passphrase,now=new Date()){
 const salt=webcrypto.getRandomValues(new Uint8Array(16)),iv=webcrypto.getRandomValues(new Uint8Array(12));
 const material=await webcrypto.subtle.importKey('raw',enc.encode(passphrase),'PBKDF2',false,['deriveKey']);
 const key=await webcrypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt']);
 const data=await webcrypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify({version:1,generatedAt:now.toISOString(),rows})));
 return {version:1,salt:Buffer.from(salt).toString('base64'),iv:Buffer.from(iv).toString('base64'),data:Buffer.from(data).toString('base64')};
}
async function collect(id,secret){
 const response=await fetch('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:id,client_secret:secret,grant_type:'client_credentials'}),signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('OAuth HTTP '+response.status);
 const token=(await response.json()).access_token;if(!token)throw Error('OAuth absent');
 const rows=new Map();
 for(const title of titles){
   let result;
   for(let retry=0;retry<3;retry++){
     await wait(400);
     result=await fetch('https://api.igdb.com/v4/games',{method:'POST',headers:{'Client-ID':id,Authorization:'Bearer '+token,'Accept':'application/json'},body:'search '+JSON.stringify(title)+'; fields '+fields+'; limit 30;',signal:AbortSignal.timeout(15000)});
     if(result.status!==429)break;await wait(1000*2**retry);
   }
   if(!result.ok)throw Error('IGDB HTTP '+result.status);
   const raw=await result.json();if(!Array.isArray(raw))throw Error('IGDB invalid');
   for(const row of raw.map(normalize))if([row.name,...row.aliases].some(n=>fold(n)===fold(title))&&row.platforms.length)rows.set(row.id,row);
 }
 return [...rows.values()];
}
async function main(){
 const {IGDB_CLIENT_ID:id,IGDB_CLIENT_SECRET:secret,IGDB_PREVIEW_PASSPHRASE:passphrase}=process.env;
 if(!id||!secret||!passphrase){console.log('IGDB preview : secrets absents, catalogue réel non généré.');return;}
 if(passphrase.length<20)throw Error('Passphrase must contain at least 20 characters');
 const rows=await collect(id,secret);if(!rows.length)throw Error('No matching games');
 await fs.writeFile('igdb-preview.enc.json',JSON.stringify(await seal(rows,passphrase))+'\n',{flag:'wx'});
 console.log('IGDB preview : '+rows.length+' notices chiffrées, aucun résultat en clair.');
}
module.exports={seal,collect};
if(require.main===module)main().catch(e=>{console.error('IGDB preview : '+(/^(OAuth HTTP|IGDB HTTP|Passphrase must|No matching games)/.test(e.message)?e.message:'échec de génération'));process.exitCode=1;});
