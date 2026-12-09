# Notes

## Feature 1: Pokémon cards

**Prompt:** "Start the first feature: Pokémon cards."

**Plan (plan mode).** I proposed Vite + React + TypeScript + Tailwind v4, a card grid fed by the PokeAPI list endpoint (`/pokemon?limit=24&offset=N`), and artwork URLs built from the Pokémon id, so there are no extra requests per card. I asked the user four questions and they chose: the recommended stack, Ukrainian UI text, a "Load more" button (24 per page), and Vitest.

**Corrections during planning.**
- The user said NOTES.md is the file for these notes (they wrote "nodes.md"). It records how we worked, not the code changes.
- The user noticed ESLint was missing from the plan. I added it.

**What was built.** `src/api/pokemon.ts` (`fetchPokemonPage`), `PokemonCard`, `PokemonGrid`, `App` with loading and error states and a retry button, plus 4 Vitest tests.

**Surprises while implementing.**
- My assumption that the Vite template includes ESLint was wrong. It now ships oxlint. I replaced oxlint with ESLint, as the user asked.
- `typescript-eslint` does not support TypeScript 7 (it needs <6.1). I pinned TypeScript to 6.0.3 instead of forcing the install.
- The Vite template was generated in a scratchpad and copied in, to avoid overwriting `.git`, `LICENSE` and `README.md`.

**Checks.** `npm run lint`, `tsc -b`, `npm run build` and `npm test` (4 tests) all pass.

### Code review

None. In this session I did not run `/code-review` for this feature, so there are no findings and no decisions about them.

### After review

None. There was no review, so there were no requests to fix or explain anything.

### Browser check

The Chrome tools only appeared after the user restarted with `claude --chrome` and ran `/chrome`. Before that I checked the dev server only with `curl` (page 200, artwork URL 200).

- Opened the page (dev server) and counted elements with JavaScript: 24 cards, 24 of 24 images loaded, first names Bulbasaur, Ivysaur, Venusaur; the screenshot showed the grid with numbers and names.
- Read the console: no errors.
- Clicked "Завантажити ще" (through JavaScript): 48 cards, 48 unique names, the last one is Venonat.
- Replaced `fetch` with a rejected promise and clicked "Завантажити ще": the alert "Не вдалося завантажити покемонів." with a retry button appeared, the 48 cards stayed.
- Restored `fetch` and clicked "Спробувати ще раз": 72 cards, 72 unique names, the alert disappeared.
- Read the console again: no errors.
- Resized the window to 400x800 and took a screenshot: the layout still had 6 columns. The resize did not change the viewport, so I could not check the responsive layout.
- Not checked in the browser: a real network failure (only simulated with `fetch`) and the responsive layout. The user replied "Активність перевірив"; this is not a clear confirmation of the layout, so I do not count it as one.

**Open points.** Types are not shown on cards because the list endpoint does not return them. They can be added in the details feature.

## Feature 2: Пошук покемонів за ім'ям

### Code review

Перше `/code-review` (5 знахідок, усі nit). Перед ним з'ясувалось, що `src/App.tsx` у stage відрізняється від моєї версії (`failedTerm`, `latestTerm`, 17 тестів замість 14). Цих змін я не робив. Рев'ю йшло по цій версії.
1. Результати пошуку без ліміту (`App.tsx`): запит `a` дає сотні карток. Рішення: не змінювати, це наслідок вашого вибору «усі збіги одразу».
2. Слаги з дефісом не збігаються із запитом із пробілом або крапкою (`mr mime`, `Nidoran♀`). Рішення: виправити, за моєю рекомендацією.
3. «Шукаємо…» і «Нічого не знайдено» без live region. Рішення: виправити (`role="status"`).
4. Скидання `failedTerm` у cleanup ефекту (`App.tsx:76`). Рішення: виправити, скидання перенесено в рендер.
5. Старий банер помилки каталогу може з'явитись після очищення пошуку, рев'ю радило лише тест. Рішення: код не змінювати; після прохання додано тест `brings back the catalog error and its retry after a search is cleared`, він пройшов одразу (поведінка правильна: банер і кнопка повтору повертаються після очищення пошуку).

