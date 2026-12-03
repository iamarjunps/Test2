export type MoodType = 'happy' | 'calm' | 'neutral' | 'sad' | 'angry';

export interface MoodOption {
  value: MoodType;
  label: string;
  emoji: string;
  color: string;
}

export const MOOD_OPTIONS: readonly MoodOption[] = [
  { value: 'happy', label: 'Happy', emoji: '😊', color: '#FFD166' },
  { value: 'calm', label: 'Calm', emoji: '😌', color: '#8BC9A7' },
  { value: 'neutral', label: 'Neutral', emoji: '😐', color: '#B8B8B8' },
  { value: 'sad', label: 'Sad', emoji: '😢', color: '#6C9BCF' },
  { value: 'angry', label: 'Angry', emoji: '😡', color: '#EF767A' },
];

const FALLBACK_MOOD: MoodOption = {
  value: 'neutral',
  label: 'Neutral',
  emoji: '😐',
  color: '#B8B8B8',
};

export function getMoodOption(mood?: string): MoodOption {
  if (!mood) {
    return FALLBACK_MOOD;
  }

  return (
    MOOD_OPTIONS.find((option) => option.value === mood.toLowerCase()) ?? {
      value: 'neutral',
      label: mood,
      emoji: '📝',
      color: '#B8B8B8',
    }
  );
}
