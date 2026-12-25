import type { DifficultyId } from '../types/game';
import type { VocabularyEntry } from './types';

const EASY: readonly VocabularyEntry[] = [
  { id: 'en-cat', word: 'cat', meaning: 'kucing', category: 'Animals', difficulty: 'easy' },
  { id: 'en-dog', word: 'dog', meaning: 'anjing', category: 'Animals', difficulty: 'easy' },
  { id: 'en-bird', word: 'bird', meaning: 'burung', category: 'Animals', difficulty: 'easy' },
  { id: 'en-fish', word: 'fish', meaning: 'ikan', category: 'Animals', difficulty: 'easy' },
  { id: 'en-egg', word: 'egg', meaning: 'telur', category: 'Food', difficulty: 'easy' },
  { id: 'en-rice', word: 'rice', meaning: 'nasi', category: 'Food', difficulty: 'easy' },
  { id: 'en-milk', word: 'milk', meaning: 'susu', category: 'Food', difficulty: 'easy' },
  { id: 'en-book', word: 'book', meaning: 'buku', category: 'School', difficulty: 'easy' },
  { id: 'en-door', word: 'door', meaning: 'pintu', category: 'Home', difficulty: 'easy' },
  { id: 'en-hand', word: 'hand', meaning: 'tangan', category: 'Body', difficulty: 'easy' },
  { id: 'en-eye', word: 'eye', meaning: 'mata', category: 'Body', difficulty: 'easy' },
  { id: 'en-foot', word: 'foot', meaning: 'kaki', category: 'Body', difficulty: 'easy' },
  { id: 'en-red', word: 'red', meaning: 'merah', category: 'Colors', difficulty: 'easy' },
  { id: 'en-blue', word: 'blue', meaning: 'biru', category: 'Colors', difficulty: 'easy' },
  { id: 'en-big', word: 'big', meaning: 'besar', category: 'Adjectives', difficulty: 'easy' },
  { id: 'en-new', word: 'new', meaning: 'baru', category: 'Adjectives', difficulty: 'easy' },
  { id: 'en-good', word: 'good', meaning: 'baik', category: 'Adjectives', difficulty: 'easy' },
  { id: 'en-happy', word: 'happy', meaning: 'senang', category: 'Feelings', difficulty: 'easy' },
  { id: 'en-open', word: 'open', meaning: 'buka', category: 'Verbs', difficulty: 'easy' },
  { id: 'en-read', word: 'read', meaning: 'baca', category: 'Verbs', difficulty: 'easy' },
  { id: 'en-eat', word: 'eat', meaning: 'makan', category: 'Verbs', difficulty: 'easy' },
  { id: 'en-run', word: 'run', meaning: 'lari', category: 'Verbs', difficulty: 'easy' },
  { id: 'en-sit', word: 'sit', meaning: 'duduk', category: 'Verbs', difficulty: 'easy' },
  { id: 'en-sun', word: 'sun', meaning: 'matahari', category: 'Nature', difficulty: 'easy' },
];

const NORMAL: readonly VocabularyEntry[] = [
  { id: 'en-garden', word: 'garden', meaning: 'taman', category: 'Nature', difficulty: 'normal' },
  { id: 'en-market', word: 'market', meaning: 'pasar', category: 'Places', difficulty: 'normal' },
  { id: 'en-school', word: 'school', meaning: 'sekolah', category: 'School', difficulty: 'normal' },
  { id: 'en-friend', word: 'friend', meaning: 'teman', category: 'People', difficulty: 'normal' },
  { id: 'en-family', word: 'family', meaning: 'keluarga', category: 'People', difficulty: 'normal' },
  { id: 'en-teacher', word: 'teacher', meaning: 'guru', category: 'People', difficulty: 'normal' },
  { id: 'en-student', word: 'student', meaning: 'siswa', category: 'School', difficulty: 'normal' },
  { id: 'en-kitchen', word: 'kitchen', meaning: 'dapur', category: 'Home', difficulty: 'normal' },
  { id: 'en-window', word: 'window', meaning: 'jendela', category: 'Home', difficulty: 'normal' },
  { id: 'en-bridge', word: 'bridge', meaning: 'jembatan', category: 'Places', difficulty: 'normal' },
  { id: 'en-island', word: 'island', meaning: 'pulau', category: 'Nature', difficulty: 'normal' },
  { id: 'en-forest', word: 'forest', meaning: 'hutan', category: 'Nature', difficulty: 'normal' },
  { id: 'en-flower', word: 'flower', meaning: 'bunga', category: 'Nature', difficulty: 'normal' },
  { id: 'en-animal', word: 'animal', meaning: 'hewan', category: 'Animals', difficulty: 'normal' },
  { id: 'en-banana', word: 'banana', meaning: 'pisang', category: 'Food', difficulty: 'normal' },
  { id: 'en-orange', word: 'orange', meaning: 'jeruk', category: 'Food', difficulty: 'normal' },
  { id: 'en-potato', word: 'potato', meaning: 'kentang', category: 'Food', difficulty: 'normal' },
  { id: 'en-valley', word: 'valley', meaning: 'lembah', category: 'Nature', difficulty: 'normal' },
  { id: 'en-weather', word: 'weather', meaning: 'cuaca', category: 'Nature', difficulty: 'normal' },
  { id: 'en-holiday', word: 'holiday', meaning: 'liburan', category: 'Travel', difficulty: 'normal' },
  { id: 'en-morning', word: 'morning', meaning: 'pagi', category: 'Time', difficulty: 'normal' },
  { id: 'en-picture', word: 'picture', meaning: 'gambar', category: 'School', difficulty: 'normal' },
  { id: 'en-pencil', word: 'pencil', meaning: 'pensil', category: 'School', difficulty: 'normal' },
  { id: 'en-bottle', word: 'bottle', meaning: 'botol', category: 'Home', difficulty: 'normal' },
];

