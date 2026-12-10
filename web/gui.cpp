#include "../battleship.h"

#include <cstdlib>
#include <sstream>
#include <string>

// A small bridge lets the webpage use the same Board class as the terminal game.
namespace {
Board* boards[2] = {nullptr, nullptr};
bool twoPlayers = false;
int player = 0;
int winner = -1;
std::string message;
std::string snapshot;

void clearBoards() {
    for (Board*& board : boards) {
        delete board;
        board = nullptr;
    }
}
}

extern "C" {
int game_start(unsigned seed, int versus) {
    clearBoards();
    player = 0;
    winner = -1;
    twoPlayers = versus != 0;
    message.clear();
    std::srand(seed);
    try {
        boards[0] = new Board;
        if (twoPlayers) boards[1] = new Board;
        return 1;
    } catch (...) {
        clearBoards();
        return 0;
    }
}

int game_fire(int row, int column) {
    if (!boards[player] || winner != -1) return 0;
    if (!boards[player]->fire(row, column, message)) return 0;
    if (boards[player]->sunk == SHIP_COUNT) winner = player;
    else if (twoPlayers) player = 1 - player;
    return 1;
}

const char* game_state() {
    // Only previous shots are sent to the UI. Unhit ship locations stay hidden.
    std::ostringstream output;
    output << "{\"player\":" << player << ",\"winner\":" << winner
           << ",\"twoPlayers\":" << (twoPlayers ? "true" : "false")
           << ",\"message\":\"" << message << "\",\"boards\":[";
    for (int index = 0; index < (twoPlayers ? 2 : 1); ++index) {
        if (index) output << ',';
        const Board* board = boards[index];
        if (!board) { output << "null"; continue; }
        output << "{\"shots\":" << board->shotsFired << ",\"hits\":" << board->hits
               << ",\"sunk\":" << board->sunk << ",\"cells\":\"";
        for (int row = 0; row < BOARD_SIZE; ++row) {
            for (int column = 0; column < BOARD_SIZE; ++column) output << board->shotAt(row, column);
        }
        output << "\"}";
    }
    output << "]}";
    snapshot = output.str();
    return snapshot.c_str();
}

void game_destroy() { clearBoards(); }
}
