"""Render an offline series plan. Example inputs: ../assets/series-example.json."""
import argparse
import json
import re
import sys
from pathlib import Path
sys.dont_write_bytecode = True
from storyboard import document_top, document_end, copy_cell, save_report, text, heading, editorial_tail, source_frame, time_cell


def table(head, rows, copy_columns=()):
    out = ['<table class="recipe"><thead><tr>'+''.join('<th>'+text(h)+'</th>' for h in head)+'</tr></thead><tbody>']
    for row in rows:
        if len(row) != len(head):
            raise ValueError("Table column count")
        out.append('<tr>'+''.join(f'<td data-label="{text(h)}">{copy_cell(v) if i in copy_columns else text(v)}</td>' for i,(h,v) in enumerate(zip(head,row)))+'</tr>')
    return ''.join(out)+'</tbody></table>'


def generation_plan(d):
    stages, refs = d['stages'], d['references']
    slots={r[0] for r in refs}
    if len(slots)!=len(refs) or not stages:
        raise ValueError("Conflicting slot IDs or empty plan")
    use=set(re.findall(r'\{([A-Z][0-9]+)\}',d['prompt']))
    if not use<=slots: raise ValueError("Unknown prompt reference")
    output={}; last=0
    for s in stages:
        if s['id'] in output or s['output'] in output.values() or not set(s['depends_on'])<=set(output.values()):
            raise ValueError("Invalid stage dependency")
        if not 0<=s['start']<s['end'] or s['start']!=last or not s['end']-s['start']<=s['request_s']<=d['limit_s']:
            raise ValueError("Timeline gap, insufficient footage or overlong request")
        if not set(d['locks'])<=set(s['use'])<=slots:
            raise ValueError("Missing shared reference or unknown slot")
        last=s['end'];output[s['id']]=s['output']
    if last!=d['total_s']: raise ValueError("Timeline does not cover target")
    return stages, refs