const HARD: readonly VocabularyEntry[] = [
  { id: 'en-elephant', word: 'elephant', meaning: 'gajah', category: 'Animals', difficulty: 'hard' },
  { id: 'en-mountain', word: 'mountain', meaning: 'gunung', category: 'Nature', difficulty: 'hard' },
  { id: 'en-computer', word: 'computer', meaning: 'komputer', category: 'Technology', difficulty: 'hard' },
  { id: 'en-language', word: 'language', meaning: 'bahasa', category: 'Language', difficulty: 'hard' },
  { id: 'en-dictionary', word: 'dictionary', meaning: 'kamus', category: 'School', difficulty: 'hard' },
  { id: 'en-bookstore', word: 'bookstore', meaning: 'toko buku', category: 'Places', difficulty: 'hard' },
  { id: 'en-university', word: 'university', meaning: 'universitas', category: 'School', difficulty: 'hard' },
  { id: 'en-restaurant', word: 'restaurant', meaning: 'restoran', category: 'Places', difficulty: 'hard' },
  { id: 'en-beautiful', word: 'beautiful', meaning: 'indah', category: 'Adjectives', difficulty: 'hard' },
  { id: 'en-important', word: 'important', meaning: 'penting', category: 'Adjectives', difficulty: 'hard' },
  { id: 'en-knowledge', word: 'knowledge', meaning: 'pengetahuan', category: 'Education', difficulty: 'hard' },
  { id: 'en-education', word: 'education', meaning: 'pendidikan', category: 'Education', difficulty: 'hard' },
  { id: 'en-experience', word: 'experience', meaning: 'pengalaman', category: 'Life', difficulty: 'hard' },
  { id: 'en-government', word: 'government', meaning: 'pemerintah', category: 'Society', difficulty: 'hard' },
  { id: 'en-environment', word: 'environment', meaning: 'lingkungan', category: 'Nature', difficulty: 'hard' },
  { id: 'en-technology', word: 'technology', meaning: 'teknologi', category: 'Technology', difficulty: 'hard' },
  { id: 'en-information', word: 'information', meaning: 'informasi', category: 'Technology', difficulty: 'hard' },
  { id: 'en-communication', word: 'communication', meaning: 'komunikasi', category: 'Language', difficulty: 'hard' },
  { id: 'en-responsible', word: 'responsible', meaning: 'bertanggung jawab', category: 'Character', difficulty: 'hard' },
  { id: 'en-comfortable', word: 'comfortable', meaning: 'nyaman', category: 'Adjectives', difficulty: 'hard' },
  { id: 'en-dangerous', word: 'dangerous', meaning: 'berbahaya', category: 'Adjectives', difficulty: 'hard' },
  { id: 'en-delicious', word: 'delicious', meaning: 'lezat', category: 'Food', difficulty: 'hard' },
  { id: 'en-expensive', word: 'expensive', meaning: 'mahal', category: 'Shopping', difficulty: 'hard' },
  { id: 'en-understand', word: 'understand', meaning: 'memahami', category: 'Verbs', difficulty: 'hard' },
];

export const VOCABULARY: readonly VocabularyEntry[] = [...EASY, ...NORMAL, ...HARD];

const VOCABULARY_BY_DIFFICULTY: Record<DifficultyId, readonly VocabularyEntry[]> = {
  easy: EASY,
  normal: NORMAL,
  hard: HARD,
};

export function getVocabularyByDifficulty(difficulty: DifficultyId): readonly VocabularyEntry[] {
  return VOCABULARY_BY_DIFFICULTY[difficulty];
}
