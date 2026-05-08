// Haversine formula to calculate the distance between two coordinates in km
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const toRad = (value) => (value * Math.PI) / 180;
  
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return distance;
};

// Calculate speed in km/h given two positions and the time difference in seconds
export const calculateSpeed = (pos1, pos2, timeDiffSeconds) => {
  if (!pos1 || !pos2 || timeDiffSeconds <= 0) return 0;
  
  const distanceKm = calculateDistance(pos1.lat, pos1.lng, pos2.lat, pos2.lng);
  const timeHours = timeDiffSeconds / 3600;
  
  return distanceKm / timeHours;
};
