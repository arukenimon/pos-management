import {defineReel} from '../src/lib/reel';
const name='tindahub';
const card=(headline:string,holdS=.5,extra={})=>({card:{name,headline,wordmark:'TindaHub',background:'plain' as const,holdS,...extra}});
export default defineReel({
  name,style:'classic',brand:'tindahub',render:{scale:.75},
  audio:[{src:'audio/tindahub.wav',gain:.55,fadeInS:.5,fadeOutS:1.5,pad:true,role:'bed'}],loudnessLUFS:-16,
  segments:[
    card('Your shop. In a ==good place.==',1.1,{subhead:'Sales, stock and insights. Together.'}),
    {clip:{fromBeat:'Revenue overview',leadS:-.65,tailS:2.1,label:'Your shop at a glance',drift:.5}},
    card('Turn sales into ==clear insights=='),
    {clip:{fromBeat:'Open analytics',leadS:.65,toBeat:'Compare seven days',tailS:2.35,label:'Sales analytics',drift:.5}},
    card('Find every product in ==seconds=='),
    {clip:{fromBeat:'Open inventory',leadS:.65,toBeat:'Inventory result',tailS:1.2,label:'Inventory and variants',drift:.4}},
    card('From first item to ==final receipt=='),
    {clip:{fromBeat:'Find coffee',leadS:-.65,toBeat:'Complete sale',tailS:1.05,label:'Search, add and complete a cash sale'}},
    {clip:{fromBeat:'View completed sale',leadS:.65,toBeat:'Sale receipt',tailS:1.8,label:'A clear payment summary'}},
    card('Sales. Stock. ==Clarity.==',1.1,{logo:true,subhead:'TindaHub · Made for your everyday.'}),
  ]
});
