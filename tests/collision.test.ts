import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,support,safeSpawn,playerRadius} from '../src/collision.ts'
import {construct,kinds,recommend,cells,type District} from '../src/harbor/planner-model.ts'
const walk=()=>true
const grid=()=>Array.from({length:144},():number[]=>[])
const start=(x:number,z:number,vy=0)=>({x,z,height:0,vy})

test('高速冲向 3 层墙，四个方向、斜靠与疾风靴加弹簧背包都不能穿过',()=>{
  for(const horizontal of [true,false]) for(const sign of [-1,1])for(const dt of [1/60,1/30,.095,.7]){
    const g=grid()
    for(let i=0;i<12;i++)g[horizontal?7*12+i:i*12+6]=[1,2,3]
    let hero=start(horizontal?31:34.5-sign*3,horizontal?6.5-sign*3:3,9)
    for(let k=0;k<Math.ceil(1.3/dt);k++){
      const n=Math.min(dt,1.3-k*dt)
      hero=advance(hero,g,walk,n*(horizontal?2:sign*8.4),n*(horizontal?sign*8.4:2),n)
      assert.ok((horizontal?hero.z-6.5:hero.x-34.5)*sign<=-.5-playerRadius+1e-8)
    }
    assert.ok((horizontal?hero.x-31:hero.z-3)>2)
    assert.equal(hero.height,0)
  }
})
test('一格宽走廊可走，封住后当帧拦截，拆除后即通',()=>{
  const g=grid()
  for(let row=0;row<12;row++)for (const col of [5,7])g[row*12+col]=[2,2]
  const hero=advance(start(34.5,11.6),g,walk,0,-10,0)
  assert.ok(Math.abs(hero.z-1.6)<1e-8)
  g[6*12+6]=[1]
  advance(hero,g,walk,0,8,.2)
  assert.ok(hero.z<=5-playerRadius+1e-8)
  g[6*12+6]=[]
  advance(hero,g,walk,0,4,.2)
  assert.ok(hero.z>8)
})
test('跳上低台站稳，走下后落地，走向高墙不会借着低台升上去',()=>{
  const g=grid()
  g[85]=[0]
  g[86]=[0,0,0]
  const hero=start(28.43,6.5,6.2)
  for(let k=0;k<30;k++)advance(hero,g,walk,.045,0,.03)
  assert.equal(hero.height,1)
  assert.equal(hero.vy,0)
  assert.ok(hero.x>29)
  advance(hero,g,walk,3,0,.2)
  assert.ok(hero.x<=30-playerRadius+1e-8)
  assert.equal(safeSpawn(g,walk,hero.x,hero.z,1).height,1)
  advance(hero,g,walk,-1.5,0,.9)
  advance(hero,g,walk,0,0,.55)
  assert.equal(hero.height,0)
})
test('所有朝向、所有图纸的每根实柱都参与碰撞，重叠恢复不改地形',()=>{
  for(const kind of kinds)for(let turn=0;turn<4;turn++){
    const g=grid(),ds:District[]=[]
    const d=recommend(kind,g,ds,undefined,turn)[0]
    assert.ok(construct(g,ds,1,3,d))
    const before=structuredClone(g)
    for (const {i,blocks} of cells(d)){
      const x=28.5+i%12,z=-.5+Math.floor(i/12)
      assert.equal(support(g,x,z),blocks.length)
      const pos=safeSpawn(g,walk,x,z)
      assert.equal(support(g,pos.x,pos.z),0)
    }
    assert.deepEqual(g,before)
  }
  const full=grid().map(()=>[1,1,1])
  full[77]=[]
  const spot=safeSpawn(full,walk,33.5,6.5)
  assert.equal(support(full,spot.x,spot.z),0)
  assert.ok(spot.x<28||spot.x>40||spot.z< -1||spot.z>11)
})
