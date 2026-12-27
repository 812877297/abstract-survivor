/* ==========================================================================
 * V4.6.39 —— Muse v4.6.38 复测残留最小修复（在 V4.6.38 之上的最外层增量补丁）
 *  1) 武器名称统一：v4616WeaponDisplayName 不再被角色专属 arm（如“需求空投”）污染；
 *     未进化返回基础武器名，已进化返回唯一进化名 EVO[id].name，与选卡/HUD/暂停/结算/图鉴一致。
 *  2) 查岗飘字去重：头顶只保留短伤害标记（如 −6 HP），完整危险文案只由统一横幅/范围圈承载。
 * 只做增量包装；不碰存档、解锁、每日记录、移动端操作和统一结算链路。
 * ========================================================================== */
(function(){
  'use strict';
  var ver = '4.6.39';

  /* ---------- 1) 武器显示名：规范基础名 / 唯一进化名 ---------- */
  var prevDisplay = null;
  try{ prevDisplay = (typeof v4616WeaponDisplayName === 'function') ? v4616WeaponDisplayName : null; }catch(e){}
  try{
    v4616WeaponDisplayName = function(id){
      try{
        var w = null;
        if(typeof G !== 'undefined' && G && G.player && Array.isArray(G.player.weapons)){
          for(var i = 0; i < G.player.weapons.length; i++){
            var it = G.player.weapons[i];
            if(it && it.id === id){ w = it; break; }
          }
        }
        if(w && w.evolved && typeof EVO !== 'undefined' && EVO[id] && EVO[id].name) return String(EVO[id].name);
        if(typeof WEAPONS !== 'undefined' && WEAPONS[id] && WEAPONS[id].name) return String(WEAPONS[id].name);
      }catch(e){}
      try{ return prevDisplay ? prevDisplay(id) : String(id == null ? '武器' : id); }catch(e){ return String(id == null ? '武器' : id); }
    };
    try{ window.v4616WeaponDisplayName = v4616WeaponDisplayName; }catch(e){}
  }catch(e){}

  /* ---------- 2) pushText：查岗只留短伤害标记，去掉重复的“查岗”完整文案 ---------- */
  var pushTextWrapped = false;
  try{
    if(typeof pushText === 'function'){
      var __m39PushText = pushText;
      pushText = function(o){
        try{
          if(o && typeof o.text === 'string' && /^查岗/.test(o.text)){
            var m = o.text.match(/[−\-–]\s*\d+(?:\.\d+)?\s*HP/i);
            if(m) o.text = m[0].replace(/^\-\s*/, '−').replace(/\s+/g, ' ');
            else o.text = '受击';
          }
        }catch(e){}
        return __m39PushText.apply(this, arguments);
      };
      pushTextWrapped = true;
      try{ window.pushText = pushText; }catch(e){}
    }
  }catch(e){}

  try{
    window.__muse39 = {
      version: ver,
      weaponDisplayName: function(id){ try{ return v4616WeaponDisplayName(id); }catch(e){ return String(id || ''); } },
      pushTextWrapped: pushTextWrapped
    };
  }catch(e){}
})();