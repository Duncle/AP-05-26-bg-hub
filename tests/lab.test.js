import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const json = name=>JSON.parse(readFileSync(new URL('../public/research/'+name+'.json',import.meta.url)))
const data=json('summary')

test('each tournament series has a complete replay with legal decision indices',()=>{
  assert.equal(data.cards.length,66)
  assert.equal(data.matrix.length,120)
  let total=0
  for(const {id,line,extra,count,rows} of data.matrix){
    const game=json('game-'+id)
    assert.deepEqual(game.line,line)
    assert.equal(game.extra,extra)
    assert.equal(game.frames.length,game.outcome.steps+1)
    assert.equal(game.frames.at(-1).phase,'done')
    assert.deepEqual(game.frames.at(-1).totals,game.outcome.totals)
    for(const f of game.frames.slice(0,-1)){
      assert.ok(f.options[f.index])
      assert.equal(f.remaining.length,f.deck)
    }
    assert.equal(Object.values(rows).reduce((n,r)=>n+r.n,0),count)
    for(const r of Object.values(rows)){
      assert.equal(Object.values(r.seats).reduce((sum,s)=>sum+s.wins,0),12*r.n)
      assert.equal(r.stop+r.last+r.empty+r.mermaids,r.rounds)
    }
    total+=count
  }
  assert.equal(total,37760)
})

test('published study sizes and comparison match the replay',()=>{
  assert.equal(data.e01.reduce((n,r)=>n+r.n*4,0),356800)
  const {id,at,seat,known,hidden}=data.example
  const frame=json('game-'+id).frames[at]
  assert.equal(frame.seat,seat)
  for(const results of [known,hidden]){
    assert.equal(frame.options.length,results.length)
    assert.ok(results.every(x=>x>=0&&x<=1))
  }
  const {rows}=json('positions')
  assert.equal(rows.reduce((n,r)=>n+r.groups.all.n,0),10571)
  for(const {groups:g} of rows){
    assert.equal(g.all.n,g.behind.n+g.ahead.n+g.tie.n)
    assert.equal(g.all.n,g.early.n+g.late.n)
  }
})
