#include <algorithm>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <map>
#include <sstream>
#include <string>
#include <vector>

using namespace std;

struct Student {
    string name;
    vector<int> marks;

    double average() const {
        if (marks.empty()) return 0.0;
        int sum = 0;
        for (int m : marks) sum += m;
        return static_cast<double>(sum) / marks.size();
    }
};

const int PASS_MARK = 50;

vector<Student> loadStudents(const string& path) {
    vector<Student> students;
    ifstream file(path);
    if (!file.is_open()) {
        cerr << "Could not open " << path << endl;
        return students;
    }
    string line;
    while (getline(file, line)) {
        stringstream ss(line);
        Student s;
        ss >> s.name;
        int mark;
        while (ss >> mark) {
            s.marks.push_back(mark);
        }
        students.push_back(s);
    }
    return students;
}

char grade(double avg) {
    if (avg >= 70) return 'A';
    else if (avg >= 60) return 'B';
    else if (avg >= PASS_MARK) return 'C';
    return 'F';
}

int main() {
    vector<Student> students = loadStudents("marks.txt");
    sort(students.begin(), students.end(), [](const Student& a, const Student& b) {
        return a.average() > b.average();
    });

    map<char, int> counts;
    for (const auto& s : students) {
        char g = grade(s.average());
        counts[g]++;
        cout << left << setw(12) << s.name << fixed << setprecision(1) << s.average() << " " << g << "\n";
    }
    for (const auto& [letter, n] : counts) {
        cout << letter << ": " << n << endl;
    }

    int choice;
    do {
        cout << "1) Again 2) Quit: ";
        cin >> choice;
        switch (choice) {
            case 1:
                cout << "Not yet!" << endl;
                break;
            case 2:
                cout << "Bye" << endl;
                break;
            default:
                cout << "Unknown choice" << endl;
        }
    } while (choice != 2);
    return 0;
}
