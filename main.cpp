#include "battleship.h"

#include <cstdlib>
#include <ctime>
#include <exception>
#include <iostream>
#include <string>

#ifdef __EMSCRIPTEN__
bool readInput(std::string& input); // The website supplies this in web/input.cpp.
#else
bool readInput(std::string& input) {
    return static_cast<bool>(std::getline(std::cin, input));
}
#endif

bool isQuit(const std::string& input) {
    return input == "q" || input == "Q";
}

void play(bool twoPlayers) {
    Board boards[2]; // Each player has a separate target fleet and counters.
    int player = 0;
    std::string feedback;
    std::cout << "\n8 ships: Carrier (5), Battleship (4), Cruiser (3), Submarine (3),\n"
                 "Destroyer (2), Frigate (3), Corvette (2), Patrol Boat (2).\n"
                 "Ships are straight, can touch, and never overlap.\n"
                 "Enter B7 or 7B to shoot. Q returns to the menu.\n"
                 "Legend: . unknown   o miss   X hit\n";
    if (twoPlayers) {
        std::cout << "Two people take turns on this device, each with a separate target grid.\n"
                     "The grid changes after every new shot, even a hit. Sink the other fleet to win!\n";
    } else {
        std::cout << "Find and sink the hidden fleet in as few shots as you can.\n";
    }
    while (true) {
        Board& target = boards[player];
        std::cout << '\n';
        if (twoPlayers) std::cout << "Player " << player + 1 << "'s target grid\n";
        target.print(std::cout);
        std::cout << "Shots fired: " << target.shotsFired
                  << " | Hits: " << target.hits << '/' << SHIP_SQUARES
                  << " | Ships sunk: " << target.sunk << '/' << SHIP_COUNT << '\n';
        if (!feedback.empty()) std::cout << feedback << '\n';
        std::cout << (twoPlayers ? "Player " + std::to_string(player + 1) : "Your") << " shot: ";
        std::string input;
        if (!readInput(input) || isQuit(input)) return;
        int row, column;
        if (!parseCoordinate(input, row, column)) {
            feedback = "Enter a row A-J and a column 1-10, for example B7 or 7B.";
            continue;
        }
        // Invalid or repeated shots keep the same player's turn.
        if (!target.fire(row, column, feedback)) continue;
        if (twoPlayers) feedback = "Player " + std::to_string(player + 1) + ": " + feedback;
        if (target.sunk == SHIP_COUNT) {
            std::cout << feedback << '\n';
            target.print(std::cout);
            if (twoPlayers) std::cout << "Player " << player + 1 << " wins in ";
            else std::cout << "You sank the whole fleet in ";
            std::cout << target.shotsFired << " shots!\n";
            if (twoPlayers) {
                std::cout << "\nThe other target grid (S = unhit ship):\n";
                boards[1 - player].print(std::cout, true);
            }
            return; // The boards' destructors automatically delete their ship lists.
        }
        if (twoPlayers) player = 1 - player; // Switch between player indexes 0 and 1.
    }
}

int main() {
    try {
        std::srand(static_cast<unsigned>(std::time(nullptr)));
        std::cout << "=== BATTLESHIP ===\n";
        std::string choice;
        while (true) {
            std::cout << "\n1. Solo fleet hunt\n2. Two players (take turns on this device)\nQ. Quit\nChoice: ";
            if (!readInput(choice) || isQuit(choice)) break;
            if (choice == "1" || choice == "2") {
                play(choice == "2");
                if (!std::cin) break;
            } else {
                std::cout << "Please choose 1, 2, or Q.\n";
            }
        }
        std::cout << "Thanks for playing!\n";
    } catch (const std::exception& error) {
        std::cerr << "Could not run the game: " << error.what() << '\n';
        return 1;
    }
}
