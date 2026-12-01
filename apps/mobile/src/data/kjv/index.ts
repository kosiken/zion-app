// King James Version (public domain). One file per book, loaded on demand.
export type Testament = "OT" | "NT";
export interface BibleBook {
  id: number;
  name: string;
  chapters: number;
  testament: Testament;
}
/** A book's text: chapters[chapterIndex][verseIndex] = verse text. */
export type BookText = string[][];

export const KJV_BOOKS: BibleBook[] = [{"id": 1, "name": "Genesis", "chapters": 50, "testament": "OT"}, {"id": 2, "name": "Exodus", "chapters": 40, "testament": "OT"}, {"id": 3, "name": "Leviticus", "chapters": 27, "testament": "OT"}, {"id": 4, "name": "Numbers", "chapters": 36, "testament": "OT"}, {"id": 5, "name": "Deuteronomy", "chapters": 34, "testament": "OT"}, {"id": 6, "name": "Joshua", "chapters": 24, "testament": "OT"}, {"id": 7, "name": "Judges", "chapters": 21, "testament": "OT"}, {"id": 8, "name": "Ruth", "chapters": 4, "testament": "OT"}, {"id": 9, "name": "1 Samuel", "chapters": 31, "testament": "OT"}, {"id": 10, "name": "2 Samuel", "chapters": 24, "testament": "OT"}, {"id": 11, "name": "1 Kings", "chapters": 22, "testament": "OT"}, {"id": 12, "name": "2 Kings", "chapters": 25, "testament": "OT"}, {"id": 13, "name": "1 Chronicles", "chapters": 29, "testament": "OT"}, {"id": 14, "name": "2 Chronicles", "chapters": 36, "testament": "OT"}, {"id": 15, "name": "Ezra", "chapters": 10, "testament": "OT"}, {"id": 16, "name": "Nehemiah", "chapters": 13, "testament": "OT"}, {"id": 17, "name": "Esther", "chapters": 10, "testament": "OT"}, {"id": 18, "name": "Job", "chapters": 42, "testament": "OT"}, {"id": 19, "name": "Psalms", "chapters": 150, "testament": "OT"}, {"id": 20, "name": "Proverbs", "chapters": 31, "testament": "OT"}, {"id": 21, "name": "Ecclesiastes", "chapters": 12, "testament": "OT"}, {"id": 22, "name": "Song of Solomon", "chapters": 8, "testament": "OT"}, {"id": 23, "name": "Isaiah", "chapters": 66, "testament": "OT"}, {"id": 24, "name": "Jeremiah", "chapters": 52, "testament": "OT"}, {"id": 25, "name": "Lamentations", "chapters": 5, "testament": "OT"}, {"id": 26, "name": "Ezekiel", "chapters": 48, "testament": "OT"}, {"id": 27, "name": "Daniel", "chapters": 12, "testament": "OT"}, {"id": 28, "name": "Hosea", "chapters": 14, "testament": "OT"}, {"id": 29, "name": "Joel", "chapters": 3, "testament": "OT"}, {"id": 30, "name": "Amos", "chapters": 9, "testament": "OT"}, {"id": 31, "name": "Obadiah", "chapters": 1, "testament": "OT"}, {"id": 32, "name": "Jonah", "chapters": 4, "testament": "OT"}, {"id": 33, "name": "Micah", "chapters": 7, "testament": "OT"}, {"id": 34, "name": "Nahum", "chapters": 3, "testament": "OT"}, {"id": 35, "name": "Habakkuk", "chapters": 3, "testament": "OT"}, {"id": 36, "name": "Zephaniah", "chapters": 3, "testament": "OT"}, {"id": 37, "name": "Haggai", "chapters": 2, "testament": "OT"}, {"id": 38, "name": "Zechariah", "chapters": 14, "testament": "OT"}, {"id": 39, "name": "Malachi", "chapters": 4, "testament": "OT"}, {"id": 40, "name": "Matthew", "chapters": 28, "testament": "NT"}, {"id": 41, "name": "Mark", "chapters": 16, "testament": "NT"}, {"id": 42, "name": "Luke", "chapters": 24, "testament": "NT"}, {"id": 43, "name": "John", "chapters": 21, "testament": "NT"}, {"id": 44, "name": "Acts", "chapters": 28, "testament": "NT"}, {"id": 45, "name": "Romans", "chapters": 16, "testament": "NT"}, {"id": 46, "name": "1 Corinthians", "chapters": 16, "testament": "NT"}, {"id": 47, "name": "2 Corinthians", "chapters": 13, "testament": "NT"}, {"id": 48, "name": "Galatians", "chapters": 6, "testament": "NT"}, {"id": 49, "name": "Ephesians", "chapters": 6, "testament": "NT"}, {"id": 50, "name": "Philippians", "chapters": 4, "testament": "NT"}, {"id": 51, "name": "Colossians", "chapters": 4, "testament": "NT"}, {"id": 52, "name": "1 Thessalonians", "chapters": 5, "testament": "NT"}, {"id": 53, "name": "2 Thessalonians", "chapters": 3, "testament": "NT"}, {"id": 54, "name": "1 Timothy", "chapters": 6, "testament": "NT"}, {"id": 55, "name": "2 Timothy", "chapters": 4, "testament": "NT"}, {"id": 56, "name": "Titus", "chapters": 3, "testament": "NT"}, {"id": 57, "name": "Philemon", "chapters": 1, "testament": "NT"}, {"id": 58, "name": "Hebrews", "chapters": 13, "testament": "NT"}, {"id": 59, "name": "James", "chapters": 5, "testament": "NT"}, {"id": 60, "name": "1 Peter", "chapters": 5, "testament": "NT"}, {"id": 61, "name": "2 Peter", "chapters": 3, "testament": "NT"}, {"id": 62, "name": "1 John", "chapters": 5, "testament": "NT"}, {"id": 63, "name": "2 John", "chapters": 1, "testament": "NT"}, {"id": 64, "name": "3 John", "chapters": 1, "testament": "NT"}, {"id": 65, "name": "Jude", "chapters": 1, "testament": "NT"}, {"id": 66, "name": "Revelation", "chapters": 22, "testament": "NT"}];

