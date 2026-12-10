CXX = c++
CXXFLAGS = -std=c++17 -Wall -Wextra -Wpedantic -O2
EMXX = em++

.PHONY: all run test web gui clean

all: battleship

battleship: main.cpp battleship.cpp battleship.h
	$(CXX) $(CXXFLAGS) main.cpp battleship.cpp -o $@

run: battleship
	./battleship

battleship_tests: tests.cpp battleship.cpp battleship.h
	$(CXX) $(CXXFLAGS) tests.cpp battleship.cpp -o $@

test: battleship_tests
	./battleship_tests

web: main.cpp battleship.cpp battleship.h web/input.cpp web/index.html web/terminal.mjs
	mkdir -p web/dist
	$(EMXX) -std=c++17 -Wall -Wextra -Wpedantic -O2 -fexceptions main.cpp battleship.cpp web/input.cpp -sASYNCIFY -sMODULARIZE -sEXPORT_ES6 -sFORCE_FILESYSTEM -sEXPORTED_RUNTIME_METHODS=FS,stringToNewUTF8,ccall -sEXIT_RUNTIME=1 -sALLOW_MEMORY_GROWTH -o web/dist/battleship.mjs
	cp web/index.html web/terminal.mjs web/dist/

# The graphical website uses Board directly; the terminal build stays separate.
gui: battleship.cpp battleship.h web/gui.cpp web/game.html web/game.css web/game.mjs web/favicon.svg
	mkdir -p web/dist
	$(EMXX) -std=c++17 -Wall -Wextra -Wpedantic -O2 -fexceptions battleship.cpp web/gui.cpp --no-entry -sMODULARIZE -sEXPORT_ES6 -sENVIRONMENT=web,node -sEXPORTED_FUNCTIONS=_game_start,_game_fire,_game_state,_game_destroy -sEXPORTED_RUNTIME_METHODS=ccall -sALLOW_MEMORY_GROWTH -o web/dist/engine.mjs
	cp web/game.html web/dist/index.html
	cp web/game.css web/game.mjs web/favicon.svg web/dist/

clean:
	rm -f battleship battleship_tests
