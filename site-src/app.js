/* Deterministic reference replay, compiled from the checked-in venue spec. */
(() => {
  'use strict';
  const model = REFERENCE_DATA;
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
