#include "battleship.h"

#include <algorithm>
#include <cassert>
#include <cstdlib>
#include <iostream>
#include <set>
#include <sstream>

int main() {
    int row, column;
    for (const std::string input : {"B2", "2B", " b 2 ", " 2 b "}) {
        assert(parseCoordinate(input, row, column));
        assert(row == 1 && column == 1);
    }
    assert(parseCoordinate("10j", row, column) && row == 9 && column == 9);
    assert(parseCoordinate("A1", row, column) && row == 0 && column == 0);
    for (const std::string input : {"", "A0", "K1", "A11", "A1x", "AA1", "1AA",
                                    "1A2", "0B", "11B", "1K", "99999999999999999999B",
                                    "A1 2", "A99999999999999999999", "A-1"}) {
        assert(!parseCoordinate(input, row, column));
    }
    std::set<std::string> layouts;
    for (unsigned seed = 0; seed < 100; ++seed) {
        std::srand(seed);
        Board board;
        std::string message;
        std::ostringstream hidden, revealed;
        board.print(hidden);
        board.print(revealed, true);
        const std::string layout = revealed.str();
        assert(hidden.str().find('S') == std::string::npos);
        assert(std::count(layout.begin(), layout.end(), 'S') == 24);
        layouts.insert(layout);
        assert(!board.fire(-1, 0, message));
        assert(!board.fire(0, -1, message));
        assert(!board.fire(10, 0, message));
        assert(!board.fire(0, 10, message));
        assert(board.shotsFired == 0 && board.hits == 0 && board.sunk == 0);
        std::set<std::string> sunkMessages;
        for (int r = 0; r < BOARD_SIZE; ++r) {
            for (int c = 0; c < BOARD_SIZE; ++c) {
                assert(board.fire(r, c, message));
                if (message.find("You sank") != std::string::npos) {
                    assert(sunkMessages.insert(message).second);
                }
                assert((board.sunk == 8) == (board.hits == 24));
                const int hits = board.hits, sunk = board.sunk, shots = board.shotsFired;
                assert(!board.fire(r, c, message));
                assert(board.hits == hits && board.sunk == sunk && board.shotsFired == shots);
            }
        }
        assert(board.shotsFired == 100 && board.hits == SHIP_SQUARES);
        assert(board.sunk == SHIP_COUNT && sunkMessages.size() == 8);
        std::ostringstream finished;
        board.print(finished, true);
        assert(finished.str().find('S') == std::string::npos);
    }
    assert(layouts.size() > 1);
    Board firstPlayer, secondPlayer;
    std::string message;
    for (int r = 0; r < BOARD_SIZE; ++r) {
        for (int c = 0; c < BOARD_SIZE; ++c) firstPlayer.fire(r, c, message);
    }
    assert(firstPlayer.sunk == 8);
    assert(secondPlayer.shotsFired == 0 && secondPlayer.hits == 0 && secondPlayer.sunk == 0);
    for (int c = 2; c <= 10; ++c) {
        assert(parseCoordinate(std::to_string(c) + "B", row, column));
        assert(secondPlayer.fire(row, column, message));
        assert(!secondPlayer.fire(1, c - 1, message));
    }
    std::cout << "All tests passed (100 randomized fleets).\n";
}
