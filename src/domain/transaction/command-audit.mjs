export const COMMAND_AUDIT_SCHEMA = 'hon-viet-command-audit/v1';

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}

const inventoryRows = [
  {
    id: 'hero.level-up',
    family: 'hero',
    functionName: 'levelUpHero',
    entrypoint: 'levelUpHero(id,commandId)',
    scope: 'deep-slice',
    cost: 'gold via levelCost(id)',
    credit: 'hero.level++',
    persist: ['questProgress(level,1,false)', 'hvRunCommittedTransaction -> persist()'],
    event: ['questProgress(level,1,false)', 'weeklyProgress via helper'],
    receipt: 'hvRunCommittedTransaction/executeLocalTransaction (P.receipts[commandId])',
    transaction: 'HonVietTransaction (executeLocalTransaction)',
    atomicity: 'transaction-boundary-present',
    finding: 'S6-fold (transaction-contract-v1): hero mutate, quest progress and persist now run inside one committed local transaction with a receipt; duplicate commandId replays the receipt instead of re-mutating.',
    sourceMarkers: [
      'function levelUpHero(id,commandId)',
      'hero.level++',
      "questProgress('level',1,false)",
      'hvRunCommittedTransaction('
    ]
  },
  {
    id: 'hero.star-up',
    family: 'hero',
    functionName: 'starUpHero',
    entrypoint: 'starUpHero(id)',
    scope: 'inventory',
    cost: 'shards[id] via starCost(id)',
    // S6-k2-reg: hero-rarity-stars-v1 folded - the star write now clamps through heroStars(id).
    credit: 'P.heroes[id].stars=heroStars(id)+1',
    persist: ['persist()'],
    event: [],
    receipt: 'none',
    transaction: 'none',
    atomicity: 'direct-mutate',
    finding: 'Trừ shard và tăng sao trực tiếp, chưa có receipt.',
    sourceMarkers: [
      'function starUpHero(id)',
      'P.shards[id]=have-c',
      'P.heroes[id].stars=heroStars(id)+1',
      'persist()'
    ]
  },
  {
    id: 'reward.apply',
    family: 'reward',
    functionName: 'applyReward',
    entrypoint: 'applyReward(rw)',
    scope: 'shared-helper',
    cost: 'none',
    credit: 'gold/gems/tinh/hoat/shards',
    persist: [],
    event: [],
    receipt: 'none',
    transaction: 'none',
    atomicity: 'caller-owned',
    finding: 'Helper mutate state nhưng không tự ghi receipt; caller quyết định persist.',
    sourceMarkers: [
      'function applyReward(rw)',
      'P.gold+=rw.gold',
      'P.shards[rw.shardHero]'
    ]
  },
  {
    id: 'campaign.start',
    family: 'campaign',
    functionName: 'startChapter',
    entrypoint: 'startChapter(idx,options)',
    scope: 'inventory',
    cost: 'stamina via spendStamina(costCampaign)',
    credit: 'P.campaignStages[idx] / cleared chapter',
    persist: ['spendStamina()', 'stage transition persist()', 'endChapter persist()'],
    event: ['runBattle callback'],
    receipt: 'none',
    transaction: 'none',
    atomicity: 'multi-persist',
    finding: 'Một lượt campaign có nhiều boundary persist trước settlement cuối.',
    sourceMarkers: [
      'function startChapter(idx,options={})',
      'spendStamina(DATA.daily.costCampaign)',
      'P.campaignStages[idx]=',
      'endChapter({referenceLoop:true,autoContinue:resultAction==="next"})'
    ]
  },
  {
    id: 'chapter.clear',
    family: 'campaign',
    functionName: 'endChapter',
    entrypoint: 'endChapter(options)',
    scope: 'inventory',
    cost: 'none',
    credit: 'chapter gold/gems/shards + unlockHero',
    persist: ['weeklyProgress()', 'persist()'],
    event: ['worldChronicle', 'journal', 'mail', 'chat', 'clan XP'],
    receipt: 'none',
    transaction: 'none',
    atomicity: 'multi-side-effect',
    finding: 'Reward, unlock, progress và side effect cùng mutate trực tiếp; chưa có chapter receipt.',
    sourceMarkers: [
      'function endChapter(options={})',
      'P.clearedChapters.push(idx)',
      'applyReward(rr)',
      'P.unlockedChapters.push(idx+1)',
      'persist()'
    ]
  },
  {
    id: 'quest.progress',
    family: 'quest',
    functionName: 'questProgress',
    entrypoint: 'questProgress(type,amt,save=true)',
    scope: 'deep-slice',
    cost: 'none',
    credit: 'P.daily.quests progress',
    persist: ['weeklyProgress(type,amt,save)', 'if(ch&&save)persist()'],
    event: ['weeklyProgress(type,amt,save)'],
    receipt: 'none',
    transaction: 'none',
    atomicity: 'caller-owned',
    finding: 'S6-fold (transaction-contract-v1): questProgress gained a save flag so callers already inside a committed transaction (levelUpHero, forge craft/choose) can defer this persist to the outer commit; other callers keep the previous default (save=true, persists immediately).',
    sourceMarkers: [
      'function questProgress(type,amt,save=true)',
      'weeklyProgress(type,amt,save)',
      'if(ch&&save)persist()'
    ]
  },
  {
    id: 'quest.claim',
    family: 'quest',
    functionName: 'claimQuest',
    entrypoint: 'claimQuest(id,commandId)',
    scope: 'inventory',
    cost: 'none',
    credit: 'daily reward via applyReward',
    persist: ['hvRunCommittedTransaction -> persist()'],
    event: ['hvApplyClanXp(5)'],
    receipt: 'hvRunCommittedTransaction/settleRewardTransaction (P.receipts[commandId])',
    transaction: 'HonVietTransaction (settleRewardTransaction)',
    atomicity: 'transaction-boundary-present',
    finding: 'S6-fold (transaction-contract-v1): claim, reward credit and clan XP now commit as one receipt-backed transaction; afterCommit fires the clan level-up toast only once per commandId.',
    sourceMarkers: [
      'function claimQuest(id,commandId)',
      'q.claimed=true',
      'hvApplyClanXp(5)',
      'hvRunCommittedTransaction('
    ]
  },
  {
    id: 'weekly.progress',
    family: 'quest',
    functionName: 'weeklyProgress',
    entrypoint: 'weeklyProgress(type,amt=1,save=true)',
    scope: 'inventory',
    cost: 'none',
    credit: 'P.weekly.quests progress',
    persist: ['if(ch&&save)persist()'],
    event: [],
    receipt: 'none',
    transaction: 'none',
    atomicity: 'caller-owned',
    finding: 'S6-fold (transaction-contract-v1): weeklyProgress gained the same save flag as questProgress so levelUpHero/forge craft/choose can defer this persist into their outer committed transaction; direct callers keep immediate persist.',
    sourceMarkers: [
      'function weeklyProgress(type,amt=1,save=true)',
      'P.weekly.quests.forEach',
      'if(ch&&save)persist()'
    ]
  },
  {
    id: 'weekly.claim',
    family: 'quest',
    functionName: 'claimWeeklyQuest',
    entrypoint: 'claimWeeklyQuest(id)',
    scope: 'inventory',
    cost: 'none',
    credit: 'weekly points + reward',
    persist: ['persist()'],
    event: [],
    receipt: 'none',
    transaction: 'none',
    atomicity: 'direct-mutate',
    finding: 'Claim reward tuần chưa có receipt.',
    sourceMarkers: [
      'function claimWeeklyQuest(id)',
      'q.claimed=true',
      'applyReward(d.reward)',
      'persist()'
    ]
  },
  {
    id: 'weekly.milestone',
    family: 'quest',
    functionName: 'claimWeeklyMilestone',
    entrypoint: 'claimWeeklyMilestone(p)',
    scope: 'inventory',
    cost: 'none',
    credit: 'weekly milestone reward',
    persist: ['persist()'],
    event: [],
    receipt: 'none',
    transaction: 'none',
    atomicity: 'direct-mutate',
    finding: 'Claim milestone tuần chưa có receipt.',
    sourceMarkers: [
      'function claimWeeklyMilestone(p)',
      'P.weekly.claimed.includes(p)',
      'applyReward(m.reward)',
      'persist()'
    ]
  },
  {
    id: 'activity.milestone',
    family: 'quest',
    functionName: 'claimActMilestone',
    entrypoint: 'claimActMilestone(p)',
    scope: 'inventory',
    cost: 'none',
    credit: 'daily activity reward',
    persist: ['persist()'],
    event: [],
    receipt: 'none',
    transaction: 'none',
    atomicity: 'direct-mutate',
    finding: 'Claim mốc hoạt động ngày chưa có receipt.',
    sourceMarkers: [
      'function claimActMilestone(p)',
      'P.daily.actClaimed.includes(p)',
      'applyReward(m.reward)',
      'persist()'
    ]
  },
  {
    id: 'idle.claim',
    family: 'idle',
    functionName: 'claimIdle',
    entrypoint: 'claimIdle()',
    scope: 'inventory',
    cost: 'none',
    credit: 'idle gold',
    persist: ['questProgress()', 'clanDutyProgress()', 'persist()'],
    event: ['journal'],
    receipt: 'none',
    transaction: 'none',
    atomicity: 'nested-persist',
    finding: 'Idle gold và activity side effects có nhiều helper mutate/persist.',
    sourceMarkers: [
      'function claimIdle()',
      'P.gold+=p.gold',
      "questProgress('idle',1)",
      'persist()'
    ]
  },
  {
    id: 'signin.claim',
    family: 'daily',
    functionName: 'claimSignIn',
    entrypoint: 'claimSignIn()',
    scope: 'inventory',
    cost: 'none',
    credit: 'sign-in gold/gems/stamina',
    persist: ['persist()'],
    event: ['journal', 'petBondActivity'],
    receipt: 'none',
    transaction: 'none',
    atomicity: 'direct-mutate',
    finding: 'Claim ngày và reward trực tiếp mutate, chưa có receipt.',
    sourceMarkers: [
      'function claimSignIn()',
      'applyReward(rw)',
      'P.daily.signInClaimedDay=d',
      'persist()'
    ]
  },
  {
    id: 'mail.claim',
    family: 'mail',
    functionName: 'claimMail',
    entrypoint: 'claimMail(id,commandId)',
    scope: 'inventory',
    cost: 'none',
    credit: 'mail reward',
    persist: ['hvRunCommittedTransaction -> persist()'],
    event: [],
    receipt: 'hvRunCommittedTransaction/settleRewardTransaction (P.receipts[commandId])',
    transaction: 'HonVietTransaction (settleRewardTransaction)',
    atomicity: 'transaction-boundary-present',
    finding: 'S6-fold (transaction-contract-v1): mail claimed-flag and reward credit now commit as one receipt-backed transaction instead of a bare direct mutate.',
    sourceMarkers: [
      'function claimMail(id,commandId)',
      'm.claimed=true',
      'hvRunCommittedTransaction('
    ]
  },
  {
    id: 'mail.claim-all',
    family: 'mail',
    functionName: 'claimAllMail',
    entrypoint: 'claimAllMail()',
    scope: 'inventory',
    cost: 'none',
    credit: 'nhiều mail reward',
    persist: ['persist()'],
    event: [],
    receipt: 'none',
    transaction: 'none',
    atomicity: 'batch-direct-mutate',
    finding: 'Batch claim không có commandId/receipt cho từng mail hoặc batch.',
    sourceMarkers: [
      'function claimAllMail()',
      'P.mail.forEach',
      'applyReward(m.reward)',
      'persist()'
    ]
  },
  {
    id: 'gift-code.redeem',
    family: 'reward',
    functionName: 'redeemCode',
    entrypoint: 'redeemCode(str)',
    scope: 'inventory',
    cost: 'none',
    credit: 'gold/gems/stamina',
    persist: ['persist()'],
    event: [],
    receipt: 'codes array only',
    transaction: 'none',
    atomicity: 'direct-mutate',
    finding: 'Codes array là guard nghiệp vụ, chưa phải transaction receipt.',
    sourceMarkers: [
      'function redeemCode(str)',
      'P.codes.push(k)',
      'P.gold+=g.gold',
      'persist()'
    ]
  },
  {
    id: 'forge.mold',
    family: 'forge',
    functionName: 'setForgeMold',
    entrypoint: 'setForgeMold(id,commandId)',
    scope: 'inventory',
    cost: 'none',
    credit: 'P.economy.forgeMold',
    persist: ['forgeCommand -> hvRunCommittedTransaction -> persist()'],
    event: [],
    receipt: 'hvRunCommittedTransaction/executeLocalTransaction via forgeCommand (P.receipts[commandId])',
    transaction: 'HonVietTransaction (executeLocalTransaction via forgeCommand)',
    atomicity: 'transaction-boundary-present',
    finding: 'S6-fold (transaction-contract-v1): setForgeMold now delegates to the shared forgeCommand() transaction owner; mold change commits with a receipt instead of a bare direct mutate.',
    sourceMarkers: [
      'function setForgeMold(id, commandId)',
      "forgeCommand('mold', { mold: id }, commandId)",
      'function forgeCommand(action, payload = {}, commandId)'
    ]
  },
  {
    id: 'forge.dual-start',
    family: 'forge',
    functionName: 'startDualForge',
    entrypoint: 'startDualForge(slot,commandId)',
    scope: 'inventory',
    cost: 'tinh + gold',
    credit: 'forgePending/candidates',
    persist: ['forgeCommand -> hvRunCommittedTransaction -> persist()'],
    event: [],
    receipt: 'hvRunCommittedTransaction/executeLocalTransaction via forgeCommand (P.receipts[commandId])',
    transaction: 'HonVietTransaction (executeLocalTransaction via forgeCommand)',
    atomicity: 'transaction-boundary-present',
    finding: 'S6-fold (transaction-contract-v1): startDualForge now delegates to forgeCommand(); dual-forge cost debit and pending-candidate creation commit as one receipt-backed transaction.',
    sourceMarkers: [
      'function startDualForge(slot, commandId)',
      "forgeCommand('dual', { slot }, commandId)",
      'function forgeCommand(action, payload = {}, commandId)'
    ]
  },
  {
    id: 'forge.dual-choose',
    family: 'forge',
    functionName: 'chooseDualForge',
    entrypoint: 'chooseDualForge(index,commandId,pendingId)',
    scope: 'inventory',
    cost: 'pending forge đã trả trước',
    credit: 'state.inventory.push(item)',
    persist: ["questProgress('craft',1,false)", 'forgeCommand -> hvRunCommittedTransaction -> persist()'],
    event: [],
    receipt: 'hvRunCommittedTransaction/executeLocalTransaction via forgeCommand (P.receipts[commandId])',
    transaction: 'HonVietTransaction (executeLocalTransaction via forgeCommand)',
    atomicity: 'transaction-boundary-present',
    finding: 'S6-fold (transaction-contract-v1): chooseDualForge now delegates to forgeCommand(); candidate selection and craft quest progress commit inside one receipt-backed transaction.',
    sourceMarkers: [
      'function chooseDualForge(index, commandId, pendingId = forgePendingId(P))',
      "questProgress('craft', 1, false)",
      'function forgeCommand(action, payload = {}, commandId)'
    ]
  },
  {
    id: 'forge.craft',
    family: 'forge',
    functionName: 'craftItem',
    entrypoint: 'craftItem(slot,commandId)',
    scope: 'inventory',
    cost: 'tinh + gold',
    credit: 'state.inventory.push(item)',
    persist: ["questProgress('craft',1,false)", 'forgeCommand -> hvRunCommittedTransaction -> persist()'],
    event: [],
    receipt: 'hvRunCommittedTransaction/executeLocalTransaction via forgeCommand (P.receipts[commandId])',
    transaction: 'HonVietTransaction (executeLocalTransaction via forgeCommand)',
    atomicity: 'transaction-boundary-present',
    finding: 'S6-fold (transaction-contract-v1): craftItem now delegates to forgeCommand(); cost debit, item creation and craft quest progress commit inside one receipt-backed transaction.',
    sourceMarkers: [
      'function craftItem(slot, commandId)',
      "forgeCommand('craft', { slot }, commandId)",
      "questProgress('craft', 1, false)"
    ]
  },
  {
    id: 'forge.enhance',
    family: 'forge',
    functionName: 'enhanceItem',
    entrypoint: 'enhanceItem(uid,commandId)',
    scope: 'inventory',
    cost: 'gold + hoat',
    credit: 'item.lvl++',
    persist: ['forgeCommand -> hvRunCommittedTransaction -> persist()'],
    event: [],
    receipt: 'hvRunCommittedTransaction/executeLocalTransaction via forgeCommand (P.receipts[commandId])',
    transaction: 'HonVietTransaction (executeLocalTransaction via forgeCommand)',
    atomicity: 'transaction-boundary-present',
    finding: 'S6-fold (transaction-contract-v1): enhanceItem now delegates to forgeCommand(); cost debit and item level-up commit as one receipt-backed transaction.',
    sourceMarkers: [
      'function enhanceItem(uid, commandId)',
      "forgeCommand('enhance', { uid }, commandId)",
      'if (action === \'enhance\') item.lvl = change.level;'
    ]
  },
  {
    id: 'forge.salvage',
    family: 'forge',
    functionName: 'salvageItem',
    entrypoint: 'salvageItem(uid,commandId,quote)',
    scope: 'inventory',
    cost: 'item removal',
    credit: 'state.tinh += gain (via applyRewardFn)',
    persist: ['forgeCommand -> hvRunCommittedTransaction -> persist()'],
    event: [],
    receipt: 'hvRunCommittedTransaction/settleRewardTransaction via forgeCommand (P.receipts[commandId])',
    transaction: 'HonVietTransaction (settleRewardTransaction via forgeCommand)',
    atomicity: 'transaction-boundary-present',
    finding: 'S6-fold (transaction-contract-v1): salvageItem now delegates to forgeCommand(); item removal and Tinh Lực credit commit as one receipt-backed reward transaction.',
    sourceMarkers: [
      'function salvageItem(uid, commandId, quote)',
      "forgeCommand('salvage', { uid, quote }, commandId)",
      "state.inventory = state.inventory.filter(candidate => candidate.uid !== payload.uid);"
    ]
  },
  {
    id: 'hero.unlock',
    family: 'hero',
    functionName: 'unlockHero',
    entrypoint: 'unlockHero(id)',
    scope: 'shared-helper',
    cost: 'none',
    credit: 'P.heroes[id].owned=true',
    persist: ['persist()'],
    event: [],
    receipt: 'none',
    transaction: 'none',
    atomicity: 'caller-owned',
    finding: 'Helper có thể mở cả legacy hero nếu caller đưa ID tồn tại trong DATA.',
    sourceMarkers: [
      'function unlockHero(id)',
      'P.heroes[id].owned=true',
      'persist()'
    ]
  }
];

