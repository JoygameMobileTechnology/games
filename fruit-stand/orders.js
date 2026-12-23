// Sources are ../spec/data/orders.json and ../spec/verifications.json.
// Capacities, targets, L2/L4 starting heights and the L3 opening shape follow the
// recorded reference. Fruit permutations and queues are original deals. Bot win
// rates over 1500 casual runs: L2 87%, L3 58%, L4 53%. No stall exists within
// the first four moves of L3 or L4 (exhaustive search).
// Fruit letters: R strawberry B blueberry Y lemon G apple P plum K peach O orange
// S sky grapes. A dash is white storage.
// ASSUMPTION: 24 (L3) and 26 (L4) opening fruits plus full coloured pails cannot add
// up to 8 and 10 targets, so one loaded white ribbon arrives with each queue.
const orders=[
 {cap:4,visible:5,pails:'-RBYG',fruit:['','BBRY','BBYR','RGGG','GRYY'],solution:[[2,3,1],[3,3,1],[2,1,3],[4,1,2],[1,2,4],[4,3,1],[5,3,4],[5,2,1],[2,2,5],[1,1,2]]},
 {cap:6,visible:6,pails:'-BYPRK',fruit:['PRYY','PPPBP','YYRBPK','KBKKKY','BBRRRB','RKY'],solution:[[1,3,6],[3,3,1],[6,3,3],[4,6,3],[1,6,4],[1,5,2],[4,3,6],[1,4,4],[2,4,4],[4,5,2],[5,6,4],[5,3,1],[4,2,5],[6,2,4],[1,2,6],[2,1,1],[5,1,2],[6,1,5],[4,1,6],[1,1,4]]},
 {cap:6,visible:6,pails:'-RSOBGK-PS',fruit:['RRGSO','RSSSB','SSRGR','','ORGB','GOGBO','KBGOKP','KPPPOB','SSKKSB','KSSPSP'],solution:[[1,5,6],[2,5,5],[1,4,2],[3,4,1],[1,5,3],[6,5,4],[6,2,4],[1,3,6],[4,4,6],[3,3,1],[6,5,5],[2,3,3],[2,1,1],[1,1,2],[5,2,1],[5,1,4],[1,3,5],[1,2,6],[2,6,3],[1,1,2],[8,5,4],[4,6,5],[7,6,8],[7,2,1],[1,4,7],[1,3,4],[9,3,7],[1,1,5],[7,5,9],[8,2,1],[8,1,7],[9,1,8],[1,1,9],[5,6,6],[8,4,5],[10,6,9],[10,5,8],[10,4,9],[10,2,8],[10,1,7],[8,1,10]]},
 {cap:6,visible:6,pails:'-SKGYBO-PRBK',fruit:['BKS','SBKBBS','KSSKKG','GG','YPPG','BBKBS','OOPPGP','YOYR','PBROKR','KYRGYB','KRORYK','OBBKBK'],deadEnd:[[4,1,5],[3,4,4],[2,6,1],[5,4,4],[1,3,3],[6,5,3],[6,4,2],[2,3,1],[1,4,2],[1,2,6],[6,1,1],[5,2,6]],solution:[[3,6,4],[5,4,4],[1,3,6],[1,2,3],[2,2,1],[3,2,2],[2,4,3],[6,5,2],[6,3,3],[1,4,6],[6,5,2],[3,6,6],[1,3,3],[7,5,4],[7,3,5],[8,2,7],[5,1,8],[8,1,5],[4,6,8],[5,3,8],[7,4,5],[1,2,6],[9,4,7],[5,4,9],[7,6,9],[9,2,1],[8,1,9],[10,5,5],[1,3,8],[5,5,1],[10,3,8],[10,2,5],[10,1,7],[8,1,10],[10,5,4],[11,2,8],[7,5,11],[8,5,11],[8,3,10],[8,2,7],[10,6,5],[8,1,10],[12,6,11],[12,5,1],[12,4,11],[12,2,1],[12,1,7],[11,1,12],[1,1,11]]}
].map((o,i)=>({...o,level:i+1,target:[4,5,8,10][i],confidence:'authored',verifyQuestion:'Which fruit colors, incoming pails and storage positions are visible during level '+(i+1)+' from start to finish?'}));
// ASSUMPTION: spent boosters stay spent after a reset. The reference was only seen
// resetting with full stock. Every board has a witness that needs no booster.
const economy={coins:100,free:[1,1,1],stock:[3,3,1],gift:15,scene:25,confidence:'inferred',verifyQuestion:'After spending an undo and pressing Reset, does the booster count return to 3?'};
