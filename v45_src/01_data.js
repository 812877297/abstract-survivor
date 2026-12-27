/* ==================== V4.5 剧情闯关 · 数据配置（数据驱动） ==================== */
const V45_VERSION = '4.5.1';
const V45_MAP_THEMES = ['office','hell','beach','cyber','board'];
if(!THEMES.board){
  THEMES.board = { name:'董事会大楼', bg:'#1C1B32', grid:'#2E2B50', wm:'rgba(255,210,63,0.055)', wmg:'董资上市并购股金', accent:'#FFD23F', hit:['董事会决议 +1','资本又赢麻了','高管电梯到层','股价 +1%'] };
}
const V45_CHAPTERS = [
  { id:1, name:'新人入职', theme:'office', subtitle:'普通办公室', color:'#4D96FF', desc:'从底层工位开始，熟悉打工人的生存法则。', preview:'打印机还在吐纸，主管已经在走廊尽头等你了。' },
  { id:2, name:'KPI 地狱', theme:'hell', subtitle:'地狱公司', color:'#FF6B35', desc:'流水线永不停歇，绩效文件决定谁被末位淘汰。', preview:'红色警报亮起，KPI 监工正在靠近……' },
  { id:3, name:'摸鱼海滩', theme:'beach', subtitle:'摸鱼海滩', color:'#2ED3B7', desc:'海浪、遮阳伞和摸鱼鸭——甲方说这也是为了工作。', preview:'海风里混着甲方的催稿声：太阳暴君升起来了。' },
  { id:4, name:'互联网深渊', theme:'cyber', subtitle:'互联网战场', color:'#8B5CF6', desc:'数据裂缝、404 和过载的服务器，没有人能准时下班。', preview:'服务器指示灯疯狂闪烁，深渊里传来乱码。' },
  { id:5, name:'董事会终局', theme:'board', subtitle:'董事会大楼', color:'#FFD23F', desc:'电梯直达顶层，终极 CEO 周一在会议室等你。', preview:'顶层会议室的门缓缓打开——最终周一，来了。' }
];
const V45_ROUTES = {
  safe:   { id:'safe',   name:'安全路线', color:'#2ED3B7', desc:'开局附带 1 个回血道具；敌人不强化；异变更温和；金币收益 ×0.9。', goldMul:0.9, mods:['enemyFast','twoWeapons','xpDoubleHalfHp','fileRain'], startHeal:1, extraElites:0, eliteHpMul:1, startWeaponUp:0, extraBonus:0, fragBonus:0 },
  danger: { id:'danger', name:'危险路线', color:'#FF3B30', desc:'每关额外出现精英（生命 ×1.25）；击杀金币 +20%；首通金币 ×1.25；开局必掉稀有宝箱。', goldMul:1.25, mods:['enemyFast','deathBoom','fileRain','dangerZones','doubleElites'], startHeal:0, extraElites:1, eliteHpMul:1.25, startWeaponUp:0, extraBonus:0, fragBonus:0, chestOnStart:'rare' },
  reward: { id:'reward', name:'奖励路线', color:'#FFD23F', desc:'开局武器等级 +1，并出现 2 个额外补给；皮肤碎片/图鉴掉率提高；金币收益 ×1.1；异变更偏向机制挑战。', goldMul:1.1, mods:['deathBoom','twoWeapons','fileRain','dangerZones','enemyFast'], startHeal:0, extraElites:0, eliteHpMul:1, startWeaponUp:1, extraBonus:2, fragBonus:1, chestOnStart:'normal' }
};
const V45_ROUTE_ORDER = ['safe','danger','reward'];
const V45_MODIFIERS = {
  enemyFast:    { id:'enemyFast', name:'全员加速', glyph:'⚡', color:'#FF9F1C', tip:'全体敌人移动速度翻倍' },
  twoWeapons:   { id:'twoWeapons', name:'双武器限制', glyph:'2', color:'#4D96FF', tip:'玩家只允许前两把武器生效，新武器选项不再出现' },
  deathBoom:    { id:'deathBoom', name:'死亡爆炸', glyph:'爆', color:'#FF3B30', tip:'普通敌人死亡后会原地延迟爆炸，注意红圈' },
  xpDoubleHalfHp:{ id:'xpDoubleHalfHp', name:'拿命换经验', glyph:'½', color:'#FF5C8A', tip:'经验获取翻倍，但玩家最大生命减半' },
  fileRain:     { id:'fileRain', name:'文件雨', glyph:'雨', color:'#B45309', tip:'天降文件雨：定期在周围出现落点预警和伤害' },
  dangerZones:  { id:'dangerZones', name:'危险地带', glyph:'危', color:'#E63946', tip:'地图随机生成周期性危险区域' },
  doubleElites: { id:'doubleElites', name:'精英翻倍', glyph:'精', color:'#FFD23F', tip:'关卡内精英敌人数量翻倍' }
};
const V45_MOD_IDS = ['enemyFast','twoWeapons','deathBoom','xpDoubleHalfHp','fileRain','dangerZones','doubleElites'];
const V45_FRAME_NAMES = { blueprint:'蓝图头像框', fire:'烈焰头像框', wave:'海浪头像框', glitch:'故障头像框', gold:'鎏金头像框', crown:'王冠头像框' };
const V45_ACTION_NAMES = { protect:'动作「护桌」', dodge:'动作「滑步闪避」', chill:'动作「沙滩躺平」', reconnect:'动作「断线重连」', clap:'动作「会议鼓掌」', table:'动作「拍桌」', shake:'动作「鸭鸭摇摆」' };
const V45_CODEX_NAMES = { badge:'员工工牌', printer:'失控打印机', conveyor:'移动流水线', safe:'安全区域', coconut:'冰椰补给', duck:'摸鱼鸭', virus:'感染病毒', server:'服务器核心', core:'公司核心服务器', chair:'会议桌' };
const V45_BOSSES = {
  wang:        { id:'wang', name:'王经理', title:'主管', glyph:'王', color:'#4D96FF', hp:3600, r:44, sp:58, dmg:24, ai:'wang', phases:[{at:1,name:'训话阶段'},{at:0.7,name:'文件轰炸'},{at:0.35,name:'会议风暴'}] },
  zhang:       { id:'zhang', name:'张总', title:'KPI 监工', glyph:'张', color:'#FF3B30', hp:4600, r:48, sp:64, dmg:28, ai:'zhang', phases:[{at:1,name:'怒火中烧'},{at:0.72,name:'红色危险区'},{at:0.35,name:'KPI 狂暴'}] },
  sun:         { id:'sun', name:'太阳暴君', title:'甲方', glyph:'阳', color:'#FF9F1C', hp:4800, r:50, sp:52, dmg:28, ai:'sun', phases:[{at:1,name:'日光初照'},{at:0.7,name:'烈日灼烧'},{at:0.35,name:'暴晒狂怒'}] },
  '404':       { id:'404', name:'互联网魔王 404', title:'404', glyph:'4', color:'#8B5CF6', hp:5200, r:52, sp:74, dmg:30, ai:'404', phases:[{at:1,name:'乱码弹幕'},{at:0.7,name:'数据裂缝'},{at:0.35,name:'服务器过载'}] },
  ceo:         { id:'ceo', name:'终极 CEO 周一', title:'CEO', glyph:'周', color:'#111827', hp:6200, r:58, sp:62, dmg:34, ai:'ceo', phases:[{at:1,name:'资本压迫'},{at:0.7,name:'全员加班'},{at:0.35,name:'终极 KPI 狂暴'}] },
  boss_office: { id:'boss_office', name:'真·幕后老板', title:'老板', glyph:'老', color:'#7C3AED', hp:5600, r:52, sp:64, dmg:30, ai:'wang', phases:[{at:1,name:'老板巡视'},{at:0.65,name:'文件山'},{at:0.3,name:'秘密会议'}] },
  contract:    { id:'contract', name:'合同收割者', title:'地狱', glyph:'合', color:'#E63946', hp:5600, r:52, sp:66, dmg:30, ai:'zhang', phases:[{at:1,name:'条款轰炸'},{at:0.68,name:'违约金'},{at:0.32,name:'无限续签'}] },
  duckking:    { id:'duckking', name:'深海鸭霸', title:'鸭王', glyph:'霸', color:'#0F766E', hp:5200, r:50, sp:56, dmg:28, ai:'sun', phases:[{at:1,name:'浪涌'},{at:0.7,name:'鸭群召唤'},{at:0.35,name:'深海漩涡'}] },
  server404:   { id:'server404', name:'404 幽灵', title:'隐藏终端', glyph:'?', color:'#22D3EE', hp:5800, r:50, sp:80, dmg:32, ai:'404', phases:[{at:1,name:'乱码侵袭'},{at:0.68,name:'数据裂缝'},{at:0.32,name:'彻底过载'}] },
  chairman:    { id:'chairman', name:'董事长', title:'最终考核', glyph:'董', color:'#FFD23F', hp:9200, r:62, sp:74, dmg:42, ai:'chairman', phases:[{at:1,name:'资本压迫'},{at:0.68,name:'董事会裁决'},{at:0.32,name:'终极清算'}] }
};
const V45_MAIN_BOSS_IDS = ['wang','zhang','sun','404','ceo'];

