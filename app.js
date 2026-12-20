(() => {
  'use strict';
  const all = Array.isArray(window.FATUM_CARDS) ? window.FATUM_CARDS.slice() : [];
  const $ = id => document.getElementById(id);
  const storageKey = 'fatum-stands-randomizer-v1';
  let used = new Set();
  let picked = null;
  let noRepeats = true;
  let includeAdvanced = false;
  let series = '';

  function load() {
    try {
      const obj = JSON.parse(localStorage.getItem(storageKey) || '{}');
      if (Array.isArray(obj.used)) used = new Set(obj.used.filter(id => all.some(c => c.id===id)));
      if (typeof obj.noRepeats === 'boolean') noRepeats = obj.noRepeats;
      if (typeof obj.includeAdvanced === 'boolean') includeAdvanced = obj.includeAdvanced;
      if (typeof obj.series === 'string') series = obj.series;
    } catch (e) { /* storage may be disabled */ }
  }
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify({used:[...used],noRepeats,includeAdvanced,series})); } catch (e) {}
  }
  function eligible() { return all.filter(c => (includeAdvanced || !c.advanced) && (!series || c.series === series)); }
  function available() { const e=eligible();return noRepeats ? e.filter(c => !used.has(c.id)) : e; }
  function randIndex(n) {
    if (window.crypto?.getRandomValues) {
      const buf = new Uint32Array(1), limit = Math.floor(4294967296/n)*n;
      do { window.crypto.getRandomValues(buf); } while (buf[0] >= limit);
      return buf[0] % n;
    }
    return Math.floor(Math.random()*n);
  }
  function render() {
    const e=eligible(), remaining=available();
    $('remaining').textContent=String(remaining.length);
    $('dealt').textContent=String(noRepeats ? e.length-remaining.length : used.size);
    $('poolSize').textContent=String(e.length);
    $('totalLabel').textContent=e.length+' карт';
    $('progress').style.width=e.length && noRepeats ? ((e.length-remaining.length)/e.length*100).toFixed(2)+'%' : '0%';
    $('drawButton').disabled=e.length===0;
    $('noRepeats').checked=noRepeats;$('includeAdvanced').checked=includeAdvanced;$('seriesFilter').value=series;
  }
  function draw() {
    let list=available();
    if (!list.length) {
      if (!eligible().length) { $('status').textContent='В этой категории нет карт.'; return; }
      used = new Set();list=available();
      $('status').textContent='Колода закончилась — она перемешана заново.';
    }
    const card=list[randIndex(list.length)];
    if(!card)return;
    used.add(card.id);picked=card;
    $('placeholder').hidden=true;$('cardImage').hidden=false;
    $('cardImage').src=card.image;$('cardImage').alt=card.name;
    $('cardPart').textContent=card.series+(card.advanced?' · Высшая форма':'');
    $('cardName').textContent=card.name;
    $('status').textContent='Карта №'+(all.indexOf(card)+1)+' вытянута. '+(noRepeats?'Повтора не будет до обновления колоды.':'Повторы разрешены.');
    save();render();
  }
  function reset() {
    used.clear();picked=null;
    $('placeholder').hidden=false;$('cardImage').hidden=true;
    $('cardImage').removeAttribute('src');
    $('cardPart').textContent='Карта ещё не выбрана';
    $('cardName').textContent='Твой ход';
    $('status').textContent='Колода перемешана. Можно вытянуть первую карту.';
    save();render();
  }
  load();
  for(const name of [...new Set(all.map(c=>c.series))]) {
    const o=document.createElement('option');o.value=name;o.textContent=name;$('seriesFilter').appendChild(o);
  }
  if(![...$('seriesFilter').options].some(o=>o.value===series))series='';
  $('drawButton').addEventListener('click',draw);
  $('resetButton').addEventListener('click',reset);
  $('noRepeats').addEventListener('change',e=>{noRepeats=e.target.checked;save();render();});
  $('includeAdvanced').addEventListener('change',e=>{includeAdvanced=e.target.checked;save();render();});
  $('seriesFilter').addEventListener('change',e=>{series=e.target.value;save();render();});
  $('cardImage').addEventListener('click',()=>{if(!picked)return;$('zoomImage').src=picked.image;$('zoomDialog').showModal();});
  $('closeZoom').addEventListener('click',()=>$('zoomDialog').close());
  $('zoomDialog').addEventListener('click',e=>{if(e.target===$('zoomDialog'))$('zoomDialog').close();});
  $('placeholder').hidden=false;
  render();
  if(new URLSearchParams(location.search).has('preview'))draw();
})();
