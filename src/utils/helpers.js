export const formatPoints = (points) => {
  if (points >= 1000) return `${(points / 1000).toFixed(1)}K`
  return points.toString()
}

export const getInitials = (name) => {
  if (!name) return '??'
  return name.substring(0, 2).toUpperCase()
}

export const getAvatarColor = (index) => {
  const colors = ['bg-brand', 'bg-royal', 'bg-success', 'bg-royal-light']
  return colors[index % colors.length]
}

export const getRandomRotation = () => {
  const angles = [-2, -1, 0, 1, 2]
  return angles[Math.floor(Math.random() * angles.length)]
}
