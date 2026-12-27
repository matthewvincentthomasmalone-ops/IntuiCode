import { formatDate, celsius } from "./utils.js";

const API = "https://api.example.com/weather";
const cache = new Map();

async function getWeather(city, { units = "metric" } = {}) {
  const key = `${city}-${units}`;
  if (cache.has(key)) {
    return cache.get(key);
  }
  const params = new URLSearchParams({ q: city, units });
  const response = await fetch(`${API}?${params}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }
  const data = await response.json();
  cache.set(key, data);
  return data;
}

function showError(message) {
  const box = document.querySelector(".error");
  box.textContent = message;
  box.hidden = false;
  setTimeout(() => {
    box.hidden = true;
  }, 3000);
}

const debounce = (fn, wait = 300) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
};

async function search(event) {
  const city = event.target.value;
  if (city.length < 3) return;
  try {
    const { main, name, weather: [first] } = await getWeather(city);
    document.querySelector("h2").textContent = name;
    document.querySelector(".temp").textContent = `${Math.round(main.temp)}°`;
    document.querySelector(".icon").src = `/icons/${first.icon}.png`;
    document.querySelector(".date").textContent = formatDate(new Date());
    document.body.style.backgroundColor = main.temp > celsius(80) ? "orange" : "lightblue";
  } catch (error) {
    console.error(error);
    showError(error.message ?? "Something went wrong");
  } finally {
    document.querySelector(".loading").classList.toggle("hidden", true);
  }
}

document.querySelector("#city").addEventListener("input", debounce(search, 400));
window.addEventListener("resize", () => console.log(window.innerWidth));

export { getWeather, search as default };
