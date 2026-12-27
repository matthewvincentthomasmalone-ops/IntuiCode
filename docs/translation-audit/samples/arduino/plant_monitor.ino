#include <DHT.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

#define DHTPIN 2
#define DHTTYPE DHT11
#define SOIL_PIN A0
#define PUMP_PIN 7

DHT dht(DHTPIN, DHTTYPE);
LiquidCrystal_I2C lcd(0x27, 16, 2);

const int DRY = 600;
const unsigned long INTERVAL = 2000;
unsigned long lastRead = 0;
bool pumping = false;

void setup() {
  Serial.begin(9600);
  pinMode(PUMP_PIN, OUTPUT);
  digitalWrite(PUMP_PIN, LOW);
  dht.begin();
  lcd.init();
  lcd.backlight();
}

void loop() {
  if (millis() - lastRead < INTERVAL) return;
  lastRead = millis();

  int soil = analogRead(SOIL_PIN);
  float h = dht.readHumidity();
  float t = dht.readTemperature();
  if (isnan(h) || isnan(t)) {
    Serial.println(F("Sensor error"));
    return;
  }

  int percent = map(soil, 1023, 300, 0, 100);
  percent = constrain(percent, 0, 100);
  pumping = soil > DRY;
  digitalWrite(PUMP_PIN, pumping ? HIGH : LOW);

  lcd.setCursor(0, 0);
  lcd.print("T:");
  lcd.print(t, 1);
  lcd.setCursor(0, 1);
  lcd.print("Soil ");
  lcd.print(percent);
  lcd.print("%  ");

  Serial.print("Humidity: ");
  Serial.print(h);
  Serial.print("\tTemp: ");
  Serial.println(t);
}
