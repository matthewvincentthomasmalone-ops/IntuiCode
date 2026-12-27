const products = [
  { name: "Mug", price: 8.5, tags: ["kitchen", "gift"] },
  { name: "Lamp", price: 32, tags: ["home"] },
];

const total = products.reduce((sum, p) => sum + p.price, 0);
const names = products.map((p) => p.name).join(", ");
const cheapest = [...products].sort((a, b) => a.price - b.price)[0];
const byName = Object.fromEntries(products.map((p) => [p.name, p]));
const allTags = [...new Set(products.flatMap((p) => p.tags))];
const mug = products.find((p) => p.name === "Mug");

for (let i = 0; i < products.length; i++) {
  console.log(i + 1, products[i].name);
}

for (const [key, value] of Object.entries(byName)) {
  console.log(`${key}: ${value.price.toFixed(2)}`);
}

function discount(price, code) {
  switch (code) {
    case "HALF":
      return price / 2;
    case "TEN":
      return price * 0.9;
    default:
      return price;
  }
}

const isEmail = (value) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);
const slug = (title) => title.toLowerCase().replace(/\s+/g, "-");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

fetch("/api/cart", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ items: names }),
})
  .then((res) => res.json())
  .then((data) => {
    console.log(data.items?.length ?? 0);
  })
  .catch((err) => console.error(err));

let count = 0;
do {
  count++;
} while (count < 3);

const price = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(total);
document.title = `Shop (${count})`;
if (typeof cheapest !== "undefined" && cheapest.price < 10) {
  delete cheapest.tags;
}

const express = require("express");
const app = express();
app.use(express.json());
app.get("/products/:id", async (req, res) => {
  const product = byName[req.params.id];
  if (!product) return res.status(404).json({ error: "Not found" });
  res.json(product);
});
app.listen(process.env.PORT || 3000, () => console.log("Listening"));
module.exports = { discount, isEmail, slug, wait };