function v45Cfg(o){
  o = o || {};
  o.enemies = o.enemies || ['韭','卷'];
  o.facilities = o.facilities || [];
  o.modifiers = o.modifiers || ['enemyFast','twoWeapons','deathBoom','xpDoubleHalfHp','fileRain','dangerZones','doubleElites'];
  o.spawnWaves = o.spawnWaves || [];
  o.objectives = o.objectives || [];
  o.rewards = o.rewards || {};
  o.rewards.first = o.rewards.first || { gold:80, mastery:10 };
  o.rewards.repeat = o.rewards.repeat || { gold:6, mastery:2 };
  o.duration = o.duration || 150;
  if(o.boss && typeof o.boss === 'string') o.bossId = o.boss;
  return o;
}
const V45_STAGES = {};
function v45AddStage(o){
  o = v45Cfg(o);
  V45_STAGES[o.stageId] = o;
  return o;
}

/* ---------- 第一章：新人入职（普通办公室） ---------- */
v45AddStage({
  stageId:'1-1', chapterId:1, order:1, name:'入职培训', icon:'培', mapTheme:'office', tutorial:true,
  desc:'第一天上班：学会走位、自动攻击、升级和技能，坚持完成 100 秒在岗培训，顺便让 40 个实习生知道谁才是正式工。',
  duration:180, enemies:['韭','卷'], spawnRate:1.55, spawnPool:['韭','韭','韭','卷'],
  spawnWaves:[{t:0, units:[['韭',6]]},{t:20, units:[['韭',8],['卷',2]]},{t:50, units:[['韭',10],['卷',3]]},{t:90, units:[['韭',8],['钟',3]]},{t:125, units:[['韭',10],['卷',4]]}],
  objectives:[
    { type:'survive', key:'training', label:'完成在岗培训 100 秒', count:100 },
    { type:'kill', key:'interns', label:'击败实习生', count:40, filter:'韭' },
    { type:'collect', key:'badge', label:'收集员工工牌', count:4, itemKind:'badge', glyph:'牌', color:'#4D96FF', dropFilter:'韭', dropEvery:6, initial:1 }
  ],
  facilities:['coffee','vending'],
  bonus:{ count:2, label:'额外培训咖啡', glyph:'☕', color:'#B45309', positions:[[-150,110],[160,-145]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'bonusAll' }, star3Text:'收集全部额外培训咖啡（2/2）',
  rewards:{ first:{ gold:80, mastery:10, codex:'badge', storyFrag:1 }, repeat:{ gold:6, mastery:2 }, star3:{ title:'入职标兵', hint:'连续三关无死亡通关，可发现「老板秘密办公室」' } }
});
v45AddStage({
  stageId:'1-2', chapterId:1, order:2, name:'打印机暴走', icon:'印', mapTheme:'office',
  desc:'四台失控打印机散落在办公室，不断喷射文件怪物。找到并靠近它们，用你的攻击把它们拆成废铁，并撑过 110 秒暴走期。',
  duration:190, enemies:['韭','卷','钟'], spawnRate:1.48, spawnPool:['韭','卷','钟'],
  spawnWaves:[{t:0, units:[['韭',5]]},{t:25, units:[['卷',5],['韭',5]]},{t:55, units:[['钟',4],['卷',4]]},{t:85, units:[['韭',10],['钟',4]]},{t:125, units:[['卷',6],['钟',4]]}],
  objectives:[
    { type:'destroy', key:'printer', label:'摧毁失控打印机', count:4, kind:'printer', hp:220, positions:[[-260,-150],[255,-135],[0,235],[0,-255]] },
    { type:'survive', key:'printerSurvive', label:'撑过暴走期 110 秒', count:110 }
  ],
  facilities:['coffee','vending'],
  bonus:{ count:2, label:'额外废纸资料', glyph:'纸', color:'#B45309', positions:[[-130,55],[140,80]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'bonusAll' }, star3Text:'收集全部额外废纸资料（2/2）',
  rewards:{ first:{ gold:100, mastery:12, codex:'printer', storyFrag:1 }, repeat:{ gold:8, mastery:2 }, star3:{ frame:'blueprint', hint:'注意：失控设施也可用「危险路线」获取更多奖励' } }
});
v45AddStage({
  stageId:'1-3', chapterId:1, order:3, name:'工位保卫战', icon:'桌', mapTheme:'office',
  desc:'你的工位出现在地图中央。敌人会优先冲向工位，坚持 150 秒，别让工位被拆了。',
  duration:190, enemies:['韭','卷','钟','催'], spawnRate:1.65, spawnPool:['韭','卷','韭','钟'], spawnGoal:'structure', spawnGoalRatio:0.68,
  spawnWaves:[{t:0, units:[['韭',5]]},{t:30, units:[['卷',4],['韭',5]]},{t:60, units:[['钟',5],['催',1]]},{t:90, units:[['卷',5],['催',2]]},{t:125, units:[['卷',6],['催',2]]}],
  objectives:[
    { type:'defend', key:'desk', label:'保护中央工位 150 秒', count:150, struct:{ kind:'workstation', name:'我的工位', hp:1000, x:0, y:0, r:46 } },
    { type:'kill', key:'guardKills', label:'清理骚扰敌人', count:60 }
  ],
  facilities:['coffee','vending'], playerStart:[0,170],
  bonus:{ count:2, label:'额外护桌工具', glyph:'锤', color:'#4D96FF', positions:[[-180,110],[185,-120]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'structHp', value:0.8 }, star3Text:'工位耐久损失不超过 20%（剩余 ≥80%）',
  rewards:{ first:{ gold:120, mastery:15, storyFrag:1 }, repeat:{ gold:8, mastery:2 }, star3:{ action:'protect', hint:'工位/服务器耐久是一星之外的重要挑战目标' } }
});
v45AddStage({
  stageId:'1-4', chapterId:1, order:4, name:'主管来了', icon:'王', mapTheme:'office', isBoss:true, bossId:'wang',
  desc:'主管王经理亲自下场：三阶段战斗。召唤普通员工、文件轰炸和会议危险区域轮番上阵，阶段转换会掉落续命咖啡。',
  duration:285, enemies:['韭','卷'], spawnRate:1.18, spawnPool:['韭','卷'], bossAdds:true, bossHpMul:3.4, bossDmgTakenMul:0.85,
  spawnWaves:[{t:0, units:[['韭',4]]},{t:120, units:[['韭',6],['卷',3]]}],
  objectives:[ { type:'boss', key:'wang', label:'击败主管 王经理', count:1, bossId:'wang' } ],
  facilities:['coffee','vending'],
  bonus:{ count:2, label:'额外会议纪要', glyph:'纪', color:'#4D96FF', positions:[[-170,105],[170,105]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'timeUnder', value:165 }, star3Text:'165 秒内击败王经理',
  rewards:{ first:{ gold:180, mastery:20, medal:1, contract:1, skinShard:1, storyFrag:2 }, repeat:{ gold:12, mastery:3 }, star3:{ title:'新人克星', hint:'通关第一章，电梯将通往第二章「KPI 地狱」' } }
});

/* ---------- 第二章：KPI 地狱（地狱公司） ---------- */
v45AddStage({
  stageId:'2-1', chapterId:2, order:1, name:'996 流水线', icon:'线', mapTheme:'hell',
  desc:'移动流水线来回拉扯，危险电路和文件炮台持续运转。在移动区域里存活 120 秒并清理足够敌人。',
  duration:175, enemies:['韭','卷','钟','催','饼'], spawnRate:1.65, spawnPool:['韭','卷','钟','催','饼'],
  spawnWaves:[{t:0, units:[['韭',6]]},{t:25, units:[['卷',5],['钟',4]]},{t:55, units:[['催',2],['饼',4]]},{t:85, units:[['卷',5],['钟',5]]},{t:120, units:[['卷',6],['钟',4],['催',2]]}],
  objectives:[ { type:'survive', key:'survive', label:'在流水线存活 120 秒', count:120 }, { type:'kill', key:'lineKills', label:'清理流水线敌人', count:100 } ],
  facilities:['conveyor','circuit','cannon','hellServer'],
  bonus:{ count:2, label:'额外绩效表', glyph:'绩', color:'#FFD23F', positions:[[-150,-40],[155,50]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'kills', value:130 }, star3Text:'本关累计击杀 ≥130',
  rewards:{ first:{ gold:120, mastery:14, codex:'conveyor', storyFrag:1 }, repeat:{ gold:8, mastery:2 }, star3:{ frame:'fire', hint:'KPI 监工出现后，安全区域才会解锁' } }
});
v45AddStage({
  stageId:'2-2', chapterId:2, order:2, name:'KPI 追杀', icon:'追', mapTheme:'hell',
  desc:'强化后的 KPI 监工持续追踪你。先撑过 45 秒追杀，再击败监工解锁安全区域并脱离战斗。',
  duration:200, enemies:['韭','卷','钟'], spawnRate:1.5, spawnPool:['韭','卷','钟'], supervisorHpMul:3.4,
  spawnWaves:[{t:0, units:[['卷',4],['韭',4]]},{t:35, units:[['钟',4],['卷',4]]},{t:70, units:[['韭',8],['钟',4]]},{t:110, units:[['卷',6],['钟',4]]}],
  objectives:[
    { type:'survive', key:'kpirun', label:'在 KPI 追杀下坚持 45 秒', count:45 },
    { type:'kill', key:'supervisor', label:'击败 KPI 监工', count:1, filter:'监工' },
    { type:'escape', key:'safeexit', label:'进入安全区域', count:1, requires:['supervisor','kpirun'], x:-250, y:185, r:80 }
  ],
  facilities:['conveyor','circuit','cannon'],
  bonus:{ count:2, label:'额外员工手册', glyph:'册', color:'#FFD23F', positions:[[130,100],[-110,-110]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'timeUnder', value:75 }, star3Text:'75 秒内击败监工并进入安全区',
  rewards:{ first:{ gold:130, mastery:15, codex:'safe', storyFrag:1 }, repeat:{ gold:8, mastery:2 }, star3:{ action:'dodge', hint:'击败监工后，地图上的蓝色安全门会解锁' } }
});
v45AddStage({
  stageId:'2-3', chapterId:2, order:3, name:'末位淘汰', icon:'淘', mapTheme:'hell',
  desc:'在末位淘汰中撑过 60 秒并收集 6 份绩效文件，精英怪会持续追击。收齐文件且撑过考核后逃生门启动，冲向出口。',
  duration:170, enemies:['韭','卷','钟'], spawnRate:1.46, spawnPool:['韭','卷','钟'], chaseElite:'KPI', chaseEliteEvery:7,
  spawnWaves:[{t:0, units:[['韭',5]]},{t:22, units:[['卷',4],['钟',4]]},{t:50, units:[['韭',8],['卷',4]]},{t:95, units:[['卷',6],['钟',4]]}],
  objectives:[
    { type:'survive', key:'lastplace', label:'撑过末位淘汰 60 秒', count:60 },
    { type:'collect', key:'file', label:'收集绩效文件', count:6, itemKind:'file', glyph:'绩', color:'#FFD23F', worldPositions:[[-300,-190],[290,-190],[-310,175],[310,190],[0,-290],[175,15]] },
    { type:'escape', key:'exitdoor', label:'冲向逃生门', count:1, requires:['file','lastplace'], x:0, y:290, r:82 }
  ],
  facilities:['conveyor','circuit','cannon'],
  bonus:{ count:2, label:'额外绩效附件', glyph:'附', color:'#FF9F1C', positions:[[-135,-60],[140,60]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'bonusAll' }, star3Text:'收集全部额外绩效附件（2/2）',
  rewards:{ first:{ gold:140, mastery:16, skinShard:1, storyFrag:1 }, repeat:{ gold:8, mastery:2 }, star3:{ title:'末位逆转', hint:'收集品会发光并显示距离提示；全部收齐后逃生门自动开启' } }
});
v45AddStage({
  stageId:'2-4', chapterId:2, order:4, name:'张总的怒火', icon:'张', mapTheme:'hell', isBoss:true, bossId:'zhang',
  desc:'KPI 监工张总多阶段暴走：红色危险区域、KPI 压力波、最终狂暴。躲开红圈与扩散压力环，阶段转换会掉落续命咖啡。',
  duration:285, enemies:['韭','卷'], spawnRate:1.2, spawnPool:['韭','卷'], bossAdds:true, bossHpMul:3.0, bossDmgTakenMul:0.72, bossPhaseHeal:2,
  spawnWaves:[{t:0, units:[['卷',3]]},{t:120, units:[['韭',6],['卷',3]]}],
  objectives:[ { type:'boss', key:'zhang', label:'击败 KPI 监工 张总', count:1, bossId:'zhang' } ],
  facilities:['circuit','cannon'],
  bonus:{ count:2, label:'额外 KPI 报表', glyph:'表', color:'#FFD23F', positions:[[-160,110],[165,110]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'timeUnder', value:180 }, star3Text:'180 秒内击败张总',
  rewards:{ first:{ gold:220, mastery:22, medal:2, contract:2, skinShard:1, storyFrag:2 }, repeat:{ gold:12, mastery:3 }, star3:{ title:'KPI 粉碎机', frame:'fire', hint:'通关第二章，电梯将通往第三章「摸鱼海滩」' } }
});

/* ---------- 第三章：摸鱼海滩 ---------- */
v45AddStage({
  stageId:'3-1', chapterId:3, order:1, name:'逃离工位', icon:'逃', mapTheme:'beach',
  desc:'穿越海滩，坚持 60 秒并收集 7 份补给，然后抵达海滩出口。注意周期海浪，躲进遮阳伞安全区。',
  duration:200, enemies:['韭','卷','钟','饼'], spawnRate:1.46, spawnPool:['韭','卷','钟','饼'],
  spawnWaves:[{t:0, units:[['韭',5]]},{t:28, units:[['卷',4],['饼',3]]},{t:60, units:[['钟',4],['卷',4]]},{t:100, units:[['卷',5],['饼',4]]}],
  objectives:[
    { type:'survive', key:'beachhold', label:'在海滩撑过 60 秒', count:60 },
    { type:'collect', key:'supply', label:'收集海滩补给', count:7, itemKind:'supply', glyph:'补', color:'#2ED3B7', worldPositions:[[-310,-180],[-180,-250],[60,-260],[280,-170],[310,150],[-100,240],[185,35]] },
    { type:'escape', key:'beachexit', label:'抵达海滩出口', count:1, requires:['supply','beachhold'], x:-330, y:240, r:85 }
  ],
  facilities:['waves','umbrella','stall','sunZone'], waveInterval:16, waveFirst:7,
  bonus:{ count:2, label:'额外冰椰补给', glyph:'椰', color:'#0F766E', positions:[[-120,40],[130,-40]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'bonusAll' }, star3Text:'收集全部额外冰椰补给（2/2）',
  rewards:{ first:{ gold:140, mastery:16, codex:'coconut', storyFrag:1 }, repeat:{ gold:8, mastery:2 }, star3:{ action:'chill', hint:'看到海浪预警时，立刻站进遮阳伞安全区' } }
});
v45AddStage({
  stageId:'3-2', chapterId:3, order:2, name:'海浪来了', icon:'浪', mapTheme:'beach',
  desc:'海浪周期性横扫地图，必须寻找遮阳伞安全区域。海浪经过时会把敌人击退——别被浪拍到，在海浪中存活 110 秒。',
  duration:140, enemies:['韭','卷','钟'], spawnRate:1.52, spawnPool:['韭','卷','钟'],
  spawnWaves:[{t:0, units:[['韭',5]]},{t:28, units:[['卷',4],['钟',3]]},{t:58, units:[['韭',8],['卷',4]]},{t:90, units:[['卷',5],['钟',4]]}],
  objectives:[ { type:'survive', key:'survive', label:'在海浪中存活 110 秒', count:110 } ],
  facilities:['waves','umbrella','stall','sunZone'], waveInterval:13, waveFirst:5, umbrellaZones:[[-240,-140],[240,-140],[0,220]],
  bonus:{ count:2, label:'额外防晒霜', glyph:'防', color:'#FF9F1C', positions:[[-110,40],[120,40]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'noWaveHit' }, star3Text:'全程不被海浪击中',
  rewards:{ first:{ gold:140, mastery:16, skinShard:1, storyFrag:1 }, repeat:{ gold:8, mastery:2 }, star3:{ frame:'wave', hint:'海浪来之前有 2 秒预警；遮阳伞内不会被海浪击中' } }
});
v45AddStage({
  stageId:'3-3', chapterId:3, order:3, name:'营救摸鱼鸭', icon:'鸭', mapTheme:'beach',
  desc:'3 只摸鱼鸭被困在海滩。靠近它们停留完成救援，救援时会引来敌人攻击；救出它们后还要顶住追兵 55 秒。',
  duration:205, enemies:['韭','卷','钟'], spawnRate:1.45, spawnPool:['韭','卷','钟'],
  spawnWaves:[{t:0, units:[['韭',4]]},{t:18, units:[['卷',4],['钟',2]]},{t:38, units:[['卷',5],['钟',3]]},{t:60, units:[['卷',5],['钟',3]]}],
  objectives:[
    { type:'survive', key:'duckhold', label:'挡住追兵 55 秒', count:55 },
    { type:'rescue', key:'duck', label:'救出被困的摸鱼鸭', count:3, rescueTime:3.0, npcHp:100, npcs:[
      { id:'duck1', name:'摸鱼鸭·阿摸', x:-280, y:-150, glyph:'鸭', color:'#FFD23F' },
      { id:'duck2', name:'摸鱼鸭·阿鱼', x:280, y:-100, glyph:'鸭', color:'#FFD23F' },
      { id:'duck3', name:'摸鱼鸭·阿水', x:0, y:225, glyph:'鸭', color:'#FFD23F' }
    ] }
  ],
  facilities:['waves','umbrella','stall'], waveInterval:22, waveFirst:8, umbrellaZones:[[-280,-150],[280,-100],[0,225]],
  bonus:{ count:2, label:'额外鸭粮', glyph:'粮', color:'#D97706', positions:[[-130,35],[135,35]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'npcHpAbove', value:0.9 }, star3Text:'3 只摸鱼鸭救出时生命都 ≥90%（别让追击敌人碰到它们）',
  rewards:{ first:{ gold:160, mastery:18, skinShard:1, storyFrag:1, codex:'duck' }, repeat:{ gold:10, mastery:2 }, star3:{ title:'护鸭使者', hint:'救出全部摸鱼鸭，可开启隐藏关卡「鸭鸭王国」' } }
});
v45AddStage({
  stageId:'3-4', chapterId:3, order:4, name:'甲方的太阳', icon:'阳', mapTheme:'beach', isBoss:true, bossId:'sun',
  desc:'风暴中心的太阳暴君：太阳光束、日光灼烧区域、召唤海滩打工人。寻找遮阳伞和冰饮摊稳住节奏，阶段转换会掉落续命咖啡。',
  duration:285, enemies:['韭','卷','饼'], spawnRate:1.15, spawnPool:['韭','卷','饼'], bossAdds:true, bossHpMul:3.2, bossDmgTakenMul:0.78, bossPhaseHeal:2,
  spawnWaves:[{t:0, units:[['韭',4]]},{t:120, units:[['韭',6],['卷',4]]}],
  objectives:[ { type:'boss', key:'sun', label:'击败甲方 太阳暴君', count:1, bossId:'sun' } ],
  facilities:['waves','umbrella','stall','sunZone'], waveInterval:24, waveFirst:12, umbrellaZones:[[-250,-140],[250,-140],[0,220]],
  bonus:{ count:2, label:'额外冰饮券', glyph:'券', color:'#0F766E', positions:[[-150,80],[150,80]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'timeUnder', value:185 }, star3Text:'185 秒内击败太阳暴君',
  rewards:{ first:{ gold:240, mastery:24, medal:3, contract:3, skinShard:1, storyFrag:2 }, repeat:{ gold:12, mastery:3 }, star3:{ title:'夸父打工人', action:'chill', hint:'通关第三章，电梯将通往第四章「互联网深渊」' } }
});

/* ---------- 第四章：互联网深渊 ---------- */
v45AddStage({
  stageId:'4-1', chapterId:4, order:1, name:'病毒入侵', icon:'毒', mapTheme:'cyber',
  desc:'3 个病毒节点感染了数据核心，它们会强化附近敌人并孵化小怪。靠近节点进行清除，再撑过 105 秒混乱期。',
  duration:180, enemies:['韭','卷','钟','饼'], spawnRate:1.56, spawnPool:['韭','卷','钟','饼'],
  spawnWaves:[{t:0, units:[['韭',6]]},{t:30, units:[['钟',4],['饼',4]]},{t:65, units:[['卷',6],['钟',4]]},{t:100, units:[['卷',6],['钟',4],['饼',4]]}],
  objectives:[
    { type:'destroy', key:'virus', label:'消灭感染数据核心的病毒', count:3, kind:'virus', hp:220, positions:[[-250,-130],[250,-130],[0,225]] },
    { type:'survive', key:'survive', label:'在混乱中存活 105 秒', count:105 }
  ],
  facilities:['glitch','current'], coreDecor:true,
  bonus:{ count:2, label:'额外数据样本', glyph:'样', color:'#22D3EE', positions:[[-135,-25],[140,-20]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'bonusAll' }, star3Text:'收集全部额外数据样本（2/2）',
  rewards:{ first:{ gold:160, mastery:18, codex:'virus', storyFrag:1 }, repeat:{ gold:10, mastery:2 }, star3:{ frame:'glitch', hint:'病毒存活时会用紫红色光环强化附近敌人' } }
});
v45AddStage({
  stageId:'4-2', chapterId:4, order:2, name:'关闭裂缝', icon:'缝', mapTheme:'cyber',
  desc:'5 个数据传送门持续刷新敌人。靠近传送门并停留读条关闭全部 5 个传送门，同时在数据裂缝中坚持 70 秒。',
  duration:185, enemies:['韭','卷','钟'], spawnRate:1.34, spawnPool:['韭','卷','钟'],
  spawnWaves:[{t:0, units:[['韭',4]]},{t:40, units:[['钟',4],['卷',4]]},{t:90, units:[['卷',6],['钟',3]]}],
  objectives:[
    { type:'survive', key:'rift', label:'在裂缝中坚持 70 秒', count:70 },
    { type:'activate', key:'portal', label:'关闭数据传送门', count:5, channelTime:2.4, positions:[[-285,-185],[285,-185],[-285,180],[285,180],[0,255]] }
  ],
  facilities:['glitch','current'], portalEvery:2.8,
  bonus:{ count:2, label:'额外防火墙密钥', glyph:'钥', color:'#22D3EE', positions:[[-120,30],[125,35]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'timeUnder', value:95 }, star3Text:'95 秒内关闭全部传送门并撑过裂缝',
  rewards:{ first:{ gold:160, mastery:18, skinShard:1, storyFrag:1 }, repeat:{ gold:10, mastery:2 }, star3:{ action:'reconnect', hint:'传送门读条时离开范围会回退进度，先清怪再关门' } }
});
v45AddStage({
  stageId:'4-3', chapterId:4, order:3, name:'服务器崩溃', icon:'服', mapTheme:'cyber',
  desc:'保护中央服务器 130 秒。地图随机出现断电区域，敌人会持续攻击服务器，击退它们并守住耐久。',
  duration:185, enemies:['韭','卷','钟','催'], spawnRate:1.6, spawnPool:['韭','卷','韭','钟'], spawnGoal:'structure', spawnGoalRatio:0.7,
  spawnWaves:[{t:0, units:[['韭',5]]},{t:30, units:[['卷',5],['钟',4]]},{t:65, units:[['催',2],['卷',5]]},{t:100, units:[['卷',6],['钟',4],['催',2]]}],
  objectives:[
    { type:'defend', key:'server', label:'保护中央服务器 130 秒', count:130, struct:{ kind:'server', name:'中央服务器', hp:1150, x:0, y:0, r:48 } },
    { type:'kill', key:'serverKills', label:'击退攻击服务器的敌人', count:82 }
  ],
  facilities:['glitch','current','powerOut'], playerStart:[0,195],
  bonus:{ count:2, label:'额外备份硬盘', glyph:'盘', color:'#22D3EE', positions:[[-175,120],[180,-120]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'structHp', value:0.8 }, star3Text:'服务器耐久损失不超过 20%（剩余 ≥80%）',
  rewards:{ first:{ gold:180, mastery:20, codex:'server', storyFrag:1 }, repeat:{ gold:10, mastery:2 }, star3:{ title:'机房守护者', frame:'glitch', hint:'断电区域会随机出现并减速/电击玩家，不要久留' } }
});
v45AddStage({
  stageId:'4-4', chapterId:4, order:4, name:'404 终结者', icon:'4', mapTheme:'cyber', isBoss:true, bossId:'404',
  desc:'互联网魔王 404：乱码弹幕、数据裂缝、网络延迟技能，以及最终的服务器过载攻击。阶段转换会掉落续命咖啡。',
  duration:295, enemies:['韭','卷','钟'], spawnRate:1.15, spawnPool:['韭','卷','钟'], bossAdds:true, bossHpMul:2.8, bossDmgTakenMul:0.72, bossPhaseHeal:2,
  spawnWaves:[{t:0, units:[['韭',4]]},{t:125, units:[['韭',6],['卷',3],['钟',3]]}],
  objectives:[ { type:'boss', key:'404', label:'击败互联网魔王 404', count:1, bossId:'404' } ],
  facilities:['glitch','current','powerOut'],
  bonus:{ count:2, label:'额外乱码样本', glyph:'码', color:'#22D3EE', positions:[[-150,95],[155,95]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'timeUnder', value:195 }, star3Text:'195 秒内击败互联网魔王 404',
  rewards:{ first:{ gold:260, mastery:26, medal:4, contract:4, skinShard:1, storyFrag:2 }, repeat:{ gold:12, mastery:3 }, star3:{ title:'乱码终结者', hint:'互联网章节 4 关全部无伤通关，可开启「404 隐藏服务器」' } }
});

/* ---------- 第五章：董事会终局 ---------- */
v45AddStage({
  stageId:'5-1', chapterId:5, order:1, name:'电梯大逃亡', icon:'梯', mapTheme:'board',
  desc:'你踏进了不断上升的电梯，敌人从不同楼层涌入。在狭小电梯里清理敌人并坚持 120 秒。',
  duration:175, enemies:['韭','卷','钟','催','饼'], spawnRate:1.72, spawnPool:['韭','卷','钟','催','饼'], elevator:true, spawnPoint:'elevator',
  spawnWaves:[{t:0, units:[['韭',4]]},{t:25, units:[['卷',4],['钟',3]]},{t:55, units:[['催',2],['饼',3]]},{t:85, units:[['卷',4],['钟',4]]},{t:115, units:[['卷',5],['钟',3],['催',2]]}],
  objectives:[ { type:'survive', key:'survive', label:'在上升电梯中坚持 120 秒', count:120 }, { type:'kill', key:'elevKills', label:'清理闯入电梯的敌人', count:95 } ],
  facilities:['elevator'], arena:{x:-235,y:-300,w:470,h:600},
  bonus:{ count:2, label:'额外楼层通行证', glyph:'卡', color:'#FFD23F', positions:[[-120,-120],[130,80]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'kills', value:120 }, star3Text:'本关累计击杀 ≥120',
  rewards:{ first:{ gold:180, mastery:20, storyFrag:1 }, repeat:{ gold:10, mastery:2 }, star3:{ frame:'gold', hint:'电梯每 15 秒上升一层，敌人会从两侧电梯门涌入' } }
});
v45AddStage({
  stageId:'5-2', chapterId:5, order:2, name:'董事会议', icon:'董', mapTheme:'board',
  desc:'四名强化董事精英同时登场，会议桌会周期性释放范围攻击，文件炮台持续骚扰。清掉全部董事并撑过 100 秒会议。',
  duration:190, enemies:['韭','卷','钟'], spawnRate:1.5, spawnPool:['韭','卷','钟'], directorHpMul:2.0,
  spawnWaves:[{t:0, units:[['韭',4]]},{t:35, units:[['卷',4],['钟',3]]},{t:70, units:[['韭',8],['卷',4]]},{t:110, units:[['卷',6],['钟',4]]}],
  objectives:[
    { type:'kill', key:'directors', label:'清除董事会精英', count:4, filterTag:'director' },
    { type:'survive', key:'meeting', label:'撑过董事会议 100 秒', count:100 }
  ],
  facilities:['table','turret'], arena:{x:-370,y:-345,w:740,h:690}, playerStart:[0,245],
  spawnDirectors:[[-245,-115],[245,-115],[-245,115],[245,115]],
  bonus:{ count:2, label:'额外会议投票权', glyph:'票', color:'#FFD23F', positions:[[-150,160],[155,160]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'timeUnder', value:145 }, star3Text:'145 秒内清掉 4 名董事并完成会议',
  rewards:{ first:{ gold:200, mastery:22, skinShard:1, storyFrag:1, codex:'chair' }, repeat:{ gold:10, mastery:2 }, star3:{ action:'clap', hint:'会议桌冲击环会从桌边向外扩散，离开桌子或卡缝隙躲避' } }
});
v45AddStage({
  stageId:'5-3', chapterId:5, order:3, name:'最后防线', icon:'防', mapTheme:'board',
  desc:'保护公司核心服务器 135 秒，多批精英敌人围攻。既要守住服务器，也要完成击杀目标。',
  duration:195, enemies:['韭','卷','钟','催','领导'], spawnRate:1.65, spawnPool:['韭','卷','钟'], spawnGoal:'structure', spawnGoalRatio:0.68, eliteBatches:true,
  spawnWaves:[{t:0, units:[['韭',5]]},{t:28, units:[['卷',4],['钟',4]]},{t:55, units:[['领导',1],['卷',4]]},{t:82, units:[['催',2],['韭',8]]},{t:108, units:[['KPI',1],['钟',4]]},{t:125, units:[['卷',6],['钟',4]]}],
  objectives:[
    { type:'defend', key:'core', label:'保护公司核心服务器 135 秒', count:135, struct:{ kind:'core', name:'公司核心服务器', hp:1550, x:0, y:0, r:50 } },
    { type:'kill', key:'coreKills', label:'击退围攻敌人', count:85 }
  ],
  facilities:['table','turret'], arena:{x:-370,y:-345,w:740,h:690}, playerStart:[0,240],
  bonus:{ count:2, label:'额外核心密钥', glyph:'钥', color:'#FFD23F', positions:[[-170,170],[175,170]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'structHp', value:0.8 }, star3Text:'核心服务器耐久损失不超过 20%（剩余 ≥80%）',
  rewards:{ first:{ gold:220, mastery:24, codex:'core', storyFrag:1 }, repeat:{ gold:10, mastery:2 }, star3:{ title:'最后防线', frame:'crown', hint:'最终 BOSS 就在下一关——终极 CEO 周一' } }
});
v45AddStage({
  stageId:'5-4', chapterId:5, order:4, name:'最终周一', icon:'终', mapTheme:'board', isBoss:true, bossId:'ceo', ending:true,
  desc:'终极 CEO 周一：三阶段大型战斗——资本压迫、全员加班、终极 KPI 狂暴。击败他，结束这场没有尽头的周一；阶段转换会掉落续命咖啡。',
  duration:340, enemies:['韭','卷','钟'], spawnRate:1.12, spawnPool:['韭','卷','钟'], bossAdds:true, bossHpMul:2.2, bossDmgTakenMul:0.55, bossPhaseHeal:3,
  spawnWaves:[{t:0, units:[['韭',4]]},{t:125, units:[['韭',6],['卷',4],['钟',3]]}],
  objectives:[ { type:'boss', key:'ceo', label:'击败终极 CEO 周一', count:1, bossId:'ceo' } ],
  facilities:['table','turret'], arena:{x:-370,y:-345,w:740,h:690}, playerStart:[0,250],
  bonus:{ count:2, label:'额外股权书', glyph:'股', color:'#FFD23F', positions:[[-170,180],[175,180]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'timeUnder', value:225 }, star3Text:'225 秒内击败终极 CEO 周一',
  rewards:{ first:{ gold:320, mastery:30, medal:5, contract:5, skinShard:2, storyFrag:3 }, repeat:{ gold:15, mastery:3 }, star3:{ title:'周一终结者', frame:'crown', hint:'通关第五章后，隐藏关卡「董事长最终考核」开启 —— 董事长亲自坐镇，比周一更强' } }
});

/* ---------- 隐藏关卡（独立地图 / 敌人 / BOSS / 奖励） ---------- */
v45AddStage({
  stageId:'h-boss-office', chapterId:0, order:1, hidden:true, name:'老板秘密办公室', icon:'秘', mapTheme:'office', unlockKey:'streak',
  unlockName:'连续三关无死亡通关', desc:'大楼里不存在的暗层。真·幕后老板守着两个秘密保险柜，顶住他的反扑 55 秒并击败他，拿走老板的隐藏收藏。',
  duration:255, enemies:['甲','监工','卷','钟'], spawnRate:1.28, spawnPool:['卷','钟','监工'], bossHpMul:3.0, bossDmgTakenMul:0.85,
  spawnWaves:[{t:0, units:[['卷',4]]},{t:40, units:[['钟',4],['监工',1]]},{t:90, units:[['卷',5],['钟',4]]}],
  objectives:[
    { type:'destroy', key:'safe', label:'撬开秘密保险柜', count:2, kind:'safe', hp:240, positions:[[-250,-155],[250,-155]] },
    { type:'survive', key:'bosshold', label:'顶住老板反扑 55 秒', count:55 },
    { type:'boss', key:'boss_office', label:'击败真·幕后老板', count:1, bossId:'boss_office' }
  ],
  facilities:['coffee','vending','cannon'],
  bonus:{ count:2, label:'额外绝密档案', glyph:'档', color:'#7C3AED', positions:[[-150,95],[150,95]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'timeUnder', value:165 }, star3Text:'165 秒内完成秘密办公室清剿',
  rewards:{ first:{ gold:300, mastery:28, skinShard:2, storyFrag:2, codex:'badge' }, repeat:{ gold:12, mastery:3 }, star3:{ title:'老板克星', frame:'crown', action:'table', hint:'隐藏线索：秘密办公室只是开始，五份特殊合同指向合同地狱' } }
});
v45AddStage({
  stageId:'h-contract-hell', chapterId:0, order:2, hidden:true, name:'合同地狱', icon:'合', mapTheme:'hell', unlockKey:'contracts',
  unlockName:'集齐五份特殊合同（通关五章 BOSS 各获得 1 份）', desc:'五份特殊合同拼出地狱入口。在合同地狱撑过 55 秒，收集 6 份诅咒合同，并击败合同收割者。',
  duration:255, enemies:['韭','卷','钟','催','饼'], spawnRate:1.55, spawnPool:['韭','卷','钟','催'], bossHpMul:2.8, bossDmgTakenMul:0.75,
  spawnWaves:[{t:0, units:[['韭',6]]},{t:35, units:[['卷',5],['饼',3]]},{t:70, units:[['钟',5],['催',2]]},{t:100, units:[['卷',6],['钟',4]]}],
  objectives:[
    { type:'survive', key:'hellhold', label:'在合同地狱撑过 55 秒', count:55 },
    { type:'collect', key:'cursed', label:'收集诅咒合同', count:6, itemKind:'contract', glyph:'合', color:'#E63946', worldPositions:[[-310,-190],[-150,-260],[280,-185],[310,175],[0,285],[-230,130]] },
    { type:'boss', key:'contract', label:'击败合同收割者', count:1, bossId:'contract' }
  ],
  facilities:['conveyor','circuit','cannon'],
  bonus:{ count:2, label:'额外违约金收据', glyph:'票', color:'#FFD23F', positions:[[-130,30],[135,30]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'bonusAll' }, star3Text:'收集全部额外违约金收据（2/2）',
  rewards:{ first:{ gold:300, mastery:28, skinShard:2, storyFrag:2 }, repeat:{ gold:12, mastery:3 }, star3:{ title:'合同粉碎机', frame:'fire', action:'reconnect', hint:'隐藏线索：摸鱼鸭全部获救后，会打开通往鸭鸭王国的路' } }
});
v45AddStage({
  stageId:'h-duck-kingdom', chapterId:0, order:3, hidden:true, name:'鸭鸭王国', icon:'国', mapTheme:'beach', unlockKey:'ducks',
  unlockName:'在 3-3 营救全部 3 只摸鱼鸭', desc:'护送鸭王抵达海滩王座，同时顶住围攻 55 秒并击败深海鸭霸。别让鸭王倒下，也别被海浪拍中。',
  duration:265, enemies:['韭','卷','钟'], spawnRate:1.4, spawnPool:['韭','卷','钟'], bossHpMul:2.8, bossDmgTakenMul:0.8,
  spawnWaves:[{t:0, units:[['韭',4]]},{t:45, units:[['卷',4],['钟',3]]},{t:95, units:[['卷',5],['钟',4]]}],
  objectives:[
    { type:'survive', key:'duckhold', label:'守住鸭鸭王国 55 秒', count:55 },
    { type:'escort', key:'duckking', label:'护送鸭王抵达王座', count:100, start:[0,80], target:[330,-40], targetR:78, npcHp:150, npcName:'鸭王', glyph:'王', color:'#FFD23F', followSpeed:120 },
    { type:'boss', key:'duckking', label:'击败深海鸭霸', count:1, bossId:'duckking' }
  ],
  facilities:['waves','umbrella','stall'], waveInterval:22, waveFirst:10, umbrellaZones:[[-150,80],[240,60],[330,-40]],
  bonus:{ count:2, label:'额外黄金鸭粮', glyph:'粮', color:'#D97706', positions:[[-80,130],[140,110]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'npcHpAbove', value:0.85 }, star3Text:'鸭王抵达终点时生命 ≥85%',
  rewards:{ first:{ gold:300, mastery:28, skinShard:2, storyFrag:2, codex:'duck' }, repeat:{ gold:12, mastery:3 }, star3:{ title:'鸭鸭守护神', frame:'wave', action:'shake', hint:'隐藏线索：互联网章节四关全部无伤，能打开 404 隐藏服务器' } }
});
v45AddStage({
  stageId:'h-404-server', chapterId:0, order:4, hidden:true, name:'404 隐藏服务器', icon:'?', mapTheme:'cyber', unlockKey:'noDamageCh4',
  unlockName:'第四章 4 个主线关卡全部无伤通关', desc:'没人知道这台服务器在哪里。稳住 55 秒，关闭 4 个隐藏节点，再面对 404 幽灵的狂乱攻势。',
  duration:255, enemies:['韭','卷','钟','饼'], spawnRate:1.42, spawnPool:['韭','钟','卷','饼'], bossHpMul:2.8, bossDmgTakenMul:0.65, bossPhaseHeal:2,
  spawnWaves:[{t:0, units:[['韭',5]]},{t:40, units:[['饼',4],['钟',4]]},{t:95, units:[['卷',6],['钟',4]]}],
  objectives:[
    { type:'survive', key:'serverhold', label:'稳住隐藏服务器 55 秒', count:55 },
    { type:'activate', key:'hiddennode', label:'关闭隐藏服务器节点', count:4, channelTime:2.2, positions:[[-260,-140],[260,-140],[0,210],[0,-260]] },
    { type:'boss', key:'server404', label:'击败 404 幽灵', count:1, bossId:'server404' }
  ],
  facilities:['glitch','current'],
  bonus:{ count:2, label:'额外隐藏日志', glyph:'志', color:'#22D3EE', positions:[[-135,-30],[140,-30]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'timeUnder', value:155 }, star3Text:'155 秒内关闭 4 个节点并击败 404 幽灵',
  rewards:{ first:{ gold:320, mastery:30, skinShard:2, storyFrag:2 }, repeat:{ gold:12, mastery:3 }, star3:{ title:'404 幽灵', frame:'glitch', action:'reconnect', hint:'隐藏线索：击败终极 CEO 周一后，董事长会亲自召见你进行最终考核' } }
});
v45AddStage({
  stageId:'h-chairman-exam', chapterId:0, order:5, hidden:true, name:'董事长最终考核', icon:'董', mapTheme:'board', unlockKey:'chapter5clear',
  unlockName:'通关第五章「最终周一」', desc:'击败终极 CEO 周一后，董事长亲自出面进行最终考核。摧毁 3 台考核终端，并击败强化后的董事长，证明你有资格成为公司合伙人。',
  duration:320, enemies:['韭','卷','钟','催'], spawnRate:1.38, spawnPool:['韭','卷','钟'], bossHpMul:2.0, bossDmgTakenMul:0.56, bossPhaseHeal:2,
  spawnWaves:[{t:0, units:[['韭',4]]},{t:45, units:[['卷',4],['钟',4]]},{t:95, units:[['卷',6],['钟',4]]}],
  objectives:[
    { type:'destroy', key:'terminal', label:'摧毁考核终端', count:3, kind:'terminal', hp:280, positions:[[-235,-160],[235,-160],[0,225]] },
    { type:'boss', key:'chairman', label:'击败董事长', count:1, bossId:'chairman' }
  ],
  facilities:['table','turret'], arena:{x:-370,y:-345,w:740,h:690}, playerStart:[0,250],
  bonus:{ count:2, label:'额外董事签名', glyph:'签', color:'#FFD23F', positions:[[-165,165],[170,165]] },
  star2:{ type:'noDeath' }, star2Text:'不死亡完成',
  star3:{ type:'timeUnder', value:215 }, star3Text:'215 秒内完成最终考核',
  rewards:{ first:{ gold:500, mastery:40, skinShard:3, storyFrag:3 }, repeat:{ gold:15, mastery:4 }, star3:{ title:'终极合伙人', frame:'crown', action:'clap', hint:'你已完成 V4.5 全部隐藏挑战！' } }
});

const V45_MAIN_LIST = Object.keys(V45_STAGES).filter(id => !V45_STAGES[id].hidden);
const V45_HIDDEN_LIST = Object.keys(V45_STAGES).filter(id => V45_STAGES[id].hidden);
const V45_ALL_LIST = V45_MAIN_LIST.concat(V45_HIDDEN_LIST);
function v45ChapterStages(ch){ return V45_MAIN_LIST.filter(id => V45_STAGES[id].chapterId === ch).sort((a,b)=>V45_STAGES[a].order - V45_STAGES[b].order); }
function v45ChapterById(id){ return V45_CHAPTERS.find(c => c.id === id) || null; }
function v45StageCfg(id){ return V45_STAGES[id] || null; }
function v45PrevStageId(id){
  const c = V45_STAGES[id]; if(!c || c.hidden) return null;
  const list = v45ChapterStages(c.chapterId), i = list.indexOf(id);
  if(i > 0) return list[i-1];
  if(c.chapterId > 1){ const prev = v45ChapterStages(c.chapterId - 1); return prev[prev.length - 1]; }
  return null;
}
function v45NextStageId(id){
  const c = V45_STAGES[id]; if(!c || c.hidden) return null;
  const list = v45ChapterStages(c.chapterId), i = list.indexOf(id);
  if(i >= 0 && i < list.length - 1) return list[i + 1];
  if(c.chapterId < 5){ const next = v45ChapterStages(c.chapterId + 1); return next[0] || null; }
  return null;
}