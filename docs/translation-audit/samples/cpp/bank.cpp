#include <iostream>
#include <memory>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

class Account {
public:
    Account(std::string owner, double balance = 0.0) : owner_(std::move(owner)), balance_(balance) {}
    virtual ~Account() = default;

    void deposit(double amount) {
        if (amount <= 0) {
            throw std::invalid_argument("Amount must be positive");
        }
        balance_ += amount;
    }

    virtual void withdraw(double amount) {
        if (amount > balance_) throw std::runtime_error("Not enough money");
        balance_ -= amount;
    }

    double balance() const { return balance_; }
    const std::string& owner() const { return owner_; }
    virtual std::string kind() const = 0;

protected:
    std::string owner_;
    double balance_;
};

class Savings : public Account {
public:
    using Account::Account;
    std::string kind() const override { return "Savings"; }
    void addInterest(double rate) { balance_ *= 1 + rate / 100; }
};

class Current final : public Account {
    double overdraft_ = 100;

public:
    explicit Current(const std::string& owner) : Account(owner) {}
    std::string kind() const override { return "Current"; }
    void withdraw(double amount) override {
        if (balance_ + overdraft_ < amount) {
            throw std::runtime_error("Over the limit");
        }
        balance_ -= amount;
    }
};

std::ostream& operator<<(std::ostream& out, const Account& a) {
    return out << a.kind() << " (" << a.owner() << "): " << a.balance();
}

enum class Menu { Deposit = 1, Withdraw, Quit };

int main() {
    std::vector<std::unique_ptr<Account>> accounts;
    accounts.push_back(std::make_unique<Savings>("Ada", 500));
    accounts.push_back(std::make_unique<Current>("Grace"));

    std::unordered_map<std::string, Account*> byOwner;
    for (auto& a : accounts) {
        byOwner[a->owner()] = a.get();
    }

    try {
        accounts[0]->deposit(50);
        accounts[1]->withdraw(500);
    } catch (const std::exception& e) {
        std::cerr << "Error: " << e.what() << '\n';
    }

    if (auto it = byOwner.find("Ada"); it != byOwner.end()) {
        std::cout << *it->second << std::endl;
    }
    if (auto* s = dynamic_cast<Savings*>(accounts[0].get())) {
        s->addInterest(2.5);
    }
    Menu choice = Menu::Quit;
    std::cout << (choice == Menu::Quit ? "Bye" : "Next") << std::endl;
}
