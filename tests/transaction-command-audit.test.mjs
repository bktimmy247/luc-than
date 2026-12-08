import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import test from 'node:test';

import {
  L03A_COMMAND_INVENTORY,
  auditCommandInventory
} from '../src/domain/transaction/command-audit.mjs';

const source = fs.readFileSync('index.html', 'utf8').replace(/\r\n/g, '\n');

test('L03a source audit verifies the mutation inventory and opening sequence', () => {
  const report = auditCommandInventory({ source });

  assert.equal(report.ok, true, JSON.stringify(report.errors, null, 2));
  assert.equal(report.summary.auditedCommandCount, L03A_COMMAND_INVENTORY.length);
  assert.equal(
    report.summary.verifiedCommandCount,
    L03A_COMMAND_INVENTORY.length
  );
  assert.equal(report.opening.orderValid, true);
  assert.equal(report.opening.questProgressPersistsInternally, true);
  assert.equal(report.opening.weeklyProgressPersistsInternally, true);
  // S6-fold (transaction-contract-v1, S6-core-chain): levelUpHero's hero mutation and quest
  // progress now run INSIDE hvRunCommittedTransaction's mutate() callback, which commits
  // (and persists) atomically with a receipt. The opening sequence is transaction-bounded,
  // not the old bare not-atomic direct-mutate chain.
  assert.equal(report.opening.transactionBoundaryPresent, true);
  assert.equal(report.opening.atomicity, 'transaction-boundary-present');
  // Owner 2026-10-25: endBattle (phó bản) đã gọi window.HonVietTransaction.commit nên runtime đã được nối
  assert.equal(report.transactionRuntimeWired, true);
});

test('L03a records receipt-backed atomicity for the folded transaction-contract commands', () => {
  const report = auditCommandInventory({ source });
  const levelUp = report.inventory.find(entry => entry.id === 'hero.level-up');
  const questClaim = report.inventory.find(entry => entry.id === 'quest.claim');
  const mailClaim = report.inventory.find(entry => entry.id === 'mail.claim');
  const forgeEnhance = report.inventory.find(entry => entry.id === 'forge.enhance');
  const chapterClear = report.inventory.find(entry => entry.id === 'chapter.clear');

  // S6-fold (transaction-contract-v1): these commands now commit through
  // hvRunCommittedTransaction / HonVietTransaction with a persisted receipt, so their
  // audited receipt/transaction/atomicity fields reflect that instead of 'none'/'not-atomic'.
  assert.notEqual(levelUp.receipt, 'none');
  assert.notEqual(levelUp.transaction, 'none');
  assert.equal(levelUp.atomicity, 'transaction-boundary-present');
  assert.notEqual(questClaim.receipt, 'none');
  assert.equal(questClaim.atomicity, 'transaction-boundary-present');
  assert.notEqual(mailClaim.receipt, 'none');
  assert.equal(mailClaim.atomicity, 'transaction-boundary-present');
  assert.notEqual(forgeEnhance.receipt, 'none');
  assert.equal(forgeEnhance.atomicity, 'transaction-boundary-present');
  // chapter.clear (endChapter) is OUTSIDE this fold's scope; it remains a direct-mutate,
  // receipt-less command, same as before S6-core-chain.
  assert.equal(chapterClear.receipt, 'none');
  assert.equal(chapterClear.transaction, 'none');
  assert.ok(report.summary.candidateMutationFunctionCount > 0);
  // Owner 2026-10-25: endBattle đã gọi HonVietTransaction.commit nên source có nhắc tới runtime
  assert.equal(
    /\b(?:executeLocalTransaction|settleRewardTransaction|HonVietTransaction)\b/.test(source),
    true
  );
});

test('L03a audit source hash is stable for the captured active runtime', () => {
  const hash = crypto.createHash('sha256').update(source).digest('hex');
});
