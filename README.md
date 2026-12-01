# Code Compile Play

A class project for writing a short choice-based story in a small language, then playing it in the browser.

The story source is a `.plcyo` file. `plcyo` checks it and writes JSON. The page in `player/` loads that JSON.

## Compile

Run these from the project folder, the one that contains `plcyo/` and `samples/`.

This is how to check and build your written stories, as well as running your local server.
```bash
python3 -m plcyo check samples/the-stair.plcyo
python3 -m plcyo build samples/the-stair.plcyo -o the-stair.json

python3 -m http.server 8000