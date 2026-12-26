// Nấm Độc Tiểu Vu — Pháp sư (độc lan) (scaffold 2026-11-21, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/nam-doc-tieu-vu/hero.json; rules live in splus-mechanics AUTHORED_HIT.nam_doc_tieu_vu.
export const NAM_DOC_TIEU_VU_KIT = Object.freeze({
  id: 'hero_splus_nam_doc_tieu_vu',
  key: 'nam_doc_tieu_vu',
  passive: Object.freeze({ name: "Thiên Phú Nấm" }),
  basic: Object.freeze({ name: "Đòn Nấm", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Nấm", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const NAM_DOC_TIEU_VU_HERO = Object.freeze({
  id: 'hero_splus_nam_doc_tieu_vu', key: 'nam_doc_tieu_vu', number: null, catalogKind: 'authored-extra',
  name: "Nấm Độc Tiểu Vu", fullName: "Nấm Độc Tiểu Vu — Pháp sư (độc lan)", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'nam-doc-tieu-vu/2026-11-21-scaffold', gender: "", age: "",
  introduction: "Nấm Độc Tiểu Vu, tướng hệ Mộc giữ vai trò pháp sư (độc lan) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Nấm Độc Tiểu Vu đã sẵn sàng.", ultimate: "Nấm Độc Tiểu Vu tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/nam-doc-tieu-vu/portrait-a5833005.webp' }),
  iconId: 'splus.nam_doc_tieu_vu.ultimate', passiveName: "Thiên Phú Nấm",
  passive: Object.freeze({ id: 'nam_doc_tieu_vu.passive', name: "Thiên Phú Nấm", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'nam_doc_tieu_vu.basic', name: "Chúi Mũ Phụt Bào Tử", description: "Đứng xa chúi mũ nấm như nòng pháo, phụt hai loạt bào tử nhỏ rồi một loạt lớn.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'nam_doc_tieu_vu.skill', name: "Đòn Nấm", description: "Alias hiển thị của đòn thường, Nấm Độc Tiểu Vu không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'nam_doc_tieu_vu.ultimate', name: "Tuyệt Kỹ Nấm", description: "Cô bé vung gậy phù thủy, xoay vòng nhảy múa gọi nấm; cộng 15 nộ của bản thân.", target: 'Toàn bộ địch',
      effects: [{"do":"energy","who":"self","value":15}], cost: 60, cooldown: 0 })
  })
});
