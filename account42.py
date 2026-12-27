"""Display actual wallet receipts separately from classic in-run earnings."""


def enhance_account(s):
    def patch(old, new):
        nonlocal s
        if s.count(old) != 1:
            raise ValueError(('account42', old[:100], s.count(old)))
        s = s.replace(old, new)

    # Neither the save schema nor the game object contains this transient UI ledger.
    anchor = 'function dailyAdd(key, n){'
    patch(anchor, """const receipts42 = new WeakMap();
function receipt42(game) {
  let row = receipts42.get(game);
  if (!row) {
    row = {stage:0, daily:0, firstGoal:0, achievement:0};
    receipts42.set(game,row);
  }
  return row;
}
""" + anchor)
    stage = "if(rw.gold){ addGold(rw.gold); parts.push('G+' + rw.gold); }"
    patch(stage, """if(rw.gold){
    const beforeStage42 = G.gold;
    addGold(rw.gold);
    receipt42(G).stage += G.gold - beforeStage42;
    parts.push('G+' + rw.gold);
  }""")
    for anchor, field in [
        ("PROF.gold = (PROF.gold || 0) + def.reward;", "daily"),
        ("PROF.gold = (PROF.gold || 0) + a.reward;", "achievement"),
        ("PROF.gold = (PROF.gold || 0) + 80;", "firstGoal"),
    ]:
        patch(anchor, "const beforeWallet42 = PROF.gold || 0;\n      " + anchor +
              "\n      if (G && !G.v45) receipt42(G)." + field + " += PROF.gold - beforeWallet42;")
    anchor = "      // 金币对账\n      if(exitInfo){"
    patch(anchor, """      // Stage gold is part of the run. Daily and achievement credits went directly to the wallet.
      var received42 = G && receipts42.get(G);
      if (G && G.v46 && G.v46.classic && G.v46.classic.active) {
        m.goldLines.push('阶段奖励  +G' + uniFmtNum(received42 ? received42.stage : 0) + '（已计入局内金币）');
      }
      if (received42) {
        for (const [key, label] of [['daily','每日任务'], ['firstGoal','首局目标'], ['achievement','成就奖励']]) {
          if (received42[key]) m.goldLines.push(label + '  +G' + uniFmtNum(received42[key]) + '（已直接入账）');
        }
      }
      if(exitInfo){""")
    patch("""        m.goldLines.push('保留比例：50%（主动退出按局内金币的一半保留）');
        m.goldLines.push('结算前金币：G' + uniFmtNum(exitInfo.hadGold) + '（局内） · 实际到账：' + (keep > 0 ? ('G' + uniFmtNum(keep) + '（已入账）') : '本局未获得金币'));""",
          """        m.goldLines.push('局内金币  G' + uniFmtNum(exitInfo.hadGold) + ' · 主动退出保留 50%');
        m.goldLines.push('退出保留金币  +G' + uniFmtNum(keep) + '（本次到账）');""")
    patch("m.goldLines.push('余额变化：G' + uniFmtNum(pre) + ' → G' + uniFmtNum(post) + (post - pre === keep ? '（与到账一致）' : ''));",
          "m.goldLines.push('退出前后余额  G' + uniFmtNum(pre) + ' → G' + uniFmtNum(post));")
    # Never present a fallback choice as last played. weaponId is the weapon that actually spawned.
    patch("""    var wid = cfgWeaponId38(cfg);
    return '上次：' + modeName38(cfg.mode) + ' · ' + charName38(cfg.char) + ' · ' + weaponShort38(wid) + ' · ' + (cfg.rule ? ruleShort38(cfg.rule) : '无制度');""",
          """    const last = P38().lastStart;
    const saved = last && last.mode && last.char;
    const shown = saved ? last : cfg;
    const wid = shown.weaponId || shown.weapon;
    const weapon = wid ? weaponShort38(wid) : (saved ? '默认武器' : weaponShort38(cfgWeaponId38(cfg)));
    return (saved ? '上次：' : '当前：') + modeName38(shown.mode) + ' · ' + charName38(shown.char) + ' · ' + weapon + ' · ' + (shown.rule ? ruleShort38(shown.rule) : '无制度');""")
    patch("var hint = ev ? ('协同：' + passiveName38(ev.base) + ' → ' + ev.evoName) : '直接开局 · 已记住上次配置';",
          "var hint = ev ? ('推荐构筑：' + weaponShort38(wid) + ' + ' + passiveName38(ev.base) + ' → ' + ev.evoName) : '点击直接开局';")
    patch("var lastSub = isNewPlayer38() ? '正常上班 · 打工人（推荐首局）' : (modeName38(cfg.mode) + ' · ' + charName38(cfg.char));",
          """var saved42 = P38().lastStart;
    var lastSub = isNewPlayer38() ? '正常上班 · 打工人（推荐首局）' :
      (modeName38(saved42 ? saved42.mode : cfg.mode) + ' · ' + charName38(saved42 ? saved42.char : cfg.char));""")
    patch("id:'last', title:'上次模式', sub:lastSub", "id:'last', title:saved42?'上次模式':'当前模式', sub:lastSub")
    return s
