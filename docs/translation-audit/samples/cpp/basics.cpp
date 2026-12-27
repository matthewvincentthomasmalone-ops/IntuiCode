#include <array>
#include <cmath>
#include <cstdlib>
#include <ctime>
#include <iostream>
#include <queue>
#include <set>
#include <string>

#define MAX_SIZE 100
#define SQUARE(x) ((x) * (x))

using std::cin;
using std::cout;
typedef unsigned long long ull;

namespace geometry {
constexpr double PI = 3.14159;
inline double area(double r) { return PI * r * r; }
}

template <typename T>
T largest(T a, T b) {
    return a > b ? a : b;
}

void swapValues(int& a, int& b) {
    int temp = a;
    a = b;
    b = temp;
}

void fill(int* arr, int n) {
    for (int i = 0; i < n; ++i) {
        *(arr + i) = i * i;
    }
}

ull factorial(int n);

bool isPrime(int n) {
    if (n < 2) return false;
    for (int i = 2; i * i <= n; i++) {
        if (n % i == 0) return false;
    }
    return true;
}

struct Node {
    int value;
    Node* next;
};

int main() {
    srand(time(nullptr));
    int secret = rand() % 100 + 1;
    int guess = 0, tries = 0;
    while (guess != secret) {
        cout << "Guess: ";
        cin >> guess;
        tries++;
        if (guess < secret) cout << "Higher\n";
        else if (guess > secret) cout << "Lower\n";
    }
    cout << "Got it in " << tries << " tries\n";

    int numbers[5] = {1, 2, 3, 4, 5};
    int grid[3][3] = {{0}};
    std::array<int, 3> small{7, 8, 9};
    fill(numbers, 5);
    grid[1][1] = small[0];

    Node* head = new Node{1, nullptr};
    head->next = new Node{2, nullptr};
    for (Node* n = head; n != nullptr; n = n->next) {
        cout << n->value << " ";
    }
    delete head->next;
    delete head;

    std::set<std::string> names = {"Ada", "Bob"};
    names.insert("Cy");
    if (names.count("Bob") > 0) cout << "Bob is here\n";

    std::queue<int> line;
    line.push(3);
    while (!line.empty()) {
        cout << line.front() << std::endl;
        line.pop();
    }

    int x = 3, y = 9;
    swapValues(x, y);
    cout << largest(x, y) << " " << largest<double>(2.5, 1.5) << " " << sqrt(pow(x, 2)) << "\n";
    cout << factorial(5) << " " << isPrime(7) << " " << geometry::area(2) << " " << SQUARE(4) << "\n";
    unsigned int flags = 0x0F;
    flags |= 1 << 4;
    flags &= ~(1 << 2);
    std::string text = "hello";
    text[0] = toupper(text[0]);
    cout << text.substr(1, 3) << text.length() << text.find("l") << "\n";
    return EXIT_SUCCESS;
}

ull factorial(int n) {
    return n <= 1 ? 1 : n * factorial(n - 1);
}
