// 複製畀 AI 嘅提示：寫明邊個工程、邊個效果、而家啲字，同用邊個工具改。AI 接咗 Alter Cut 就可以直接做
import { v7Scene, COME_WAYS } from './v7/index.mjs';
import { LOOKS, FONT_SETS, TONES, FINISHES } from './v7/looks.mjs';
const ids = (list, lang) => list.map((q) => `${q.id || 'none'} ${q.names[lang ? 1 : 0]}`).join(lang ? ', ' : '、');
const choices = (lang) => (lang ? `Ready-made choices, for the whole effect or for one line inside lines (look is for the whole effect only):\nlook: ${ids(LOOKS, 1)}\nfont: ${ids(FONT_SETS, 1)}\ntone: ${ids(TONES, 1)}\nfinish: ${ids(FINISHES, 1)}\nsize: percent, 100 is normal. place also takes top-left, top-right, left, right, bottom-left, bottom-right.` : `現成選擇（可用於整個效果，也可寫在 lines 的單獨一句；look 只限整個效果）：\nlook 組合：${ids(LOOKS, 0)}\nfont 字體：${ids(FONT_SETS, 0)}\ntone 配色：${ids(TONES, 0)}\nfinish 特效字：${ids(FINISHES, 0)}\nsize 是百分比，100 是標準。place 還可以是 top-left、top-right、left、right、bottom-left、bottom-right。`);
export function linesPrompt({ pid, layer, lines = [], lang = 0 }) {
  const s = v7Scene(layer.presetId), zh = lang === 0, name = s?.names[zh ? 0 : 1] || layer.presetId, len = Number(layer.duration) || 0, now = lines.filter((x) => x.t.trim()).map((x) => `- ${x.a}-${x.b}${zh ? ' 秒' : 's'}${x.place ? ` [${x.place}]` : ''}${x.key ? ` (${zh ? '重點字' : 'key word'}: ${x.key})` : ''}${['font', 'tone', 'hue', 'finish', 'size'].filter((k) => x[k]).map((k) => ` ${k}=${x[k]}`).join('')} ${x.t}`).join('\n') || (zh ? '（未有，跟著字幕出字）' : '(none yet, it follows the captions)');
  const call = JSON.stringify({ projectId: pid || 'PROJECT_ID', layerId: layer.id, lines: [{ t: zh ? '要出現的字' : 'Words to show', a: 0, b: 2.5, key: zh ? '重點字' : 'key word', place: 'top' }] });
  return zh ? `請用 Alter Cut 的工具，直接修改我工程裡的文字效果「${name}」。

工程 ID：${pid || '（請先用 altercut_get_studio_state 找出目前工程）'}
圖層 ID：${layer.id}（效果代號 ${layer.presetId}，由影片第 ${layer.start} 秒開始，長 ${len} 秒）

目前的文字和時間（秒數由效果開始計）：
${now}

我想要的改動：
【在這裡寫，例如：第 3 秒加「先做十分鐘」，放上方；最後一句留到第 8 秒】

做法：
1. 用 altercut_set_text_lines 一次寫入全部句子，例如 ${call}
2. 每句：t 是文字，a 是第幾秒出現，b 是第幾秒消失。key 是重點字，必須是句中的字。place 可以是 top、middle、bottom；不寫就自動找空位。
3. 同一個工具也可以改 presetId（換款式）和 come（出字方式：${COME_WAYS.join('、')}）。
4. 沒有提到要改的句子請保留。同一刻只顯示一句，時間不要重疊。
5. 完成後用 altercut_view_frame 看每句出現的一刻，確認字清楚、沒有遮住臉，再告訴我改了甚麼。

${choices(0)}` : `Use the Alter Cut tools to edit the text effect "${name}" in my project directly.

Project ID: ${pid || '(find the open project with altercut_get_studio_state)'}
Layer ID: ${layer.id} (effect ${layer.presetId}, starts at ${layer.start}s in the video, ${len}s long)

Current text and times (seconds from the start of the effect):
${now}

What I want changed:
[Write it here, for example: at 3s add "Just start small" at the top; keep the last line until 8s]

How to do it:
1. Write all lines in one call to altercut_set_text_lines, for example ${call}
2. For each line, t is the text, a is the second it appears, b is the second it leaves. key is the key word and must be part of the line. place can be top, middle or bottom; leave it out to find free space automatically.
3. The same tool can also change presetId (the style) and come (how words arrive: ${COME_WAYS.join(', ')}).
4. Keep the lines I did not mention. Show one line at a time, with no overlapping times.
5. When done, use altercut_view_frame at the moment each line shows, check that it is clear and does not cover the face, then tell me what changed.

${choices(1)}`;
}
// 效果卡上面嘅提示：未加入工程都用得，AI 會直接加入
export function addPrompt({ pid = '', presetId, lang = 0 }) {
  const zh = lang === 0, name = v7Scene(presetId)?.names[zh ? 0 : 1] || presetId, call = JSON.stringify({ projectId: pid || 'PROJECT_ID', presetId, start: 0, lines: [{ t: zh ? '第一句' : 'First line', a: 0, b: 2 }, { t: zh ? '第二句' : 'Second line', a: 2, b: 4.5, key: zh ? '第二' : 'Second' }] });
  return zh ? `請用 Alter Cut 的工具，把文字效果「${name}」（${presetId}）直接加到我的工程。

工程 ID：${pid || '請先用 altercut_get_studio_state 找出目前工程'}

如果影片有旁白，而我沒有另外給你文字：
1. 用 altercut_auto_captions 聽旁白上字幕，並校對錯字。
2. 用 altercut_set_text_lines 加入這個效果，只填 projectId 和 presetId，不填 lines。字會跟著旁白逐個出現。

如果我有指定文字或時間：
1. 用 altercut_set_text_lines 寫入，例如 ${call}
2. t 是文字，a 是第幾秒出現，b 是第幾秒消失，key 是重點字，place 可以是 top、middle、bottom；不寫 place 就自動找空位。

完成後用 altercut_view_frame 看每句出現的一刻，確認字清楚、沒有遮住臉。

我的文字和時間：【可在這裡寫，不寫就跟旁白】` : `Use the Alter Cut tools to add the text effect "${name}" (${presetId}) to my project directly.

Project ID: ${pid || 'find the open project with altercut_get_studio_state'}

If the video has a voice-over and I gave no text:
1. Run altercut_auto_captions to caption the voice, and correct any wrong words.
2. Add the effect with altercut_set_text_lines, giving only projectId and presetId, without lines. Words then appear with the voice.

If I gave text or times:
1. Write them with altercut_set_text_lines, for example ${call}
2. t is the text, a the second it appears, b the second it leaves, key the key word. place can be top, middle or bottom; leave it out to find free space automatically.

When done, use altercut_view_frame at the moment each line shows and check that it is clear and does not cover the face.

My text and times: [write here, or leave empty to follow the voice]`;
}
