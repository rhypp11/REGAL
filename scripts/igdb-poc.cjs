'use strict';
// Run only in Node. No account data, no production access, no permanent public export.
const {normalize,search,release}=require('../experiments/igdb/catalogue.js');
const samples=[
 ['Fire Emblem: Shadow Dragon','Nintendo DS'],['Persona 5 Royal','PlayStation 5'],
 ['The Legend of Zelda: Breath of the Wild - Nintendo Switch 2 Edition','Nintendo Switch 2'],
 ['Atelier Yumia: The Alchemist of Memories & the Envisioned Land','Nintendo Switch'],
 ['Chrono Trigger','Super Nintendo Entertainment System'],
 ['Mother 3','Game Boy Advance'],['The Witcher 3: Wild Hunt - Blood and Wine','PC (Microsoft Windows)'],
 ['Star Ocean: The Second Story R','Nintendo Switch']
];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
 const id=process.env.IGDB_CLIENT_ID,secret=process.env.IGDB_CLIENT_SECRET;
 if(!id||!secret){console.log('IGDB : identifiants absents ; test réseau non exécuté.');return;}
 const tokenResponse=await fetch('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:id,client_secret:secret,grant_type:'client_credentials'}),signal:AbortSignal.timeout(15000)});
 if(!tokenResponse.ok)throw Error('OAuth HTTP '+tokenResponse.status);
 const token=(await tokenResponse.json()).access_token;
 if(!token)throw Error('Jeton OAuth absent');
 const fields='name,alternative_names.name,game_localizations.name,game_type.type,parent_game.id,version_parent.id,platforms.name,cover.image_id,cover.width,cover.height,artworks.image_id,artworks.width,artworks.height,screenshots.image_id,screenshots.width,screenshots.height,release_dates.date,release_dates.date_format.format,release_dates.platform.id,release_dates.release_region.region,involved_companies.company.name,involved_companies.developer,involved_companies.publisher';
 let report={tested:samples.length,exact:0,ambiguous:0,notFound:0,cover:0,banner:0,screenshot:0,date:0,company:0,dlcParent:0};
 for(const [title,platform] of samples){
   const query='search '+JSON.stringify(title)+'; fields '+fields+'; limit 30;';
   let result;
   for(let retry=0;retry<3;retry++){
     await wait(400);
     result=await fetch('https://api.igdb.com/v4/games',{method:'POST',headers:{'Client-ID':id,Authorization:'Bearer '+token,'Accept':'application/json'},body:query,signal:AbortSignal.timeout(15000)});
     if(result.status!==429)break;
     await wait(Math.min(10000,1000*2**retry));
   }
   if(!result.ok)throw Error('IGDB HTTP '+result.status);
   const raw=await result.json();if(!Array.isArray(raw))throw Error('Réponse IGDB invalide');
   const rows=raw.map(normalize);
   const platforms=rows.flatMap(r=>r.platforms).filter(p=>p.name.toLowerCase()===platform.toLowerCase());
   const hits=platforms.length?search(rows,title,platforms[0].id).filter(r=>r.name.toLowerCase()===title.toLowerCase()||r.aliases.some(a=>a.toLowerCase()===title.toLowerCase())):[];
   if(hits.length!==1){report[hits.length?'ambiguous':'notFound']++;continue;}
   const r=hits[0];report.exact++;
   if(r.cover)report.cover++;if(r.banner)report.banner++;if(r.screenshot)report.screenshot++;
   if(release({release_dates:r.releases},platforms[0].id,'Europe'))report.date++;
   if(r.companies.length)report.company++;if(r.parent)report.dlcParent++;
 }
 // Aggregate counts only; no response body, game IDs, artwork URLs or credentials in logs/artifacts.
 console.log(JSON.stringify(report,null,2));
}
run().catch(e=>{console.error('Expérience IGDB interrompue : '+(/^(OAuth HTTP|IGDB HTTP|Jeton OAuth|Réponse IGDB)/.test(e.message)?e.message:'échec réseau ou traitement'));process.exitCode=1;});
