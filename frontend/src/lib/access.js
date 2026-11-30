export const Permission = {
  PRODUCT_WRITE: 'product:write',
  PRODUCT_DELETE: 'product:delete',
  ORDER_MANAGE: 'order:manage',
  USER_READ: 'user:read',
  USER_MANAGE: 'user:manage',
}

export function can(player, permission) {
  return Boolean(player?.permissions?.includes(permission))
}

export const rarityClass = {
  COMMON: 'border-line',
  RARE: 'border-cyan',
  EPIC: 'border-violet',
  LEGENDARY: 'border-amber',
}
