// Only cosmetic budgets change. Use hysteresis to avoid switching on a single long frame.
(function(view) {
  let last = 0, slow = 0, fast = 0, avg = 16.7;
  view.sample = function(){
    const now = performance.now(), dt = now-last;
    last = now;
    if (MODE!=='playing' || dt>150 || dt<4) return;
    avg += (dt-avg)*.09;
    slow = avg>24 ? slow+1 : 0;
    fast = avg<19 ? fast+1 : 0;
    if (slow>=14 || G.enemies.length>=180) {
      view.quality = G.enemies.length>=180 ? 0 : Math.max(0,view.quality-1);
      slow = fast = 0;
    } else if (fast>=100 && G.enemies.length<145) {
      view.quality = Math.min(2,view.quality+1);
      fast = 0;
    }
  };
})(iso41);
