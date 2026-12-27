#include <fstream>
#include <iostream>
#include <string>

int main(int argc, char* argv[]) {
    if (argc < 2) {
        std::cerr << "Usage: " << argv[0] << " file" << std::endl;
        return 1;
    }
    std::ifstream file(argv[1]);
    std::string word;
    int count = 0;
    while (file >> word) {
        count++;
    }
    std::cout << count << " words" << std::endl;
    return 0;
}
