/* Visual lobby navigation only. Economy, roster, draw transaction and save stay in idle-core/game. */
(()=>{
 const banner=document.getElementById('summonBanner');
 if(!banner)return;
 const views={featured:document.getElementById('summonFeaturedView'),standard:document.getElementById('summonStandardView'),exchange:document.getElementById('summonExchangeView')};
 const tabs=[...banner.querySelectorAll('.summon-lobby-tabs button')];
 const rates=document.getElementById('summonRateDetails');
 const exchange=document.getElementById('exchangeDetails');
 const catalog=document.getElementById('summonStandardCatalog');
 function show(name,showRates=false){
  if(!Object.hasOwn(views,name))return;
  for(const [key,view] of Object.entries(views))view.hidden=key!==name;
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.summonView===name));
  if(name==='exchange')exchange.open=true;
  else exchange.open=false;
  catalog.open=Boolean(showRates);
  rates.open=Boolean(showRates);
  banner.scrollTop=0;
  if(showRates){rates.scrollIntoView({block:'nearest'});rates.querySelector('summary').focus({preventScroll:true})}
 }
 banner.addEventListener('click',event=>{
  const button=event.target.closest('[data-summon-view]');
  if(button)show(button.dataset.summonView,button.hasAttribute('data-summon-rates'));
 });
 // If the last result was opened from the shard exchange, its normal action dock
 // remains usable. The banner's exchange view itself never exposes draw controls.
})();
