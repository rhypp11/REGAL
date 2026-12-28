// Entirely synthetic test records, no IGDB API response or personal collection.
(function(root){
  const ds={id:1,name:'Nintendo DS'},sw={id:2,name:'Nintendo Switch'},sw2={id:3,name:'Nintendo Switch 2'},pc={id:4,name:'PC'},ps={id:5,name:'PlayStation 5'};
  const date=(platform,region,y,category=0)=>({platform,release_region:{region},date:Date.parse(y)/1000,category});
  const game=(id,name,platforms,kind='Main Game',extra={})=>({id,name,platforms,game_type:{type:kind},...extra});
  const records=[
    game(900001,'Chroniques du rivage',[ds],'Main Game',{alternative_names:[{name:'Shio no Monogatari'}],release_dates:[date(ds,'Europe','2008-11-14'),date(ds,'Japan','2008-03-20')]}),
    game(900002,'Chroniques du rivage',[sw],'Remake',{release_dates:[date(sw,'Europe','2025-01-01',2)]}),
    game(900003,'Chroniques du rivage : Édition nouvelle',[sw2],'Expanded Game',{version_parent:{id:900002},release_dates:[date(sw2,'Worldwide','2026-06-01',1)]}),
    game(900004,'Les Jardins de verre',[pc,ps,sw],'Main Game',{release_dates:[date(pc,'Worldwide','2024-02-02'),date(ps,'Europe','2024-10-10'),date(sw,'Japan','2025-01-01',2)],involved_companies:[{company:{name:'Studio fictif'},developer:true}]}),
    game(900005,'Les Jardins de verre : Île perdue',[pc,sw],'DLC Add-on',{parent_game:{id:900004},release_dates:[date(pc,'Worldwide','2025-07-04')]}),
    game(900006,'L’Étoile du nord',[pc],'Main Game')
  ];
  if(typeof module==='object'&&module.exports)module.exports=records;else root.IGDBFixtures=records;
})(globalThis);
