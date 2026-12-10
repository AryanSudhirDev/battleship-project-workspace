#include "battleship.h"

#include <cctype>
#include <cstdlib>
#include <iomanip>
#include <ostream>
#include <sstream>
#include <stdexcept>

bool parseCoordinate(const std::string& input, int& row, int& column) {
    std::istringstream stream(input);
    char letter;
    int number;
    stream >> std::ws;
    if (std::isdigit(stream.peek())) {
        if (!(stream >> number >> letter)) return false;
    } else {
        if (!(stream >> letter >> number)) return false;
    }
    stream >> std::ws;
    letter = static_cast<char>(std::toupper(static_cast<unsigned char>(letter)));
    if (!stream.eof() || letter < 'A' || letter > 'J' || number < 1 || number > 10) return false;
    row = letter - 'A'; // B2 and 2B both become row 1, column 1.
    column = number - 1;
    return true;
}

bool Board::Ship::occupies(int shotRow, int shotColumn) const {
    if (horizontal) {
        return shotRow == row && shotColumn >= column && shotColumn < column + length;
    }
    return shotColumn == column && shotRow >= row && shotRow < row + length;
}

bool Board::canPlace(int row, int column, int length, bool horizontal) const {
    if (row + (horizontal ? 1 : length) > BOARD_SIZE ||
        column + (horizontal ? length : 1) > BOARD_SIZE) return false;
    for (int offset = 0; offset < length; ++offset) {
        int cellRow = row + (horizontal ? 0 : offset);
        int cellColumn = column + (horizontal ? offset : 0);
        for (Ship* ship = head; ship != nullptr; ship = ship->next) {
            if (ship->occupies(cellRow, cellColumn)) return false;
        }
    }
    return true;
}

Board::Board() {
    for (auto& row : shots) {
        for (char& square : row) square = '.';
    }
    const std::string names[] = {"Carrier", "Battleship", "Cruiser", "Submarine",
                                 "Destroyer", "Frigate", "Corvette", "Patrol Boat"};
    const int lengths[] = {5, 4, 3, 3, 2, 3, 2, 2};
    try {
        for (int index = 0; index < SHIP_COUNT; ++index) {
            int row, column;
            bool horizontal;
            int attempts = 0;
            // Keep trying random positions until this ship fits without overlapping.
            do {
                if (++attempts > 10000) throw std::runtime_error("Could not place the fleet.");
                row = std::rand() % BOARD_SIZE;
                column = std::rand() % BOARD_SIZE;
                horizontal = std::rand() % 2 == 0;
            } while (!canPlace(row, column, lengths[index], horizontal));
            // Link the new ship to the old head, then make it the first ship.
            head = new Ship{names[index], lengths[index], row, column, horizontal, 0, head};
        }
    } catch (...) {
        clear(); // Free ships already created if setup fails partway through.
        throw;
    }
}

Board::~Board() {
    clear();
}

void Board::clear() {
    while (head != nullptr) {
        Ship* next = head->next; // Save the next address before deleting this ship.
        delete head;
        head = next;
    }
}

bool Board::fire(int row, int column, std::string& message) {
    if (row < 0 || row >= BOARD_SIZE || column < 0 || column >= BOARD_SIZE) {
        message = "That square is outside the board.";
        return false;
    }
    if (shots[row][column] != '.') {
        message = "You already fired there. Choose another square.";
        return false;
    }
    ++shotsFired;
    // Follow the linked list, checking each ship for the square we fired at.
    for (Ship* ship = head; ship != nullptr; ship = ship->next) {
        if (ship->occupies(row, column)) {
            shots[row][column] = 'X';
            ++hits;
            ++ship->hits;
            message = "Hit!";
            if (ship->hits == ship->length) {
                ++sunk;
                message += " You sank the " + ship->name + "!";
            }
            return true;
        }
    }
    shots[row][column] = 'o';
    message = "Miss!";
    return true;
}

char Board::shotAt(int row, int column) const {
    if (row < 0 || row >= BOARD_SIZE || column < 0 || column >= BOARD_SIZE) return '.';
    return shots[row][column];
}

void Board::print(std::ostream& output, bool revealShips) const {
    output << "  ";
    for (int column = 1; column <= BOARD_SIZE; ++column) output << std::setw(3) << column;
    output << '\n';
    for (int row = 0; row < BOARD_SIZE; ++row) {
        output << static_cast<char>('A' + row) << ' ';
        for (int column = 0; column < BOARD_SIZE; ++column) {
            char mark = shots[row][column];
            if (revealShips && mark == '.') {
                for (Ship* ship = head; ship != nullptr; ship = ship->next) {
                    if (ship->occupies(row, column)) mark = 'S';
                }
            }
            output << std::setw(3) << mark;
        }
        output << '\n';
    }
}
