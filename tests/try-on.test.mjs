import {test} from 'node:test';
import assert from 'node:assert/strict';
import {models,colors,goals,advice,comparisonStyle} from '../dist/try-on.mjs';
test('each model shows its own unchanged original and correctly placed colorways',()=>{
  assert.deepEqual(models.map((_,m)=>colors.map((_,c)=>comparisonStyle(m,c))),[
    [{original:'0% 0%',preview:'50% 0%'},{original:'0% 0%',preview:'100% 0%'}],
    [{original:'0% 100%',preview:'50% 100%'},{original:'0% 100%',preview:'100% 100%'}]
  ]);
});
test('second opinion varies by color and goal, independently of model build',()=>{
  for(const {id} of goals){assert.equal(advice[id].length,colors.length);assert.notDeepEqual(advice[id][0],advice[id][1]);for(const row of advice[id])assert.ok(row.every(Boolean));}
});

test('comparison puts both shades on the same model and restores one color with the original',async()=>{
  const {sampleView}=await import('../dist/try-on.mjs');
  const both=sampleView(1,1,true).filter(frame=>frame.visible);
  assert.deepEqual(both.map(({label,position})=>[label,position]),[['Oxblood','50% 100%'],['Moss olive','100% 100%']]);
  assert.ok(both.every(frame=>frame.alt.includes('Model B')));
  assert.deepEqual(sampleView(1,1,false).filter(frame=>frame.visible).map(frame=>frame.position),['0% 100%','100% 100%']);
  assert.deepEqual(sampleView(0,0,false).filter(frame=>frame.visible).map(frame=>frame.position),['0% 0%','50% 0%']);
});
