#ifndef BATTLESHIP_H
#define BATTLESHIP_H

#include <iosfwd>
#include <string>

constexpr int BOARD_SIZE = 10;
constexpr int SHIP_COUNT = 8;
constexpr int SHIP_SQUARES = 24;

bool parseCoordinate(const std::string& input, int& row, int& column);

class Board {
public:
    int shotsFired = 0;
    int hits = 0;
    int sunk = 0;

    Board();
    ~Board();
    // Each board owns its list, so copying its ship pointers would be unsafe.
    Board(const Board&) = delete;
    Board& operator=(const Board&) = delete;

    // Returns true if this was a new shot; message describes what happened.
    bool fire(int row, int column, std::string& message);
    char shotAt(int row, int column) const;
    void print(std::ostream& output, bool revealShips = false) const;

private:
    struct Ship {
        std::string name;
        int length, row, column;
        bool horizontal;
        int hits;
        Ship* next; // Address of the next ship, or nullptr at the end.

        bool occupies(int row, int column) const;
    };

    Ship* head = nullptr; // First ship in the linked list.
    char shots[BOARD_SIZE][BOARD_SIZE];

    bool canPlace(int row, int column, int length, bool horizontal) const;
    void clear();
};

#endif
