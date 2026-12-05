export const ACTIVITY_TYPES = [
  {
    value: 'TREADMILL',
    label: 'Treadmill',
    color: 'emerald',
    caloriesPerMin: 9.5,
    fields: [
      { key: 'incline', label: 'Slope / Incline (%)', placeholder: 'e.g. 5', type: 'number', step: '0.5' },
      { key: 'speed', label: 'Speed (km/h)', placeholder: 'e.g. 8.5', type: 'number', step: '0.1' },
      { key: 'distance', label: 'Distance (km)', placeholder: 'e.g. 4.8', type: 'number', step: '0.1' },
      { key: 'heartRate', label: 'Avg Heart Rate (bpm)', placeholder: 'e.g. 148', type: 'number', step: '1' },
    ],
  },
  {
    value: 'RUNNING',
    label: 'Running',
    color: 'cyan',
    caloriesPerMin: 11,
    fields: [
      { key: 'distance', label: 'Distance (km)', placeholder: 'e.g. 6.2', type: 'number', step: '0.1' },
      { key: 'pace', label: 'Avg Pace (min/km)', placeholder: 'e.g. 5.2', type: 'number', step: '0.1' },
      { key: 'elevationGain', label: 'Elevation Gain (m)', placeholder: 'e.g. 85', type: 'number', step: '1' },
      { key: 'heartRate', label: 'Avg Heart Rate (bpm)', placeholder: 'e.g. 156', type: 'number', step: '1' },
    ],
  },
  {
    value: 'CYCLING',
    label: 'Cycling',
    color: 'amber',
    caloriesPerMin: 8.5,
    fields: [
      { key: 'distance', label: 'Distance (km)', placeholder: 'e.g. 18.5', type: 'number', step: '0.1' },
      { key: 'speed', label: 'Avg Speed (km/h)', placeholder: 'e.g. 24.0', type: 'number', step: '0.5' },
      { key: 'cadence', label: 'Cadence (rpm)', placeholder: 'e.g. 85', type: 'number', step: '1' },
      { key: 'resistance', label: 'Resistance Level', placeholder: 'e.g. 7', type: 'number', step: '1' },
    ],
  },
  {
    value: 'WEIGHT_TRAINING',
    label: 'Weight Training',
    color: 'violet',
    caloriesPerMin: 6.5,
    fields: [
      { key: 'muscleGroup', label: 'Target Muscle Group', placeholder: 'e.g. Chest & Triceps', type: 'text' },
      { key: 'sets', label: 'Total Sets', placeholder: 'e.g. 16', type: 'number', step: '1' },
      { key: 'reps', label: 'Avg Reps / Set', placeholder: 'e.g. 10', type: 'number', step: '1' },
      { key: 'topWeightKg', label: 'Top Working Weight (kg)', placeholder: 'e.g. 75', type: 'number', step: '0.5' },
    ],
  },
  {
    value: 'HIIT',
    label: 'HIIT',
    color: 'rose',
    caloriesPerMin: 12,
    fields: [
      { key: 'rounds', label: 'Intervals / Rounds', placeholder: 'e.g. 10', type: 'number', step: '1' },
      { key: 'workSeconds', label: 'Work Interval (sec)', placeholder: 'e.g. 40', type: 'number', step: '5' },
      { key: 'restSeconds', label: 'Rest Interval (sec)', placeholder: 'e.g. 20', type: 'number', step: '5' },
      { key: 'peakHeartRate', label: 'Peak Heart Rate (bpm)', placeholder: 'e.g. 176', type: 'number', step: '1' },
    ],
  },
  {
    value: 'SWIMMING',
    label: 'Swimming',
    color: 'cyan',
    caloriesPerMin: 9.8,
    fields: [
      { key: 'laps', label: 'Laps', placeholder: 'e.g. 30', type: 'number', step: '1' },
      { key: 'distanceMeters', label: 'Distance (m)', placeholder: 'e.g. 1500', type: 'number', step: '50' },
      { key: 'stroke', label: 'Primary Stroke', placeholder: 'e.g. Freestyle', type: 'text' },
    ],
  },
  {
    value: 'WALKING',
    label: 'Walking',
    color: 'emerald',
    caloriesPerMin: 4.5,
    fields: [
      { key: 'steps', label: 'Step Count', placeholder: 'e.g. 6500', type: 'number', step: '100' },
      { key: 'distance', label: 'Distance (km)', placeholder: 'e.g. 4.5', type: 'number', step: '0.1' },
    ],
  },
  {
    value: 'YOGA',
    label: 'Yoga',
    color: 'violet',
    caloriesPerMin: 3.5,
    fields: [
      { key: 'style', label: 'Style', placeholder: 'e.g. Vinyasa Flow', type: 'text' },
      { key: 'intensity', label: 'Intensity (1-10)', placeholder: 'e.g. 6', type: 'number', step: '1' },
    ],
  },
  {
    value: 'CARDIO',
    label: 'Cardio',
    color: 'amber',
    caloriesPerMin: 8.8,
    fields: [
      { key: 'equipment', label: 'Equipment', placeholder: 'e.g. Rowing Machine', type: 'text' },
      { key: 'heartRate', label: 'Avg Heart Rate (bpm)', placeholder: 'e.g. 145', type: 'number', step: '1' },
    ],
  },
];

export function getActivityMeta(type) {
  return (
    ACTIVITY_TYPES.find((t) => t.value === type) || {
      value: type,
      label: type ? type.replaceAll('_', ' ') : 'Workout',
      color: 'emerald',
      caloriesPerMin: 7,
      fields: [],
    }
  );
}

export function formatDuration(minutes) {
  if (!minutes && minutes !== 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

export function formatDateTime(iso) {
  if (!iso) return 'Just now';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
