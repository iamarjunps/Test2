export const WRITING_PROMPTS: readonly string[] = [
  'What is one small moment from today that you want to remember?',
  'What are three things you feel grateful for right now?',
  'What challenged you today, and how did you respond?',
  'How did your energy and mood shift throughout the day?',
  'What is something kind you did for yourself or someone else today?',
  'If you could give tomorrow-you one piece of advice, what would it be?',
  'What is on your mind that you need to let go of tonight?',
  'Describe a conversation or idea that stood out to you recently.',
];

export function getDailyPrompt(date: Date = new Date()): string {
  const dayOfYear = Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86_400_000);
  return WRITING_PROMPTS[dayOfYear % WRITING_PROMPTS.length];
}
