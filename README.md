# Code Compile Play

Building an interactive story usually means learning Python or JavaScript and dealing with strict syntax. That is a high barrier for writers, designers, and beginners.

The goal is to make this approachable, so someone can write and run a game from simple instructions.

## How it works

- **Code.** Write the story with keywords such as `scene`, `choice`, and `give`.
- **Compile.** That script is converted into JSON.
- **Play.** The web player loads the JSON and runs the game.

## Compile

Run these from the project folder, the one that contains `plcyo/` and `samples/`.

```bash
python3 -m plcyo check samples/the-stair.plcyo
python3 -m plcyo build samples/the-stair.plcyo -o the-stair.json