const LOADERS: Record<number, () => BookText> = {
  1: () => require("./01.json"),
  2: () => require("./02.json"),
  3: () => require("./03.json"),
  4: () => require("./04.json"),
  5: () => require("./05.json"),
  6: () => require("./06.json"),
  7: () => require("./07.json"),
  8: () => require("./08.json"),
  9: () => require("./09.json"),
  10: () => require("./10.json"),
  11: () => require("./11.json"),
  12: () => require("./12.json"),
  13: () => require("./13.json"),
  14: () => require("./14.json"),
  15: () => require("./15.json"),
  16: () => require("./16.json"),
  17: () => require("./17.json"),
  18: () => require("./18.json"),
  19: () => require("./19.json"),
  20: () => require("./20.json"),
  21: () => require("./21.json"),
  22: () => require("./22.json"),
  23: () => require("./23.json"),
  24: () => require("./24.json"),
  25: () => require("./25.json"),
  26: () => require("./26.json"),
  27: () => require("./27.json"),
  28: () => require("./28.json"),
  29: () => require("./29.json"),
  30: () => require("./30.json"),
  31: () => require("./31.json"),
  32: () => require("./32.json"),
  33: () => require("./33.json"),
  34: () => require("./34.json"),
  35: () => require("./35.json"),
  36: () => require("./36.json"),
  37: () => require("./37.json"),
  38: () => require("./38.json"),
  39: () => require("./39.json"),
  40: () => require("./40.json"),
  41: () => require("./41.json"),
  42: () => require("./42.json"),
  43: () => require("./43.json"),
  44: () => require("./44.json"),
  45: () => require("./45.json"),
  46: () => require("./46.json"),
  47: () => require("./47.json"),
  48: () => require("./48.json"),
  49: () => require("./49.json"),
  50: () => require("./50.json"),
  51: () => require("./51.json"),
  52: () => require("./52.json"),
  53: () => require("./53.json"),
  54: () => require("./54.json"),
  55: () => require("./55.json"),
  56: () => require("./56.json"),
  57: () => require("./57.json"),
  58: () => require("./58.json"),
  59: () => require("./59.json"),
  60: () => require("./60.json"),
  61: () => require("./61.json"),
  62: () => require("./62.json"),
  63: () => require("./63.json"),
  64: () => require("./64.json"),
  65: () => require("./65.json"),
  66: () => require("./66.json"),
};

export function loadKjvBook(id: number): BookText | null {
  const f = LOADERS[id];
  return f ? f() : null;
}
