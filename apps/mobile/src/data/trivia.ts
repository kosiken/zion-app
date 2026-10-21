// Bible trivia question bank. Each: { q, options[4], answer (index), ref }
// Grouped loosely by difficulty; the game samples across them.
import type { TriviaQuestion, TriviaSet } from "../types";

// Built-in set used when Firestore is unavailable or has no published sets.
export const BUNDLED_SET_ID = "bundled";
export const bundledSet: TriviaSet = { id: BUNDLED_SET_ID, title: "Quick play", order: 0, retryable: true };

export const trivia: TriviaQuestion[] = [
  { q: "Who built the ark?", options: ["Moses", "Noah", "Abraham", "David"], answer: 1, ref: "Genesis 6" },
  { q: "How many days and nights did it rain during the flood?", options: ["7", "12", "40", "100"], answer: 2, ref: "Genesis 7:12" },
  { q: "Who was thrown into the lions' den?", options: ["Daniel", "Elijah", "Jonah", "Paul"], answer: 0, ref: "Daniel 6" },
  { q: "What did God create on the first day?", options: ["Animals", "Light", "Man", "The sea"], answer: 1, ref: "Genesis 1:3" },
  { q: "Who led the Israelites out of Egypt?", options: ["Joshua", "Aaron", "Moses", "Caleb"], answer: 2, ref: "Exodus" },
  { q: "How many disciples did Jesus choose?", options: ["7", "10", "12", "14"], answer: 2, ref: "Matthew 10" },
  { q: "In which town was Jesus born?", options: ["Nazareth", "Jerusalem", "Bethlehem", "Capernaum"], answer: 2, ref: "Luke 2" },
  { q: "Who baptised Jesus?", options: ["Peter", "John the Baptist", "James", "Andrew"], answer: 1, ref: "Matthew 3" },
  { q: "What is the first book of the Bible?", options: ["Exodus", "Genesis", "Psalms", "John"], answer: 1, ref: "Genesis" },
  { q: "What is the last book of the Bible?", options: ["Jude", "Malachi", "Revelation", "Acts"], answer: 2, ref: "Revelation" },
  { q: "Who denied Jesus three times?", options: ["Judas", "Peter", "Thomas", "John"], answer: 1, ref: "Luke 22" },
  { q: "What did Jesus turn water into?", options: ["Oil", "Bread", "Wine", "Honey"], answer: 2, ref: "John 2" },
  { q: "Who was swallowed by a great fish?", options: ["Jonah", "Job", "Joel", "Joseph"], answer: 0, ref: "Jonah 1" },
  { q: "How many books are in the New Testament?", options: ["27", "39", "66", "12"], answer: 0, ref: "—" },
  { q: "Who was the strongest man in the Bible?", options: ["Goliath", "Samson", "Saul", "Gideon"], answer: 1, ref: "Judges 16" },
  { q: "Who wrote most of the Psalms?", options: ["Solomon", "Moses", "David", "Asaph"], answer: 2, ref: "Psalms" },
  { q: "What was the name of the garden where Adam and Eve lived?", options: ["Gethsemane", "Eden", "Babylon", "Zion"], answer: 1, ref: "Genesis 2" },
  { q: "Who killed Goliath?", options: ["Saul", "Jonathan", "David", "Samuel"], answer: 2, ref: "1 Samuel 17" },
  { q: "How many people were saved on the ark?", options: ["4", "8", "12", "2"], answer: 1, ref: "1 Peter 3:20" },
  { q: "What did God provide for food in the wilderness?", options: ["Quail only", "Manna", "Fish", "Fruit"], answer: 1, ref: "Exodus 16" },
  { q: "Who was the mother of Jesus?", options: ["Martha", "Mary", "Elizabeth", "Ruth"], answer: 1, ref: "Luke 1" },
  { q: "On which day did God rest?", options: ["Sixth", "Seventh", "First", "Third"], answer: 1, ref: "Genesis 2:2" },
  { q: "Who was sold into slavery by his brothers?", options: ["Joseph", "Benjamin", "Judah", "Reuben"], answer: 0, ref: "Genesis 37" },
  { q: "What is the greatest commandment?", options: ["Do not steal", "Love God", "Honour parents", "Keep Sabbath"], answer: 1, ref: "Matthew 22:37" },
  { q: "Who parted the Red Sea?", options: ["Joshua", "Aaron", "Moses", "Miriam"], answer: 2, ref: "Exodus 14" },
  { q: "How many times did Naaman dip in the Jordan?", options: ["3", "5", "7", "10"], answer: 2, ref: "2 Kings 5" },
  { q: "Who was the first king of Israel?", options: ["David", "Saul", "Solomon", "Samuel"], answer: 1, ref: "1 Samuel 10" },
  { q: "What fruit is associated with the fall of man?", options: ["Fig", "Grape", "The Bible doesn't name it", "Apple"], answer: 2, ref: "Genesis 3" },
  { q: "Who walked on water with Jesus (briefly)?", options: ["John", "Peter", "James", "Philip"], answer: 1, ref: "Matthew 14" },
  { q: "What did the Holy Spirit appear as at Pentecost?", options: ["A dove", "Tongues of fire", "A cloud", "Lightning"], answer: 1, ref: "Acts 2" },
  { q: "Who was blinded on the road to Damascus?", options: ["Peter", "Saul/Paul", "Stephen", "Barnabas"], answer: 1, ref: "Acts 9" },
  { q: "How many plagues struck Egypt?", options: ["7", "10", "12", "3"], answer: 1, ref: "Exodus 7-12" },
  { q: "What is the shortest verse in the Bible?", options: ["\"Jesus wept.\"", "\"Pray always.\"", "\"God is love.\"", "\"Rejoice!\""], answer: 0, ref: "John 11:35" },
  { q: "Who interpreted Pharaoh's dreams?", options: ["Daniel", "Joseph", "Moses", "Aaron"], answer: 1, ref: "Genesis 41" },
  { q: "Which disciple doubted Jesus' resurrection?", options: ["Thomas", "Philip", "Andrew", "Matthew"], answer: 0, ref: "John 20" },
  { q: "What did David use to defeat Goliath?", options: ["A sword", "A sling and stone", "A spear", "A bow"], answer: 1, ref: "1 Samuel 17" },
  { q: "Who was the wisest king?", options: ["David", "Solomon", "Hezekiah", "Josiah"], answer: 1, ref: "1 Kings 3" },
  { q: "How many loaves fed the 5,000?", options: ["2", "5", "7", "12"], answer: 1, ref: "Matthew 14" },
  { q: "Who betrayed Jesus for silver?", options: ["Peter", "Judas Iscariot", "Thomas", "John"], answer: 1, ref: "Matthew 26" },
];