Друге `/code-review` (5 знахідок, усі nit; помилок у логіці пошуку не знайдено).
1. Запити без роздільників (`mrmime`, `hooh`, `porygonz`) нічого не знаходять. Рішення: виправити (порівняння без пробілів, префіксне).
2. Один символ `♀` або `♂` збігається майже з усіма іменами. Рішення: виправити (символ перетворюється лише після імені).
3. Сотні карток для короткого запиту, точний збіг губиться. Рішення: не змінювати, це ваш вибір «усі збіги одразу».
4. `NOTES.md` для Feature 2 українською, а `CLAUDE.md` вимагає англійські проєктні документи. Рішення: не змінювати, бо ваш промпт на запис у `NOTES.md` прямо вимагав українську.
5. Результати лишаються на екрані 300 мс після очищення поля. Рішення: не змінювати.

Рішення щодо знахідок другого рев'ю ви дали відповіддю «Ок, фіксимо» на мою рекомендацію виправити 1 і 2 та не чіпати 3, 4 і 5.

### After review

- Просили виправити те, що я запропонував після першого рев'ю (знахідки 2, 3 і 4), і запустити `/code-review` ще раз.
- Просили виправити знахідки 1 і 2 другого рев'ю і зробити для них тести («Ок, фіксимо, робимо тести»).
- Просили перевірити виправлення в Chrome і оновити `NOTES.md`.
- Просили додати тест на знахідку 5 першого рев'ю і оновити відповідний рядок у `NOTES.md`.
- Пояснень ви не просили.

### Browser check

Перша перевірка (Claude in Chrome, dev-сервер):
- Відкрив сторінку, прочитав консоль: помилок немає.
- Клікнув у поле пошуку, ввів `char`: з'явилось 7 карток (Charmander, Charmeleon, Charizard, Chimchar, Charjabug, Charcadet, Pecharunt).
- Виділив текст у полі, ввів `zzz`: з'явилось повідомлення «Нічого не знайдено за запитом «zzz»», карток немає.
- Виділив текст у полі й натиснув Backspace: повернулися 24 картки і кнопка «Завантажити ще», поле порожнє.
- Прочитав мережу з фільтром `pokeapi`: запитів не показало, бо трекер почав працювати вже після першого пошуку. Тому кількість запитів на цьому проході я не підтвердив.
- Прочитав консоль: помилок і винятків немає.

Друга перевірка (після ваших команд `/chrome`):
- Відкрив сторінку заново, очистив трекер мережі й консоль: у консолі було лише попередження розширення Chrome, не застосунку.
- Клікнув у поле, ввів `pika`: показано одну картку, Pikachu.
- Виділив текст у полі, ввів `char`: показано ті самі 7 карток, що й раніше.
- Прочитав мережу з фільтром `pokeapi.co`: один запит `https://pokeapi.co/api/v2/pokemon?limit=100000&offset=0`, статус 200, повторного запиту не було.
- Прочитав консоль: помилок і винятків немає.

Не перевірено в браузері: адаптивність (зміна розміру вікна не змінює viewport) і помилку завантаження списку (її перевіряє лише автоматичний тест).

Третя перевірка (після виправлень за рев'ю; dev-сервер уже працював на порту 5174, я його не запускав):
- Відкрив сторінку заново, очистив трекер мережі й консоль: у консолі лише попередження розширення Chrome.
- Клікнув у поле, ввів `mrmime`: показано одну картку, «Mr-mime».
- Виділив текст, ввів `Mr. Mime`: та сама одна картка.
- Виділив текст, ввів `♀`: карток немає, повідомлення «Нічого не знайдено за запитом «♀»» (елемент з `role="status"`).
- Виділив текст, ввів `Nidoran♀`: одна картка, «Nidoran-f».
- Виділив текст і натиснув Backspace: повернулися 24 картки, кнопка «Завантажити ще», поле порожнє.
- Прочитав мережу з фільтром `pokeapi.co`: один запит `?limit=100000&offset=0`, статус 200.
- Прочитав консоль: помилок і винятків немає.
- Побачив, що імена на картках показують слаг (`Mr-mime`, `Nidoran-f`). Це поведінка `PokemonCard` з фічі 1, я її не змінював.
