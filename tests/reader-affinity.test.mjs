import test from "node:test";
import assert from "node:assert/strict";
import { affinity } from "../lib/reader-affinity.ts";
const a={id:"a",discoverable:true,aims:["discuss"],works:[{id:"w",intent:"reading"}],genres:["fantasia"]};
const b={...a,id:"b"};
const ok={eligible:true,blockedEitherWay:false,dismissed:false};
test("requires explicit consent on both sides",()=>{
  for(const discoverable of [false,undefined]){
    assert.equal(affinity({...a,discoverable},b,ok),null);
    assert.equal(affinity(a,{...b,discoverable},ok),null);
  }
});
test("reject self, blocks, hidden and missing eligibility",()=>{
  assert.equal(affinity(a,a,ok),null);
  for(const policy of [{},{...ok,blockedEitherWay:true},{...ok,dismissed:true},{...ok,eligible:false}])
    assert.equal(affinity(a,b,policy),null);
});
test("requires shared aim and meaningful overlap",()=>{
  assert.equal(affinity(a,{...b,aims:["recommend"]},ok),null);
  assert.equal(affinity(a,{...b,works:[]},ok),null);
  const genres=["fantasia","misterio"];
  assert.equal(affinity({...a,genres},{...b,genres,works:[]},ok).score,2);
});
test("duplicate editions never boost the same work",()=>{
  assert.deepEqual(affinity({...a,works:[...a.works,...a.works]},b,ok),affinity(a,b,ok));
  assert.deepEqual(affinity(a,b,ok).workIds,["w"]);
});
test("shared current reading ranks above loose overlap",()=>{
  assert.ok(affinity(a,b,ok).score>affinity(a,{...b,works:[{id:"w",intent:"favorite"}]},ok).score);
});
