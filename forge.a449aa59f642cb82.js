/* Deterministic reference replay, compiled from the checked-in venue spec. */
(() => {
  'use strict';
  const model = {"lanes":{"free_a":{"actions":{"clerk":{"0":{"reserve_a":{"plan":["reserve_a"],"target":1},"reserve_all_a":{"plan":["reserve_a","reserve_a","reserve_a"],"target":5}},"1":{"issue_a":{"plan":["issue_a"],"target":2},"reserve_a":{"plan":["reserve_a"],"target":3},"reserve_all_a":{"plan":["reserve_a","reserve_a"],"target":5}},"2":{"reserve_a":{"plan":["reserve_a"],"target":4}},"3":{"issue_a":{"plan":["issue_a"],"target":4},"reserve_a":{"plan":["reserve_a"],"target":5},"reserve_all_a":{"plan":["reserve_a"],"target":5}},"4":{"issue_a":{"plan":["issue_a"],"target":6},"reserve_a":{"plan":["reserve_a"],"target":7}},"5":{"issue_a":{"plan":["issue_a"],"target":7},"reserve_all_a":{"plan":[],"target":5}},"6":{"reserve_a":{"plan":["reserve_a"],"target":8}},"7":{"issue_a":{"plan":["issue_a"],"target":8}},"8":{"issue_a":{"plan":["issue_a"],"target":9}},"9":{}},"manager":{"0":{},"1":{"cancel_a":{"plan":["cancel_a"],"target":0}},"2":{},"3":{"cancel_a":{"plan":["cancel_a"],"target":1}},"4":{"cancel_a":{"plan":["cancel_a"],"target":2}},"5":{"cancel_a":{"plan":["cancel_a"],"target":3}},"6":{},"7":{"cancel_a":{"plan":["cancel_a"],"target":4}},"8":{"cancel_a":{"plan":["cancel_a"],"target":6}},"9":{}}},"initial_state":0,"invariants":{"seats":{"value":3,"weights":{"free_a":1,"held_a":1,"issued_a":1}}},"markings":[{"free_a":3,"held_a":0,"issued_a":0},{"free_a":2,"held_a":1,"issued_a":0},{"free_a":2,"held_a":0,"issued_a":1},{"free_a":1,"held_a":2,"issued_a":0},{"free_a":1,"held_a":1,"issued_a":1},{"free_a":0,"held_a":3,"issued_a":0},{"free_a":1,"held_a":0,"issued_a":2},{"free_a":0,"held_a":2,"issued_a":1},{"free_a":0,"held_a":1,"issued_a":2},{"free_a":0,"held_a":0,"issued_a":3}],"mission_goals":{"reserve_all_a":{"goal":{"held_a":3},"role":"clerk"}},"places":["free_a","held_a","issued_a"],"primitive_edges":18},"free_b":{"actions":{"clerk":{"0":{"reserve_all_b":{"plan":["reserve_b","reserve_b","reserve_b"],"target":5},"reserve_b":{"plan":["reserve_b"],"target":1}},"1":{"issue_b":{"plan":["issue_b"],"target":2},"reserve_all_b":{"plan":["reserve_b","reserve_b"],"target":5},"reserve_b":{"plan":["reserve_b"],"target":3}},"2":{"reserve_b":{"plan":["reserve_b"],"target":4}},"3":{"issue_b":{"plan":["issue_b"],"target":4},"reserve_all_b":{"plan":["reserve_b"],"target":5},"reserve_b":{"plan":["reserve_b"],"target":5}},"4":{"issue_b":{"plan":["issue_b"],"target":6},"reserve_b":{"plan":["reserve_b"],"target":7}},"5":{"issue_b":{"plan":["issue_b"],"target":7},"reserve_all_b":{"plan":[],"target":5}},"6":{"reserve_b":{"plan":["reserve_b"],"target":8}},"7":{"issue_b":{"plan":["issue_b"],"target":8}},"8":{"issue_b":{"plan":["issue_b"],"target":9}},"9":{}},"manager":{"0":{},"1":{"cancel_b":{"plan":["cancel_b"],"target":0}},"2":{},"3":{"cancel_b":{"plan":["cancel_b"],"target":1}},"4":{"cancel_b":{"plan":["cancel_b"],"target":2}},"5":{"cancel_b":{"plan":["cancel_b"],"target":3}},"6":{},"7":{"cancel_b":{"plan":["cancel_b"],"target":4}},"8":{"cancel_b":{"plan":["cancel_b"],"target":6}},"9":{}}},"initial_state":0,"invariants":{"seats":{"value":3,"weights":{"free_b":1,"held_b":1,"issued_b":1}}},"markings":[{"free_b":3,"held_b":0,"issued_b":0},{"free_b":2,"held_b":1,"issued_b":0},{"free_b":2,"held_b":0,"issued_b":1},{"free_b":1,"held_b":2,"issued_b":0},{"free_b":1,"held_b":1,"issued_b":1},{"free_b":0,"held_b":3,"issued_b":0},{"free_b":1,"held_b":0,"issued_b":2},{"free_b":0,"held_b":2,"issued_b":1},{"free_b":0,"held_b":1,"issued_b":2},{"free_b":0,"held_b":0,"issued_b":3}],"mission_goals":{"reserve_all_b":{"goal":{"held_b":3},"role":"clerk"}},"places":["free_b","held_b","issued_b"],"primitive_edges":18}},"source_baseline":"0784572b923121881373e6fbcfeea5a8daf26176","source_sha256":"28b134bf2ab1557b17ef4433474075de02dd5a5796aad9dbf0d420dc4163921d","spec_sha256":"74a96c6428bedf4751746f0f935be96110cff0f10ac3f232ba7560d15db7a1cc"};
  let scenario = 'independent';
  let state;
  const byId = id => document.getElementById(id);
  function initial() {
    return {a:{state:model.lanes.free_a.initial_state,revision:0},
            b:{state:model.lanes.free_b.initial_state,revision:0}};
  }
  function call(lane, role, action, expected) {
    const local = state[lane];
    const table = model.lanes['free_'+lane];
    let status, plan = [];
    if (expected !== local.revision) status = 'STALE';
    else {
      const step = table.actions[role][String(local.state)][action];
      if (!step) status = 'DENIED';
      else if (!step.plan.length) status = 'ALREADY';
      else {
        local.state = step.target;
        local.revision++;
        status = 'OK';
        plan = step.plan;
      }
    }
    return {lane,status,revision:local.revision,plan};
  }
  function render(lane) {
    const local = state[lane];
    const table = model.lanes['free_'+lane];
    const marking = table.markings[local.state];
    byId('rev-'+lane).textContent = local.revision;
    const seats = byId('seats-'+lane), counts = byId('counts-'+lane);
    seats.replaceChildren(); counts.replaceChildren();
    for (const name of ['free','held','issued']) {
      const n = marking[name+'_'+lane];
      const group = document.createElement('div');
      group.className = 'seat-g'; group.dataset.name = name;
      group.setAttribute('aria-hidden','true');
      for(let i=0;i<n;i++){const dot = document.createElement('i');dot.className='seat';group.append(dot);}
      seats.append(group);
      const label = document.createElement('span');
      label.textContent = name.toUpperCase()+' '+n;
      counts.append(label);
    }
    seats.classList.remove('updated');
    if(local.revision) requestAnimationFrame(()=>seats.classList.add('updated'));
  }
  function reset() {
    state = initial();
    render('a');render('b');
    byId('receipts').replaceChildren();
    byId('execute').disabled = false;
    byId('result').textContent = scenario === 'independent'
      ? 'Both offices start with three free seats.'
      : 'Both calls target fresh office A at revision 0.';
  }
  function choose(value) {
    scenario=value;
    byId('independent').setAttribute('aria-pressed',String(value==='independent'));
    byId('race').setAttribute('aria-pressed',String(value==='race'));
    reset();
  }
  byId('independent').addEventListener('click',()=>choose('independent'));
  byId('race').addEventListener('click',()=>choose('race'));
  byId('reset').addEventListener('click',reset);
  byId('execute').addEventListener('click',()=>{
    if(byId('execute').disabled) return;
    const other = scenario==='independent'?'b':'a';
    const results=[call('a','clerk','reserve_all_a',0),
                   call(other,'clerk','reserve_all_'+other,0)];
    render('a');render('b');
    for(const receipt of results){
      const el=document.createElement('span');
      el.className='receipt'+(receipt.status==='STALE'?' stale':'');
      el.textContent='OFFICE '+receipt.lane.toUpperCase()+' / '+receipt.status+' / REV '+receipt.revision;
      byId('receipts').append(el);
    }
    byId('execute').disabled=true;
    byId('result').textContent=scenario==='independent'
      ?'Two OK replies; each office advances its own revision.'
      :'One OK, one STALE; the second call cannot reuse revision 0.';
  });
  reset();
})();
