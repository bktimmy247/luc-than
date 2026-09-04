const clone = (value) => JSON.parse(JSON.stringify(value));

export function createClaimQuestCommand({ commandId, questId } = {}) {
  return { schema: 'hon-viet-quest-command/v1', type: 'ClaimQuest', commandId, questId };
}

export function validateClaimQuest(command, { quests = [], definitions = [] } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-quest-command/v1' || command?.type !== 'ClaimQuest') return reject('invalid-schema');
  const quest = quests.find((entry) => entry.id === command.questId);
  const definition = definitions.find((entry) => entry.id === command.questId);
  if (!quest || !definition) return reject('unknown-quest', { questId: command.questId });
  if (quest.claimed) return reject('quest-already-claimed', { questId: command.questId });
  if (Number(quest.progress) < Number(definition.goal)) return reject('quest-not-ready', { questId: command.questId, progress: quest.progress, goal: definition.goal });
  return { accepted: true, questId: command.questId, reward: clone(definition.reward || {}), event: { schema: 'hon-viet-quest-command-event/v1', type: 'QuestRewardClaimed', commandId: command.commandId, questId: command.questId, reward: clone(definition.reward || {}) } };
}

export function createQuestCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateClaimQuest(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
