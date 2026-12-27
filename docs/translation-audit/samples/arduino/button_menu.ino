const byte BUTTON = 2;
const byte LEDS[] = {8, 9, 10, 11};
const byte LED_COUNT = sizeof(LEDS) / sizeof(LEDS[0]);
#define DEBOUNCE 50

volatile int presses = 0;
int lastState = HIGH;
int buttonState;
unsigned long lastChange = 0;
String message = "";

void onPress() {
  presses++;
}

void showNumber(byte n) {
  for (byte i = 0; i < LED_COUNT; i++) {
    digitalWrite(LEDS[i], bitRead(n, i));
  }
}

void setup() {
  Serial.begin(9600);
  pinMode(BUTTON, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(BUTTON), onPress, FALLING);
  for (byte pin : LEDS) {
    pinMode(pin, OUTPUT);
  }
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  int reading = digitalRead(BUTTON);
  if (reading != lastState) {
    lastChange = millis();
  }
  if ((millis() - lastChange) > DEBOUNCE) {
    if (reading != buttonState) {
      buttonState = reading;
      if (buttonState == LOW) {
        digitalWrite(LED_BUILTIN, !digitalRead(LED_BUILTIN));
        tone(5, 440, 100);
      }
    }
  }
  lastState = reading;
  showNumber(presses % 16);

  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n') {
      message.trim();
      if (message.equalsIgnoreCase("reset")) {
        noInterrupts();
        presses = 0;
        interrupts();
      }
      message = "";
    } else {
      message += c;
    }
  }
}
