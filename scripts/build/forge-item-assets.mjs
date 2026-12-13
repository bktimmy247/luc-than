import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  EQUIPMENT_ASSET_REGISTRY,
  EQUIPMENT_ASSET_SCHEMA,
  EQUIPMENT_ASSET_VERSION,
  FORGE_MATERIAL_ASSETS,
  validateEquipmentAssetRegistry
} from '../../src/domain/equipment/item-assets.mjs';

// S6-DC-P1 marker contract (audit strategy B): this module only fills explicit
// `<!--HV_BUILD:*-->` slots — no anchor matching against surrounding code.
//   <!--HV_BUILD:forge-runtime-->  static slot in source index.html (replaces the
//     deleted dead renderForge region; the renderer ships from
//     src/ui/forge-item-assets-runtime.js).
//   <!--HV_BUILD:forge-head-->     placed at this module's chain position by
//     build-static.mjs (placeBuildMarker) right before this step runs, because a
//     source-static marker before </head> would flip byte order vs the chain-position
//     fragment installs (see build-static.mjs afk-chest comment).
const HEAD_SLOT = '<!--HV_BUILD:forge-head-->';
const RUNTIME_SLOT = '<!--HV_BUILD:forge-runtime-->';

const root = process.cwd();
const out = join(root, 'dist');
const check = validateEquipmentAssetRegistry();
if (!check.ok) throw new Error(`Equipment asset registry invalid: ${check.errors.join(', ')}`);

const registryJson = JSON.stringify(EQUIPMENT_ASSET_REGISTRY);
const materialsJson = JSON.stringify(FORGE_MATERIAL_ASSETS);
const schemaJson = JSON.stringify(EQUIPMENT_ASSET_SCHEMA);
const versionJson = JSON.stringify(EQUIPMENT_ASSET_VERSION);
const runtime = `<script id="forge-item-assets-v1">
(()=>{
  const registry=${registryJson};
  const materials=${materialsJson};
  globalThis.HON_VIET_EQUIPMENT_ASSET_SCHEMA=${schemaJson};
  globalThis.HON_VIET_EQUIPMENT_ASSET_VERSION=${versionJson};
  globalThis.HON_VIET_EQUIPMENT_ASSET_REGISTRY=registry;
  globalThis.HON_VIET_FORGE_MATERIAL_ASSETS=materials;
  globalThis.honVietEquipmentAssetFor=(itemOrSlot,rarity)=>{
    const slot=typeof itemOrSlot==='string'?itemOrSlot:itemOrSlot?.slot;
    const rar=typeof itemOrSlot==='string'?rarity:itemOrSlot?.rar;
    return registry[String(slot||'')]?.[String(rar||'').toLowerCase()]?.path||null;
  };
  globalThis.honVietForgeMaterialAssetFor=id=>materials[String(id||'')]?.path||null;
})();
</script>
`;
const css = readFileSync(join(root, 'src/ui/forge-item-assets.css'), 'utf8');
const uiRuntime = readFileSync(join(root, 'src/ui/forge-item-assets-runtime.js'), 'utf8');
new Function(uiRuntime);

function fillSlot(html, slot, payload) {
  const parts = html.split(`${slot}\n`);
  if (parts.length !== 2) throw new Error(`Build slot ${slot} must appear exactly once, found ${parts.length - 1}`);
  if (payload.includes(slot)) throw new Error(`Payload must not contain its own slot ${slot}`);
  return parts[0] + payload + parts[1];
}

const path = join(out, 'index.html');
let html = readFileSync(path, 'utf8');
if (html.includes('id="forge-item-assets-v1"')) throw new Error('Forge item asset runtime already installed');
html = fillSlot(html, RUNTIME_SLOT, `${uiRuntime}\n`);
html = fillSlot(html, HEAD_SLOT, `<style id="forge-item-assets-css">${css}</style>\n${runtime}`);
writeFileSync(path, html);
console.log(`Forge item assets installed: ${Object.keys(EQUIPMENT_ASSET_REGISTRY).length} slots, ${Object.values(EQUIPMENT_ASSET_REGISTRY).reduce((n, slot) => n + Object.keys(slot).length, 0)} equipment icons, ${Object.keys(FORGE_MATERIAL_ASSETS).length} material icons`);
