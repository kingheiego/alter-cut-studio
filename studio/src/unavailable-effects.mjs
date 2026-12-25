// 偵測舊工程入面「唔喺呢個版本」嘅效果（例如學生版／免費版開咗舊版用過嘅 mf-*、A001–A065 或進階轉場／濾鏡）。
// 唔拒絕儲存，亦唔靜靜留白；由伺服器同編輯器共用，統一用四語書面語提示使用者。
import { choices, mofastIds, filterIds } from './model.mjs';
import { isV7 } from './v7/index.mjs';
import { isBrand } from './brand-scenes.mjs';
import { isAnyIgMotionOrVariant } from './ig-motion-pack.mjs';
import { isCutoutTemplate } from './cutout-backdrop-templates.mjs';
import { isStickerPreset } from './stickers-svg-catalog.mjs';
import { isAcComponent } from './ac-components.mjs';
import { isCameraMove } from './camera-moves.mjs';
import { validTitleSpec } from './title-templates.mjs';

export function isLayerEffectAvailable(l, { enabledFx = null } = {}) {
  if (!l || l.kind === 'sfx' || l.kind === 'caption') return true;
  const pid = String(l.presetId || '').trim();
  if (!pid) return true;
  if (l.kind === 'filter') {
    if (pid === 'none' || pid === 'color-adjust' || pid === 'filter' || pid.startsWith('adjust-')) return true;
    if (filterIds.includes(pid) || choices.look.includes(pid)) return true;
    return Boolean(l.props?.adjust);
  }
  if (pid.startsWith('pack-')) return true;
  if (isV7(pid) || isBrand(pid) || isAnyIgMotionOrVariant(pid) || isCutoutTemplate(pid) || isStickerPreset(pid) || isAcComponent(pid) || isCameraMove(pid)) return true;
  if (pid.startsWith('mockup-') || l.props?.mockup || pid.startsWith('atmo-') || l.props?.atmosphere || validTitleSpec(l.props?.titleSpec)) return true;
  if (mofastIds.includes(pid)) return true;
  if (Array.isArray(enabledFx) && enabledFx.includes(pid)) return true;
  return false;
}

export function findUnavailableEffects(p, { enabledFx = null } = {}) {
  const items = [];
  const seen = new Set();
  const add = (where, id, label = '') => {
    const key = String(id || '').trim();
    if (!key) return;
    items.push({ where, id: key, label: label || key });
    seen.add(key);
  };
  const fxSet = Array.isArray(enabledFx) ? new Set(enabledFx) : null;
  const mfSet = new Set(mofastIds);
  const flSet = new Set(filterIds);
  const trSet = new Set(choices.transition);
  const lkSet = new Set(choices.look);

  for (const c of p?.clips || []) {
    if (c?.fx && (!fxSet || !fxSet.has(c.fx))) add('clip.fx', c.fx);
    if (c?.mofast && !mfSet.has(c.mofast)) add('clip.mofast', c.mofast);
    if (c?.filter && c.filter !== 'none' && !flSet.has(c.filter)) add('clip.filter', c.filter);
    if (c?.transition && !trSet.has(c.transition)) add('clip.transition', c.transition);
    if (c?.look && !lkSet.has(c.look)) add('clip.look', c.look);
  }
  for (const l of p?.layers || []) {
    if (!isLayerEffectAvailable(l, { enabledFx })) {
      add('layer', l.presetId, l.label || l.presetId);
    }
  }
  return { ids: [...seen], items };
}

export function unavailableMessage(ids, lang = 0) {
  const list = (Array.isArray(ids) ? ids : []).slice(0, 4).join('、');
  const more = Array.isArray(ids) && ids.length > 4 ? `…（共 ${ids.length} 項）` : '';
  const moreEn = Array.isArray(ids) && ids.length > 4 ? `... (${ids.length} total)` : '';
  if (lang === 1) return `Some effects are not in this edition (${list}${moreEn}). Settings are kept and the project can still be saved.`;
  if (lang === 2) return `이 버전에 없는 효과가 포함되어 있습니다 (${list}${moreEn}). 설정은 유지되며 계속 저장할 수 있습니다.`;
  if (lang === 3) return `このバージョンに含まれないエフェクトがあります（${list}${moreEn}）。設定は保持され、保存もできます。`;
  return `此效果不在此版本中（${list}${more}），已保留原設定，仍可正常儲存。`;
}

export function layerUnavailableHint(lang = 0) {
  if (lang === 1) return 'This effect is not in this edition. Original settings are kept and the project can still be saved.';
  if (lang === 2) return '이 효과는 이 버전에 포함되어 있지 않습니다. 기존 설정은 유지되며 계속 저장할 수 있습니다.';
  if (lang === 3) return 'このエフェクトはこのバージョンに含まれていません。元の設定は保持され、保存もできます。';
  return '此效果不在此版本中，已保留原設定，仍可正常儲存。';
}
