export const isMobileOnRoad = status => Boolean(
  status && (status.type === 'betweenStops' || status.type === 'atStop')
)

export const getOtherMobiles = (mobiles, onRoadMobileIds) => {
  return mobiles.filter(mobile => !onRoadMobileIds.has(mobile.id))
}
