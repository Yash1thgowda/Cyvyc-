export const PROHIBITED_WORDS = [
  'fuck', 'shit', 'bitch', 'crap', 'asshole', 'dick', 'pussy', 'cunt', 'bastard', 'slut', 'whore', 'nigger', 'faggot'
  // Add any additional strings sequentially
];

export function containsProhibitedWords(text: string): boolean {
  if (!text) return false;
  const lowercaseText = text.toLowerCase();
  
  // Create a regex to match exact words to prevent substring over-matching (e.g., 'scrapie' triggering on 'crap')
  return PROHIBITED_WORDS.some(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    return regex.test(lowercaseText);
  });
}
