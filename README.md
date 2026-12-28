# Bible Adventure

Walk through the story of the Bible, from the first garden to the city where every tear is wiped away. It is a 3D story game for kids that plays in the browser on an iPad, iPhone, or computer. There is nothing to install, no ads, and no tracking.

## The 18 chapters

| Old Testament | You are | New Testament | You are |
|---|---|---|---|
| 1. In the beginning | Adam | 14. Jesus is born | Mary and Joseph |
| 2. Noah and the great flood | Noah | 15. Peter follows Jesus | Peter |
| 3. Abraham trusts God | Abraham | 16. He has risen! | Mary Magdalene and Thomas |
| 4. Joseph the dreamer | Joseph | 17. Good news for the world | Peter and Paul |
| 5. Let My people go | Moses | 18. All things new | John |
| 6. The mountain of God | Moses | | |
| 7. The walls of Jericho | Joshua | | |
| 8. Ruth, a faithful friend | Ruth | | |
| 9. David and Goliath | David | | |
| 10. Elijah and the fire from heaven | Elijah | | |
| 11. Jonah and the great fish | Jonah | | |
| 12. Daniel and the lions | Daniel | | |
| 13. Queen Esther is brave | Esther | | |

Every chapter has questions along the way, three hidden scrolls (look for a blue light), and a puzzle at the end. The **Puzzle room** has crosswords, trivia, riddles, word searches, "put in order", "finish the verse", matching pairs and picture puzzles.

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
- Hard moments are told gently. The death of Jesus is told truthfully and without blood.
- Please read the real passages together. Every page tells you where to find them.

## For developers

Plain HTML, CSS and JavaScript modules with a bundled copy of three.js. There is no build step: serve the folder and open it.

```
python3 -m http.server 8000
```

- `js/story/` has one file per chapter. `js/data/` has the verses, riddles, pairs and daily verses.
- `node tools/make-verses.cjs <bsb.txt>` rebuilds `js/data/verses.js` from the BSB text.
- `node tools/check-speech.mjs` checks that every spoken line is word for word in the BSB.
- `node tools/make-sw.cjs` rebuilds the list of files kept for offline play. Run it after every change, right before you commit.

To put it online with GitHub Pages: Settings → Pages → Deploy from a branch, and pick the branch and the `/ (root)` folder.
