#include <cstdlib>
#include <iostream>
#include <string>
#include <emscripten.h>

// Pause the browser build until the player submits a line in the webpage.
EM_ASYNC_JS(char*, browserLine, (), {
    const line = await globalThis.battleshipReadLine();
    return line === null ? 0 : stringToNewUTF8(line);
});

bool readInput(std::string& input) {
    std::cout.flush();
    char* line = browserLine();
    if (line == nullptr) return false;
    input = line;
    std::free(line);
    return true;
}
