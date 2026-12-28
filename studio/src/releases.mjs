// 每週三款新效果嘅出場次序。每週都要有唔同用途，唔好三款都係大字。
// 未到日子嘅效果：擁有人版見到「預定」，學生版同公開展示館完全唔會帶出去。
export const RELEASES = [];
// 統一兩線（2026-12-24 擁有人拍板）：
// 1. 公開開源版＝夥伴／課程基礎版（免費、完整、視覺豐富，不給人閹割感），直接帶 15 款精選 v7 場景＋經典效果。
// 2. 持續更新效果庫（RELEASES，Ongoing Effect Drops）與獨立主題素材包（PACKS）：留待後續以 .acpack 分批發佈，由夥伴課程或獨立素材包提供。
export const FREE = [
  // 跟聲口播行先：字同時間由客人自己條片嚟，換片即用
  'v7-key-stay', 'v7-one-word', 'v7-make-way', 'v7-read-along', 'v7-step-words', 'v7-letter-hop', 'v7-weight-lines', 'v7-underline', 'v7-line-build', 'v7-focus-in', 'v7-side-notes',
  'v7-grain-gradient', 'v7-ink-word', 'v7-crayon-point', 'v7-step-trail', 'v7-chalk-slate', 'v7-riso-sale', 'v7-toy-blocks', 'v7-arrow-sign',
  'v7-band-title', 'v7-dash-word', 'v7-neon-strips', 'v7-kraft-price', 'v7-rhinestone', 'v7-stitched-patch', 'v7-photo-letters',
];
// 課程版與開源版統一使用同一基礎包，新效果改由 RELEASES（持續更新效果庫 .acpack）分批加入
export const COURSE = [];
// v7 之前嘅舊效果，免費版只留呢批：每種版面揀最清楚嗰一款，加短片模板用到嘅。其餘留喺課程版
export const FREE_CLASSIC = `
tm-text-slam tm-pop-in tm-blur-reveal tm-tracking-in tm-stagger-in tm-typewriter tm-rolling-counter tm-karaoke-highlight tm-line-reveal tm-swing-in tm-highlighter tm-strikethrough tm-split-flap
tm-recipe-timer-bar tm-makeup-shade-tag tm-search-type-bar
cam-dolly-in cam-dolly-out cam-pan cam-tilt cam-crane-up cam-orbit cam-whip-pan cam-handheld cam-snap-zoom cam-rack-focus
cutout-05 cutout-55 cutout-87 cutout-89 cutout-97 cutout-119 cutout-135
ac-story-chapter-card ac-story-hook-reveal ac-ui-notify-stack ac-ui-chat-thread ac-doc-versus ac-doc-evidence ac-chart-stat-pop ac-chart-kpi-counter ac-chart-compare-bars ac-chart-donut-share ac-person-lower-third ac-ui-price-tag`.trim().split(/\s+/);
export const FREE_FILTERS = 'none alpine amber silver pastel faded vivid matcha-latte peach-soda tokyo-night kodak-gold cine-teal ink-noir ocean-mint sakura seoul-clean emerald-cine arctic-blue matte-doc nordic-grey deep-glow mono-warm-selenium mono-cyanotype film-stock halation vignette vhs-tape paper-grain warm-leak'.split(' ');
export const FREE_TRANSITIONS = 'cut cross-fade whip-push zoom-through flash-cut iris-wipe dip-black dip-white glitch-cut paper-tear tape-pull blinds slide-up slide-down slide-left slide-right whip-left whip-right clock-wipe spin-zoom film-burn light-leak page-peel brush-stroke shutter-blink'.split(' ');
// 已做好、未排期；湊夠三款先出
export const RESERVED = [];
// 獨立發售嘅素材包：永遠唔會入免費版、課程版同公開展示館，買咗先經效果包加入
export const PACKS = [];
// 只限擁有人自用：呢兩批係參考其他剪片工具嘅模板重做，或者由第三方學生包匯入，任何派出街嘅版本都唔可以帶
export const OWNER_ONLY_FX = /^(mf-|A0\d\d$)/;
export const packOf = (id) => PACKS.find((p) => p.ids.includes(id)) || null;
export function weekOf(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  return `${t.getUTCFullYear()}-W${String(Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7)).padStart(2, '0')}`;
}
export function weekDates(week) {
  const [y, w] = week.split('-W').map(Number), a = new Date(Date.UTC(y, 0, 4)); a.setUTCDate(a.getUTCDate() - (a.getUTCDay() || 7) + 1 + (w - 1) * 7);
  const b = new Date(a); b.setUTCDate(b.getUTCDate() + 6); return [a, b];
}
export const releaseOf = (id) => RELEASES.find((r) => r.ids.includes(id))?.week || '';
export const isUpcoming = (id, now = weekOf()) => RESERVED.includes(id) || Boolean(packOf(id)) || releaseOf(id) > now;
export const released = (now = weekOf()) => RELEASES.filter((r) => r.week <= now);
// 每款新效果屬於邊條線：free／course／weekly／pack；一款只可以屬於一條
export const lineOf = (id) => (packOf(id) ? 'pack' : FREE.includes(id) ? 'free' : COURSE.includes(id) ? 'course' : releaseOf(id) ? 'weekly' : '');
// 某個版本今日唔應該有嘅新效果。edition：owner／student（課程版）／free（開源版）
export const heldFrom = (edition, id, now = weekOf()) => edition !== 'owner' && (isUpcoming(id, now) || (edition === 'free' && lineOf(id) !== 'free'));
// NEW 只貼今個星期嗰三款，貼得太多就等於冇貼
export const isFresh = (id, now = weekOf()) => Boolean(releaseOf(id)) && releaseOf(id) === (released(now).at(-1)?.week || '');
