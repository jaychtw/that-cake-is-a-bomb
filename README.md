# That Cake is a Bomb! · 蛋糕有詐

Bella and four other hungry groundhogs have found three suspicious cakes. Eat every safe slice. One wrong bite ends the attempt.

**[Download the offline game](https://github.com/jaychtw/that-cake-is-a-bomb/raw/refs/heads/game/that-cake-is-a-bomb/That-Cake-is-a-Bomb.html)** and open the saved HTML in a WebGL-capable browser. The game also runs directly from `index.html` in a full copy of the project. No account, package install, server, or network access is needed to play.

[下載單檔遊戲](https://github.com/jaychtw/that-cake-is-a-bomb/raw/refs/heads/game/that-cake-is-a-bomb/That-Cake-is-a-Bomb.html)，用支援 WebGL 的瀏覽器開啟。按「繁」切換成繁體中文，按土撥鼠頭像可以換角色。

## At the table

- Click a slice to bring it to the front. Confirm the gold outline before choosing **Eat**. Drag to rotate. Select the tier name between the arrows to change tiers.
- Read **Baker’s Notes**. The map shows the whole cake unrolled, including the original toppings of eaten slices. The last and first columns touch. Each tier contains one bomb.
- Each group of three safe bites earns a star. Spend one on **X-ray** to uncover and lock the current tier’s bomb.
- **Flag** marks your own deduction. Once all three flags are placed, **Feast** eats the remaining unmarked slices in sequence. A wrong deduction can still cost the round.
- **Retry** keeps the same layout. **Shuffle** makes a new puzzle. The best score for each cake is the fewest X-rays used in a successful attempt.

## 玩法

每層各藏一顆炸彈。先讀烘焙師的筆記，點選蛋糕，確認金色外框後再按「吃掉」。拖曳可以轉動蛋糕，點箭頭中間的層名可以換層。配置圖的第一格和最後一格相鄰，打勾的格子仍保留原本的配料。

每吃三塊安全蛋糕就能得到一顆星星，花一顆星星可以透視一層。每層插好一面旗，就能一口氣吃完其他蛋糕。插錯旗仍有可能吃到炸彈。失敗後可用相同配置重試，也能在設定中重新排列。

| Action | Keyboard |
| --- | --- |
| Rotate · 旋轉 | ← / → |
| Change tier · 換層 | ↑ / ↓ |
| Eat · 吃掉 | E |
| Flag · 插旗 | F |
| X-ray · 透視 | X |
| Slice map · 配置圖 | M |
| Help · 說明 | ? |
| Close · 關閉 | Escape |

## Development

The three recipes have 6, 8, and 10 slices per tier. A seeded generator accepts only layouts with one solution. The logic test checks all possible triples against a separate implementation of the clues. The renderer uses indexed 3D meshes, a generated cake texture atlas, and articulated groundhogs. All art and dependencies are local.

- Run `node tests/puzzle.cjs` for the exhaustive placement checks across 4,500 seeds.
- Run `node bundle.cjs` to regenerate the offline HTML after a change.
- With Chrome and `playwright-core` installed, run `node tests/play.cjs` to exercise the source game and offline file. The browser check uses touch emulation and software WebGL.
- Progress, settings, and best scores use local storage where available. Private windows, different origins, and local file handling can affect persistence.

Three.js r160, Nunito, and the Noto Sans TC subset are distributed with their license texts under `vendor/`. The glyph subset can be refreshed with `python3 tools/font.py` using fonttools and brotli. The kitchen and English title are original generated artwork. All cake and groundhog geometry is created in code. Effects are synthesized locally using Web Audio.

Development reference: [jaychtw/development-standards](https://github.com/jaychtw/development-standards/tree/9de719466e968fb107dbbf317c667bd5e7a3f210) (UGDS 2.3.0 and AICP 3.2.0).
