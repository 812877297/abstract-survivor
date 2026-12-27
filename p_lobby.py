from pathlib import Path

def enhance(s,root):
    def patch(a,b):
        nonlocal s
        if s.count(a)!=1: raise ValueError(('lobby',a[:100],s.count(a)))
        s=s.replace(a,b)
    s=s.replace('4.6.21','4.6.22')
    patch("    button('上班计划',W-128,H-54,116,()=>panel1='routes');\n    if(offer1)button('继续 '+fmtTime(offer1.g.t),12,H-54,126,restore1);","    bindHome21();")
    patch("&& SPLASH.done && !V42.panelOpen);", "&& SPLASH.done && !V42.panelOpen && !panel1 && !menuModal);")
    patch("  if(G.v4616)G.v4616.tips=[];", "  if(typeof V4616_UI!=='undefined')V4616_UI.tips=[];")
    start=s.index('    // 版本号与每日模拟广告入口')
    s=s[:start]+s[s.index('    if(!adsTest1)return;',start):]
    marker='/* 供自动化测试用 */'
    patch(marker,Path(root,'v46_src','14_lobby.js').read_text(encoding='utf-8-sig')+'\n'+marker)
    return s
