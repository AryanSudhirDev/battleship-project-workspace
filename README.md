# Terminal Battleship

A C++17 terminal game with a custom singly linked list. No external libraries.

## Build and play

With a C++17 compiler and Make installed:

```sh
make
./battleship
```

Or compile directly:

```sh
c++ -std=c++17 -Wall -Wextra -Wpedantic main.cpp battleship.cpp -o battleship
./battleship
```

Choose **1** to hunt a hidden fleet by yourself, or **2** for two people sharing
the terminal. In two-player mode, each player shoots at a separate hidden fleet.
Turns alternate after every valid new shot, including hits. Invalid or repeated
shots do not use a turn. The first player to sink the opposing fleet wins.
Each player sees their own target grid and shot, hit, and sunk-ship counts.
The last shot's result stays below the next grid, labeled with who fired it.
Solo mode counts your shots so you can try to beat your score on the next game.

Enter coordinates such as `A1`, `1A`, `b7`, or `10 J`. Either order works, with or
without a space. Rows are A through J and columns are 1 through 10.
Enter `Q` during a game to return to the menu, or at the menu
to quit. Closing standard input also exits cleanly.

The grid shows `.` for unknown squares, `o` for misses, and `X` for hits.
Ships stay hidden while playing. At the end of a two-player game, the remaining
fleet is revealed with `S` for its unhit squares.

Every game generates fresh horizontal or vertical positions for eight ships:
Carrier (5), Battleship (4), Cruiser (3), Submarine (3), Destroyer (2),
Frigate (3), Corvette (2), and Patrol Boat (2). Together they occupy 24 squares.
Ships may touch, but cannot overlap or extend outside the 10 by 10 board.
Positions can occasionally repeat by chance.

## How the linked list is used

`Board` owns a list of `Ship` nodes. Each node stores the ship's name, length,
starting square, direction, hit count, and a pointer to the next ship. Placement
and shot checks traverse this list. The sunk-ship counter determines when the
game is won. The destructor deletes every node.
Copying boards is disabled to prevent two boards from owning the same nodes.
A plain two-dimensional array records the shots for displaying the grid and
detecting duplicates. Each board stores its own shot, hit, and sunk-ship counts.
The list is implemented directly, without `std::list`.

Ship placement tries random starting squares and directions until a ship fits.
The game uses `rand()` seeded once at startup. A setup limit prevents the program
from getting stuck if it cannot finish placing a ship.

- `battleship.h`: game types and the board class.
- `battleship.cpp`: linked list, random placement, shooting, and board display.
- `main.cpp`: menu, input, and turns.
- `web/input.cpp`: browser-only input bridge, outside the terminal game loop.
- `tests.cpp`: coordinate validation and complete games across 100 random seeds.

Run `make test` for the automated checks. Run `make clean` to remove executables.

## Browser terminal

[Play online](https://battleship-terminal-aryan.bharathwajmahin.chatgpt.site).

The browser version runs this same C++ game compiled to WebAssembly. Its text,
grid, and turn rules match the native terminal. Games run on the visitor's device;
two-player mode shares one browser and does not connect separate computers.
There is no database or saved-game storage. Reloading or closing the page clears
the game. The page explains this before you start.

With the [Emscripten SDK](https://emscripten.org/docs/getting_started/downloads.html)
installed and its environment activated:

```sh
make web
node web/test.mjs
```

Publish `web/dist` as a static website, or serve it locally over HTTP. Open the
page, type into the visible terminal input, and press Enter or click Send.
Refresh to start over.
The browser files are in `web/`; the C++ files remain the source of the game logic.
