CXX = c++
CXXFLAGS = -std=c++17 -Wall -Wextra -Wpedantic -O2
EMXX = em++

.PHONY: all run test web clean

all: battleship

battleship: main.cpp battleship.cpp battleship.h
	$(CXX) $(CXXFLAGS) main.cpp battleship.cpp -o $@

run: battleship
	./battleship

battleship_tests: tests.cpp battleship.cpp battleship.h
	$(CXX) $(CXXFLAGS) tests.cpp battleship.cpp -o $@

test: battleship_tests
	./battleship_tests

web: main.cpp battleship.cpp battleship.h web/input.cpp web/index.html web/terminal.css web/terminal.mjs
	mkdir -p web/dist
	$(EMXX) -std=c++17 -Wall -Wextra -Wpedantic -O2 -fexceptions main.cpp battleship.cpp web/input.cpp -sASYNCIFY -sMODULARIZE -sEXPORT_ES6 -sFORCE_FILESYSTEM -sEXPORTED_RUNTIME_METHODS=FS,stringToNewUTF8,ccall -sEXIT_RUNTIME=1 -sALLOW_MEMORY_GROWTH -o web/dist/battleship.mjs
	cp web/index.html web/terminal.css web/terminal.mjs web/dist/

clean:
	rm -f battleship battleship_tests