export const L03A_COMMAND_INVENTORY = deepFreeze(inventoryRows);

function functionBodies(source) {
  const result = [];
  // S6-fold (transaction-contract-v1) note: allow ONE level of nested parens inside the
  // parameter list so default-value call expressions like
  // "chooseDualForge(index, commandId, pendingId = forgePendingId(P))" still match. The
  // previous [^)]* stopped at the FIRST ')', which is the nested call's closer, not the
  // parameter list's closer, and silently dropped the entrypoint from the audit.
  const declaration = /function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\((?:[^()]|\([^()]*\))*\)\s*\{/g;
  let match;
  while ((match = declaration.exec(source))) {
    const open = declaration.lastIndex - 1;
    let depth = 0;
    let quote = null;
    let escaped = false;
    let lineComment = false;
    let blockComment = false;
    let close = -1;
    for (let index = open; index < source.length; index += 1) {
      const character = source[index];
      const next = source[index + 1];
      if (lineComment) {
        if (character === '\n') lineComment = false;
        continue;
      }
      if (blockComment) {
        if (character === '*' && next === '/') {
          blockComment = false;
          index += 1;
        }
        continue;
      }
      if (quote) {
        if (escaped) escaped = false;
        else if (character === '\\') escaped = true;
        else if (character === quote) quote = null;
        continue;
      }
      if (character === '/' && next === '/') {
        lineComment = true;
        index += 1;
        continue;
      }
      if (character === '/' && next === '*') {
        blockComment = true;
        index += 1;
        continue;
      }
      if (character === '"' || character === "'" || character === String.fromCharCode(96)) {
        quote = character;
        continue;
      }
      if (character === '{') depth += 1;
      else if (character === '}') {
        depth -= 1;
        if (depth === 0) {
          close = index;
          break;
        }
      }
    }
    if (close < 0) continue;
    const body = source.slice(match.index, close + 1);
    const signals = [];
    if (new RegExp('\\bP\\.[A-Za-z_$][A-Za-z0-9_$]*(?:(?:\\.[A-Za-z_$][A-Za-z0-9_$]*)|(?:\\[[^\\]]+\\]))*\\s*(?:\\+\\+|--|[+*/%\\-]?=)').test(body)) {
      signals.push('direct-player-write');
    }
    if (/\bpersist\s*\(/.test(body)) signals.push('persist-call');
    if (/\bapplyReward\s*\(/.test(body)) signals.push('reward-credit-call');
    if (/\bspendStamina\s*\(/.test(body)) signals.push('stamina-debit-call');
    if (/\b(?:executeLocalTransaction|settleRewardTransaction|HonVietTransaction)\b/.test(body)) {
      signals.push('receipt-aware-call');
    }
    result.push({
      name: match[1],
      start: match.index,
      end: close + 1,
      body,
      signals
    });
  }
  return result;
}

function openingSequence(source, bodies) {
  const level = bodies.find(entry => entry.name === 'levelUpHero');
  const quest = bodies.find(entry => entry.name === 'questProgress');
  const weekly = bodies.find(entry => entry.name === 'weeklyProgress');
  const indexOf = (body, marker) => body ? body.indexOf(marker) : -1;
  // S6-fold (transaction-contract-v1): levelUpHero's hero mutation and quest progress now
  // run INSIDE the hvRunCommittedTransaction mutate() callback, which the outer transaction
  // commits (and persists) atomically as a single step -- there is no separate bare "outer
  // persist()" call left inside levelUpHero's own body to order against (persist happens one
  // call frame up, inside hvRunCommittedTransaction, after the mutate callback returns).
  // The order check below still verifies the two mutate-callback steps run in the documented
  // order; atomicity is now asserted via transactionBoundaryPresent instead of a 3-step offset
  // chase, since the commit boundary (not call order) is what makes this atomic.
  const levelOrder = [
    { step: 'hero-mutation', marker: 'hero.level++', offset: indexOf(level?.body, 'hero.level++') },
    { step: 'quest-progress', marker: "questProgress('level',1,false)", offset: indexOf(level?.body, "questProgress('level',1,false)") },
    { step: 'transaction-commit', marker: 'hvRunCommittedTransaction(', offset: indexOf(level?.body, 'hvRunCommittedTransaction(') }
  ];
  const orderValid = levelOrder.every(entry => entry.offset >= 0) &&
    levelOrder[2].offset < levelOrder[0].offset && // hvRunCommittedTransaction( opens before its mutate() callback body
    levelOrder[0].offset < levelOrder[1].offset;   // hero.level++ runs before questProgress inside that callback
  const transactionBoundaryPresent =
    /\b(?:executeLocalTransaction|settleRewardTransaction|HonVietTransaction|hvRunCommittedTransaction)\b/.test(
      level?.body || ''
    );
  return {
    chain: ['levelUpHero', 'questProgress', 'weeklyProgress'],
    order: levelOrder,
    orderValid,
    questProgressPersistsInternally: /\bpersist\s*\(/.test(quest?.body || ''),
    weeklyProgressPersistsInternally: /\bpersist\s*\(/.test(weekly?.body || ''),
    transactionBoundaryPresent,
    atomicity: transactionBoundaryPresent
      ? 'transaction-boundary-present'
      : (orderValid ? 'not-atomic' : 'unverified'),
    requiredFailureTest: 'Inject a SAVE_WRITE_FAILED persist failure inside hvRunCommittedTransaction; verify state/quest/receipt all roll back together (see transaction-level-up-integration L03b).'
  };
}

export function auditCommandInventory({
  source,
  inventory = L03A_COMMAND_INVENTORY
} = {}) {
  if (typeof source !== 'string' || !source.trim()) {
    throw new TypeError('Runtime source must be a non-empty string.');
  }
  const rows = Array.isArray(inventory) ? inventory : [];
  const bodies = functionBodies(source);
  const bodyByName = new Map(bodies.map(entry => [entry.name, entry]));
  const errors = [];
  const audited = rows.map(row => {
    const body = bodyByName.get(row.functionName);
    const missingMarkers = (Array.isArray(row.sourceMarkers) ? row.sourceMarkers : [])
      .filter(marker => !source.includes(marker));
    if (!body) {
      errors.push({
        code: 'MISSING_ENTRYPOINT',
        id: row.id,
        functionName: row.functionName
      });
    }
    if (missingMarkers.length) {
      errors.push({
        code: 'MISSING_SOURCE_MARKER',
        id: row.id,
        markers: missingMarkers
      });
    }
    return {
      ...row,
      sourceVerified: Boolean(body) && missingMarkers.length === 0,
      actualSignals: body?.signals || []
    };
  });
  const candidates = bodies
    .filter(entry => entry.signals.length > 0)
    .map(entry => ({
      functionName: entry.name,
      sourceOffset: entry.start,
      signals: [...entry.signals]
    }));
  const opening = openingSequence(source, bodies);
  return {
    schema: COMMAND_AUDIT_SCHEMA,
    ok: errors.length === 0,
    transactionRuntimeWired: /\b(?:executeLocalTransaction|settleRewardTransaction|HonVietTransaction)\b/.test(source),
    errors,
    inventory: audited,
    candidates,
    opening,
    summary: {
      declaredFunctionCount: bodies.length,
      auditedCommandCount: audited.length,
      verifiedCommandCount: audited.filter(entry => entry.sourceVerified).length,
      candidateMutationFunctionCount: candidates.length,
      receiptAwareCandidateCount: candidates.filter(entry =>
        entry.signals.includes('receipt-aware-call')
      ).length,
      missingSourceMarkerCount: errors.filter(error => error.code === 'MISSING_SOURCE_MARKER').length,
      missingEntrypointCount: errors.filter(error => error.code === 'MISSING_ENTRYPOINT').length
    }
  };
}