def render(d, source=None):
    mode=d.get('production_mode','generate')
    if mode not in ('edit','generate'):
        raise ValueError("production_mode must be edit or generate")
    if mode=='edit':
        e=d['edit_recipe']
        if not e['cuts'] or not (e.get('type_layers') or e.get('captions')):
            raise ValueError("Specify reusable cuts and caption observations, including confirmed absence or unknowns")
        stats="剪輯配方　／　現成素材重組"
    else:
        stages,refs=generation_plan(d)
        stats=f"{d['total_s']} 秒成片　／　{len(stages)} 個生成流程　／　單段上限假設 {d['limit_s']} 秒"
    top=document_top(d['title'],"系列剪輯" if mode=='edit' else "系列自動化　／　設計稿",d['summary'],stats,d['scope'])
    blocks=[top]
    if mode=='edit':
        blocks.extend([heading('主線','下一集怎樣剪'),table(['主導軌／配合軌','原片依據或 brief','觀眾可能留下的原因'],[[e['carrier'],e['evidence'],e['retention']]])])
    if d.get('beats'):
        blocks += [heading('原片','功能時段與代表畫面'),'<table class="timeline"><thead><tr><th>原片時間段</th><th>代表原幀</th><th>作用與每集換入的素材</th></tr></thead><tbody>']
        if source is None: raise ValueError("Supply --source for a real-clip beat table")
        last_end=0
        for i,r in enumerate(d['beats'],1):
            a,b,t=r['start'],r['end'],r['frame']
            if not last_end<=a<=t<b: raise ValueError("Overlapping beats or reference frame outside source beat")
            last_end=b
            tag=f'B{i:02}'
            blocks.append('<tr>'+time_cell(a,b,tag)+'<td><div class="still">'+source_frame(source,t,tag)+'</div></td><td><strong class="event-title">'+text(r['purpose'])+'</strong><p>'+text(r['content'])+'</p><p class="takeaway">'+text(r['media'])+'</p></td></tr>')
        blocks.append('</tbody></table>')
    if d.get('techniques'):
        blocks.extend([heading('選用','可移植的剪接與效果'),table(['原片時段','手法與作用','下一集怎樣替換'],d['techniques'])])
    if mode=='edit':
        blocks.extend([heading('配方','剪點與素材替換'),table(['時段','VO／主動作','選材與替換邊界','何時換鏡'],e['cuts'])])
        if e.get('type_layers'):
            blocks.extend([heading('字層','先定用途，再按這一集調整'),table(['文字用途','相對位置與主次','何時改動','調整或省略'],e['type_layers'])])
        elif e.get('captions'):
            blocks.extend([heading('舊版資料','原片字幕觀察與本次試用建議'),table(['樣本','位置／可見字高','外觀／出入場','僅供本次試用'],e['captions'])])
        if e.get('caption_samples'):
            blocks.extend([heading('原片取樣','只供對照，不是下集規格'),table(['原幀／時間','可見樣本','限制或不確定'],e['caption_samples'])])
        if e.get('options'):
            blocks.extend([heading('選配','下一集可試的聲音與動效'),table(['類型','方法／工具','用在哪裏及原因','不用的時候／替代'],e['options'])])
    if d.get('variants'):
        blocks.extend([heading('預排','相同格式，不同內容'),table(['組別','固定的系列特點','替換的變數與素材','今集回報'],d['variants'])])
    if mode=='edit':
        if d.get('references'):
            blocks.extend([heading('素材池','可用輸入及替代'),table(['槽位','來源','固定／輪替','替代或限制'],d['references'])])
        if d.get('routes'):
            for path in d['routes']:
                blocks.append('<div class="flow">'+'<span class="arrow" aria-label="接到">→</span>'.join('<span class="node">'+text(n)+'</span>' for n in path)+'</div>')
        if d.get('prompt'):
            blocks.append(heading('母提示','每集填入的剪輯指示')+'<p class="prompt">'+copy_cell(d['prompt'])+'</p>')
        if d.get('ready_prompts'):
            blocks.extend([heading('填值','各組可用文案或剪輯指示'),table(['組別','可複製文字'],d['ready_prompts'],(1,))])
        blocks.extend([editorial_tail(d),document_end()])
        return ''.join(blocks)
    blocks.extend([heading('設計','擬議成片時段'),table(['成片時段','作用／問題','每集換入的內容','建議素材類型'],[[f"{s['start']}–{s['end']} 秒",s['purpose'],s['content'],s['media']] for s in stages]),
            heading('素材','來源、變數與接線'),table(['參考／變數','類型與來源','負責的內容；鎖定層級','送入位置或替代做法'],refs)])
    for path in d['routes']:
        blocks.append('<div class="flow">'+'<span class="arrow" aria-label="接到">→</span>'.join('<span class="node">'+text(n)+'</span>' for n in path)+'</div>')
    blocks += ['<h2>03　母提示與填值位置</h2><div class="prompt"><b>正向提示詞欄</b><p>'+copy_cell(d['prompt'])+'</p></div>',table(['片段','填入方法'],d['bindings'],(1,)),
               '<h2>04　工作流交接與連續性</h2>',table(['流程／請求片長','沿用的來源','上游輸入 → 本段輸出','交接與驗收'],[[f"{s['id']} · {s['request_s']} 秒",', '.join(s['use']),('、'.join(s['depends_on']) or '系列定稿')+' → '+s['output'],s['handoff']] for s in stages]),
               '<h2>05　執行前檢查</h2>',''.join('<p class="note">'+text(n)+'</p>' for n in d['checks'])]
    if d.get('ready_prompts'):
        blocks.extend(['<h2>06　各段可直接使用的提示詞</h2>',table(['流程','已填值提示詞'],d['ready_prompts'],(1,))])
    blocks.extend([editorial_tail(d),document_end()])
    return ''.join(blocks)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('plan',type=Path);p.add_argument('html',type=Path)
    p.add_argument('--pdf',type=Path);p.add_argument('--browser');p.add_argument('--source',type=Path);args=p.parse_args()
    save_report(render(json.loads(args.plan.read_text(encoding='utf-8')),args.source.resolve(strict=True) if args.source else None),args)
