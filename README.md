# Bible Adventure

Walk through the story of the Bible, from the first garden to the city where every tear is wiped away. It is a 3D story game for the whole family that plays in the browser on an iPad, iPhone, or computer. There is nothing to install, no ads, and no tracking.

## The 22 chapters

| Old Testament | You are | New Testament | You are |
|---|---|---|---|
| 1. In the beginning | Adam | 15. Jesus is born | Mary and Joseph |
| 2. Noah and the great flood | Noah | 16. Two women who met Jesus | The woman at the well, and the woman who touched His cloak |
| 3. Abraham trusts God | Abraham | 17. Stories Jesus told | The good Samaritan, the shepherd, the lost son |
| 4. Joseph the dreamer | Joseph | 18. Martha, Mary and Lazarus | Martha and Mary |
| 5. Let My people go | Moses | 19. Peter follows Jesus | Peter |
| 6. The mountain of God | Moses | 20. He has risen! | Mary Magdalene and Thomas |
| 7. The walls of Jericho | Joshua | 21. Good news for the world | Peter and Paul |
| 8. Ruth, a faithful friend | Ruth | 22. All things new | John |
| 9. Hannah and her little boy | Hannah and Samuel | | |
| 10. David and Goliath | David | | |
| 11. Elijah and the fire from heaven | Elijah | | |
| 12. Jonah and the great fish | Jonah | | |
| 13. Daniel and the lions | Daniel | | |
| 14. Queen Esther is brave | Esther | | |

Every chapter has questions along the way, three hidden scrolls (look for a blue light), and a puzzle at the end. The **Puzzle room** has crosswords, trivia, riddles, word searches, "put in order", "finish the verse", matching pairs and picture puzzles.

## Grow in faith

- **Today:** a verse for each day, something to think about, and room for your own thoughts.
- **The heart of the faith:** what Christians believe, in 13 short steps, each with verses and a chapter to play.
- **Read the Bible:** 120 passages from the Berean Standard Bible, with the full stories behind every chapter. You can listen to them, and tap a verse to keep it.
- **What does it mean?** Words such as grace, covenant and gospel, in plain English.
- **Prayer:** how to pray, the Lord's Prayer line by line, Psalms to pray, and a private prayer list.
- **How do you feel?** Verses for days when you are worried, sad, thankful, tired and more.
- **Learn by heart:** 28 verses, with more and more words hidden.
- **My notes:** everything you have written, in one place, with a button to copy it.

After every chapter you see how it fits the Bible's big story, with a question to think about. Notes and prayers are kept only in the browser on that device. They are never sent anywhere, and "Start over" does not delete them. Under Settings → **Move to another device** you can copy a code with everything in it and add it on another iPad, iPhone or computer.

## How to play

| | iPad and iPhone | Keyboard | Game controller |
|---|---|---|---|
| Walk | Left thumb circle | W A S D or arrow keys | Left stick |
| Look around | Drag on the right side | Drag with the mouse | Right stick |
| Do something | The big button | Space, E or Enter | A |
| Take a break | The house button | P or Esc | Start |

The yellow arrow shows where to go next.

**Put it on the Home Screen:** open the game in Safari, tap **Share**, then **Add to Home Screen**. It then opens full screen, and after the first visit it also works without internet.

**If it feels slow:** the game lowers the picture detail by itself on older devices. You can also choose **Low** under Settings → Picture quality.

## For grown-ups: how the game treats the Bible

- Words shown as Scripture, or spoken by a person in the story, are quoted from the **Berean Standard Bible** with the reference beside them. The BSB text is in the public domain (berean.bible).
- Everything else is the storyteller speaking, in simple words, with the passage it comes from.
- God the Father is never pictured, only light. Nobody plays as Jesus, and Jesus only says words from the Bible text.
- Some details the Bible does not describe, such as clothes, faces, colors and the look of buildings, are the artist's imagination. Small jobs in the game, such as gathering straw, are there to help you walk through the story.
- The short explanations in "Grow in faith" were written for this game and stay close to the verses beside them. They do not replace the Bible, a pastor or a church.
- Hard moments are told gently. The death of Jesus is told truthfully and without blood.
- Please read the real passages together. Every page tells you where to find them.

## For developers

Plain HTML, CSS and JavaScript modules with a bundled copy of three.js. There is no build step: serve the folder and open it.

```
python3 -m http.server 8000
```

- `js/story/` has one file per chapter. `js/data/` has the verses, riddles, pairs, daily verses and the "Grow in faith" texts.
- `node tools/make-verses.cjs <bsb.txt>` rebuilds `js/data/verses.js` from the BSB text.
- `node tools/make-passages.cjs <bsb.txt>` rebuilds `js/data/bible.js`, the passages listed in `js/data/reading.js`.
- `node tools/check-speech.mjs` checks that every spoken line is word for word in the BSB.
- `node tools/make-sw.cjs` rebuilds the list of files kept for offline play. Run it after every change, right before you commit.

To put it online with GitHub Pages: Settings → Pages → Deploy from a branch, and pick the branch and the `/ (root)` folder.
