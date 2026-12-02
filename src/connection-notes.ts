/** Textual observations checked against the linked WEBC passages. */
export const connectionNotes = [
  {
    id: "ebc5b5676affb2d87d38a09a", owner: "MIC/5", contexts: ["MAT/2", "MIC/5"],
    title: "The ruler from Bethlehem", category: "Scriptural citation",
    explanation: "When Herod asks where the Christ will be born, the chief priests and scribes cite Bethlehem. Micah names Bethlehem Ephrathah as the place from which a ruler of Israel will come. Matthew’s wording also includes shepherd language.",
    evidence: [["Matthew 2:4–6", "MAT02"], ["Micah 5:2–4", "MIC05"]],
  },
  {
    id: "7c0fba0bc21ddb94b5cc8723", owner: "HOS/11", contexts: ["MAT/2", "HOS/11"],
    title: "Out of Egypt", category: "Explicit fulfilment citation",
    explanation: "Hosea recalls God bringing Israel, his son, out of Egypt. In the account of Jesus’ stay in Egypt, Matthew quotes that line and explicitly describes it as fulfilled.",
    evidence: [["Matthew 2:13–15", "MAT02"], ["Hosea 11:1–4", "HOS11"]],
  },
  {
    id: "8917e40ebac4878537e36d1e", owner: "JER/31", contexts: ["MAT/2", "JER/31"],
    title: "Rachel weeps for her children", category: "Explicit fulfilment citation",
    explanation: "Matthew names Jeremiah as he quotes Rachel’s lament after Herod kills the children in Bethlehem. In Jeremiah, the lament is followed by a promise that the children will return.",
    evidence: [["Matthew 2:16–18", "MAT02"], ["Jeremiah 31:15–17", "JER31"]],
  },
  {
    id: "b469d897c536725d2aaee3b7", owner: "NUM/21", contexts: ["NUM/21", "JHN/3"],
    title: "The serpent lifted up", category: "Explicit biblical comparison",
    explanation: "Numbers describes Moses lifting up the bronze serpent so that those who look at it live. John explicitly compares that event with the lifting up of the Son of Man, linking belief with eternal life.",
    evidence: [["Numbers 21:4–9", "NUM21"], ["John 3:14–15", "JHN03"]],
  },
];

export type ConnectionNote = typeof connectionNotes[number];
