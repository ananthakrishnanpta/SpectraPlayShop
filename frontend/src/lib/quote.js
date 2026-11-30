export function estimate(items, coins, spendShards) {
  const subtotal = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0)
  let shards = 0
  if (spendShards && coins > 0 && subtotal > 0) {
    shards = Math.min(coins, Math.floor(subtotal / 10))
  }
  let total = subtotal - shards
  if (total < 1) {
    shards = Math.max(0, shards - Math.ceil(1 - total))
    total = subtotal - shards
  }
  const quantity = items.reduce((sum, item) => sum + item.quantity, 0)
  let xp = items.reduce((sum, item) => sum + Number(item.xpReward) * item.quantity, 0)
  if (quantity >= 3) xp += 40
  return {
    subtotal,
    shards,
    total,
    xp,
    squad: quantity >= 3,
    coinsBack: Math.floor(total / 100) + (quantity >= 3 ? 5 : 0),
  }
}
