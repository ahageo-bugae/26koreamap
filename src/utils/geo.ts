export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth radius in km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export interface DistanceScoreTier {
  points: number;
  label: string;
  tier: 'perfect' | 'excellent' | 'good' | 'fair' | 'near' | 'far' | 'miss';
}

export function calculateDistancePoints(distanceKm: number): DistanceScoreTier {
  if (distanceKm <= 10) {
    return { points: 100, label: '초정밀 적중', tier: 'perfect' };
  }
  if (distanceKm <= 25) {
    return { points: 85, label: '매우 정확', tier: 'excellent' };
  }
  if (distanceKm <= 50) {
    return { points: 70, label: '우수한 근접', tier: 'good' };
  }
  if (distanceKm <= 80) {
    return { points: 50, label: '권역 일치', tier: 'fair' };
  }
  if (distanceKm <= 120) {
    return { points: 30, label: '인근 위치', tier: 'near' };
  }
  if (distanceKm <= 180) {
    return { points: 15, label: '방향 일치', tier: 'far' };
  }
  return { points: 0, label: '위치 이탈', tier: 'miss' };
}
